import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { ask, askJson, isMock } from "../../ai/ai.js";
import { DAYS, planSchema, reportSchema, samplePlan } from "../../ai/schemas.js";
import { FitnessProfile } from "../fitness-profile/profile.model.js";
import { Chat, ChatConversation, Log, Plan, Report, Schedule } from "./models.js";

export const fitnessRoutes = Router();
fitnessRoutes.use(requireAuth);
const limit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 30 });
const month = z.string().regex(/^\d{4}-\d{2}$/);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const stop = (status: number, message: string) => Object.assign(new Error(message), { status, expose: true });

async function profileOf(userId: string) {
  const p = await FitnessProfile.findOne({ userId }).select("-_id -userId -fullName").lean();
  if (!p) throw stop(400, "Save your fitness profile first");
  return p;
}

const chatTitle = (text: string) => {
  const title = text.replace(/\s+/g, " ").trim();
  return title.length > 60 ? `${title.slice(0, 57)}…` : title;
};
const isDuplicateKey = (error: unknown) =>
  typeof error === "object" && error !== null && "code" in error && error.code === 11000;
const minutesIn = (text: string) => Number(text.match(/\b(\d+)\s*(?:minutes?|mins?)\b/i)?.[1] ?? 0);
const plannedMinutes = (day: z.infer<typeof planSchema>["days"][number]) =>
  day.exercises.reduce((total, exercise) => total + exercise.minutes, 0)
  + (day.cardio?.minutes ?? 0) + minutesIn(day.warmup) + minutesIn(day.cooldown);
const nonConsecutivePair = (available: string[]) =>
  DAYS.flatMap((day, index) => DAYS.slice(index + 2, index + 6).map((other) => [day, other] as const))
    .find(([day, other]) => available.includes(day) && available.includes(other));

async function migrateLegacyChats(userId: string) {
  const legacy = await Chat.find({ userId, conversationId: { $exists: false } }).sort({ createdAt: 1 }).lean();
  const byDay = new Map<string, typeof legacy>();
  for (const message of legacy) {
    const day = message._id.getTimestamp().toISOString().slice(0, 10);
    const messages = byDay.get(day) ?? [];
    messages.push(message);
    byDay.set(day, messages);
  }

  for (const [day, messages] of byDay) {
    const firstUserMessage = messages.find((message) => message.role === "user")?.text;
    const firstMessageAt = messages[0]._id.getTimestamp();
    const lastMessageAt = messages[messages.length - 1]._id.getTimestamp();
    let conversation;
    try {
      conversation = await ChatConversation.findOneAndUpdate(
        { userId, legacyDate: day },
        { $setOnInsert: {
          title: firstUserMessage ? chatTitle(firstUserMessage) : `Chat from ${day}`,
          createdAt: firstMessageAt,
          updatedAt: lastMessageAt,
        } },
        { upsert: true, new: true, timestamps: false },
      );
    } catch (error) {
      if (!isDuplicateKey(error)) throw error;
      conversation = await ChatConversation.findOne({ userId, legacyDate: day });
      if (!conversation) throw error;
    }
    if (!conversation) throw new Error("Could not create a conversation for previous chat messages");
    await Chat.updateMany(
      { _id: { $in: messages.map((message) => message._id) }, userId, conversationId: { $exists: false } },
      { $set: { conversationId: conversation._id } },
    );
    await ChatConversation.updateOne({ _id: conversation._id, userId }, { $set: { updatedAt: lastMessageAt } }, { timestamps: false });
  }
}

fitnessRoutes.get("/schedules/:month", async (req, res) => {
  res.json({ data: await Schedule.findOne({ userId: res.locals.userId, month: month.parse(req.params.month) }) });
});
fitnessRoutes.put("/schedules/:month", async (req, res) => {
  const body = z.object({ days: z.array(z.enum(DAYS)).min(1).max(6), time: z.string().max(10), duration: z.coerce.number().min(15).max(120), location: z.enum(["Home", "Gym", "Both"]) }).parse(req.body);
  const data = await Schedule.findOneAndUpdate({ userId: res.locals.userId, month: month.parse(req.params.month) }, body, { upsert: true, new: true });
  res.json({ data });
});

