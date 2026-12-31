import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { FitnessProfile } from "./profile.model.js";

const note = z.string().trim().max(500).default("");
const schema = z.object({
  fullName: z.string().trim().min(2).max(80),
  age: z.coerce.number().int().min(18).max(100),
  gender: z.enum(["Prefer not to say", "Female", "Male", "Other"]),
  condition: z.enum(["None", "PCOD / PMOS"]).default("None"),
  heightCm: z.coerce.number().min(100).max(250),
  weightKg: z.coerce.number().min(30).max(300),
  targetWeightKg: z.coerce.number().min(30).max(300),
  goal: z.enum(["Weight Loss", "Weight Gain", "Muscle Building", "Weight Maintenance", "General Fitness"]),
  experience: z.enum(["Beginner", "Intermediate", "Advanced"]),
  location: z.enum(["Home", "Gym", "Both"]),
  diet: z.enum(["Vegetarian", "Non-vegetarian", "Vegan", "Eggetarian"]),
  allergies: note,
  limitations: note,
  notes: note,
});

export const profileRoutes = Router();
profileRoutes.use(requireAuth);

profileRoutes.get("/", async (_req, res) => {
  const data = await FitnessProfile.findOne({ userId: res.locals.userId });
  res.json({ success: true, data });
});

profileRoutes.post("/", async (req, res) => {
  const body = schema.parse(req.body);
  if (await FitnessProfile.exists({ userId: res.locals.userId })) {
    res.status(409).json({ success: false, message: "Profile already exists" });
    return;
  }
  const data = await FitnessProfile.create({ ...body, userId: res.locals.userId });
  res.status(201).json({ success: true, data });
});

profileRoutes.put("/", async (req, res) => {
  const data = await FitnessProfile.findOneAndUpdate(
    { userId: res.locals.userId }, schema.parse(req.body), { new: true, runValidators: true });
  if (!data) {
    res.status(404).json({ success: false, message: "Create your profile first" });
    return;
  }
  res.json({ success: true, data });
});