fitnessRoutes.get("/plans/:month", async (req, res) => {
  res.json({ data: await Plan.findOne({ userId: res.locals.userId, month: month.parse(req.params.month) }).sort({ createdAt: -1 }) });
});
fitnessRoutes.post("/plans/:month", limit, async (req, res) => {
  const userId = res.locals.userId, m = month.parse(req.params.month);
  const profile = await profileOf(userId);
  const sch = await Schedule.findOne({ userId, month: m }).select("-_id days duration location").lean();
  if (!sch) throw stop(400, "Save your availability for this month first");
  const sessionMinutes = sch.duration;
  if (typeof sessionMinutes !== "number" || !Number.isFinite(sessionMinutes)) {
    throw stop(400, "Update your available session length before generating a plan");
  }
  const condition = profile.condition ?? "None";
  const strengthDays = condition === "PCOD / PMOS" ? nonConsecutivePair(sch.days) : undefined;
  if (condition === "PCOD / PMOS" && !strengthDays) {
    throw stop(400, "For a PCOD / PMOS plan, choose two available days with at least one rest day between them");
  }
  const exerciseCount = profile.gender === "Female" ? 3 : 4;
  const accepted = await Report.findOne({ userId, status: "accepted" }).sort({ createdAt: -1 });
  const exerciseRequirement = profile.gender === "Female"
    ? "For this female user, start with exactly 3 distinct exercises per scheduled session (one fewer than the standard starting plan). Keep the selected training days and session duration unchanged."
    : "Every scheduled training day MUST include at least 4 distinct exercises.";
  const conditionGuidance = strengthDays
    ? `Condition-specific PCOD / PMOS guidance: Gradually build toward 150 total minutes of moderate-intensity cardio per week across the four-week progression; do not jump immediately to that volume. Schedule muscle-strengthening on exactly these two non-consecutive available days: ${strengthDays.join(" and ")}. Use cardio and gentle mobility, not strength training, on other available days. Keep unavailable days as rest days. Give balanced, sustainable meals with protein and fibre, prefer whole grains and millets where suitable, and limit sugary and refined foods. Do not recommend crash, very-low-calorie, or fasting diets; do not give medicine or supplement advice; and never claim the plan cures or reverses the condition. Respect the user's injuries, allergies, diet preference, and rest days.`
    : "";
  const prompt = `Create a weekly workout, cardio and daily meal plan with 4 weekly progression notes. Days Monday to Sunday in order. Only these days have exercises: ${sch.days.join(", ")}. ${exerciseRequirement} ${conditionGuidance} Tailor exercise selection and workload to the user's current weight, target weight, fitness level, equipment, injuries, and approved adjustments; introduce workload gradually and do not assume weight alone determines ability. The total session duration is ${sessionMinutes} minutes: the sum of exercise minutes, cardio minutes, and minutes stated in warmup/cooldown must use 80-100% of that time and must not exceed it by more than 5 minutes. Include realistic sets, rest, and transitions in each exercise's minutes; do not make a short workout and cardio block that leaves most of the selected session unused. Scale cardio and exercise time to fit. Tailor meal choices to the user's diet and allergies, and tailor serving sizes and estimated calories to current weight, target weight, height, age, and stated goal. Include exactly five meals whose estimated calories total 1,500-4,500 kcal for the day. Recommend gradual, sustainable changes; do not infer a weight-loss goal from weight alone or suggest crash diets. Profile: ${JSON.stringify(profile)}. Availability: ${JSON.stringify(sch)}. Approved adjustments: ${accepted?.suggestions.join("; ") ?? "none"}.`;
  const sample = samplePlan(sch.days, sessionMinutes, exerciseCount);
  let data = await askJson(planSchema, prompt, sample);
  const fitsSchedule = () => data.days
    .filter((day) => sch.days.includes(day.day))
    .every((day) => (exerciseCount === 3 ? day.exercises.length === 3 : day.exercises.length >= 4)
      && plannedMinutes(day) >= sessionMinutes * 0.8
      && plannedMinutes(day) <= sessionMinutes + 5);
  if (!fitsSchedule() && !isMock) {
    data = await askJson(planSchema,
      `${prompt}\nCorrection required: the previous result did not meet the scheduled-day exercise count or selected session duration. Return a corrected plan meeting all constraints.`,
      sample);
  }
  if (!fitsSchedule()) throw stop(502, "The generated workout did not fit your saved session length. Please try generating the plan again.");
  for (const d of data.days) if (!sch.days.includes(d.day)) { d.exercises = []; d.cardio = null; }
  res.status(201).json({ data: await Plan.create({ userId, month: m, data, mock: isMock, condition }) });
});

fitnessRoutes.get("/logs", async (_req, res) => {
  res.json({ data: await Log.find({ userId: res.locals.userId }).sort({ date: -1 }).limit(30) });
});
fitnessRoutes.put("/logs/:date", async (req, res) => {
  const body = z.object({ done: z.array(z.string().max(100)).max(30), water: z.number().min(0).max(30), weight: z.number().min(30).max(300).nullable(), note: z.string().max(500) }).parse(req.body);
  res.json({ data: await Log.findOneAndUpdate({ userId: res.locals.userId, date: date.parse(req.params.date) }, body, { upsert: true, new: true }) });
});

fitnessRoutes.get("/chat/conversations", async (_req, res) => {
  const userId = res.locals.userId;
  await migrateLegacyChats(userId);
  const data = await ChatConversation.find({ userId }).select("_id title createdAt updatedAt").sort({ updatedAt: -1 }).limit(100).lean();
  res.json({ data });
});
fitnessRoutes.get("/chat/conversations/:conversationId/messages", async (req, res) => {
  const userId = res.locals.userId;
  const conversationId = z.string().regex(/^[a-f\d]{24}$/i).parse(req.params.conversationId);
  const conversation = await ChatConversation.findOne({ _id: conversationId, userId }).select("_id");
  if (!conversation) throw stop(404, "Chat not found");
  const data = await Chat.find({ userId, conversationId }).sort({ createdAt: 1 }).lean();
  res.json({ data });
});
fitnessRoutes.post("/chat", limit, async (req, res) => {
  const userId = res.locals.userId;
  const { text, conversationId } = z.object({
    text: z.string().trim().min(1).max(1000),
    conversationId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  }).parse(req.body);
  let conversation = conversationId ? await ChatConversation.findOne({ _id: conversationId, userId }) : null;
  if (conversationId && !conversation) throw stop(404, "Chat not found");
  const profile = await profileOf(userId);
  const plan = await Plan.findOne({ userId }).sort({ createdAt: -1 });
  const past = conversation
    ? (await Chat.find({ userId, conversationId: conversation._id, mock: false }).sort({ createdAt: -1 }).limit(10)).reverse()
    : [];
  const messages = [...past.map((c) => ({ role: c.role!, content: c.text! })), { role: "user", content: text }];
  const answer = isMock ? "Mock mode: add GEMINI_API_KEY to backend/.env for real answers."
    : await ask(`Today is ${new Date().toDateString()}. Profile: ${JSON.stringify(profile)}. Plan: ${JSON.stringify(plan?.data ?? null)}`, messages);
  if (!conversation) conversation = await ChatConversation.create({ userId, title: chatTitle(text) });
  await Chat.create([
    { userId, conversationId: conversation._id, role: "user", text, mock: isMock },
    { userId, conversationId: conversation._id, role: "assistant", text: answer, mock: isMock },
  ]);
  const updatedConversation = await ChatConversation.findOneAndUpdate(
    { _id: conversation._id, userId },
    { $set: { updatedAt: new Date() } },
    { new: true },
  ).select("_id title createdAt updatedAt");
  if (!updatedConversation) throw new Error("Conversation disappeared after saving messages");
  res.status(201).json({ data: answer, conversation: updatedConversation });
});

fitnessRoutes.get("/reports", async (_req, res) => {
  res.json({ data: await Report.find({ userId: res.locals.userId }).sort({ createdAt: -1 }).limit(10) });
});
fitnessRoutes.post("/reports", limit, async (_req, res) => {
  const userId = res.locals.userId;
  const since = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  const logs = await Log.find({ userId, date: { $gte: since } }).sort({ date: 1 }).select("-_id date done weight water").lean();
  if (!logs.length) throw stop(400, "Track at least one day first");
  const stats = { daysLogged: logs.length, workoutDays: logs.filter((l) => l.done.some((x) => x.startsWith("ex:"))).length };
  const report = await askJson(reportSchema, `Summarise this week and suggest modest adjustments. Profile: ${JSON.stringify(await profileOf(userId))}. Logs: ${JSON.stringify(logs)}`,
    { summary: `Mock report: you logged ${stats.daysLogged} day(s) and trained on ${stats.workoutDays}.`, suggestions: ["Sample suggestion: keep the same plan for another week."] });
  res.status(201).json({ data: await Report.create({ ...report, userId, stats, mock: isMock }) });
});
fitnessRoutes.patch("/reports/:id", async (req, res) => {
  const { status } = z.object({ status: z.enum(["accepted", "rejected"]) }).parse(req.body);
  const data = await Report.findOneAndUpdate({ _id: z.string().regex(/^[a-f\d]{24}$/i).parse(req.params.id), userId: res.locals.userId }, { status }, { new: true });
  if (!data) throw stop(404, "Report not found");
  res.json({ data });
});
