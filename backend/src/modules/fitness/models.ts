import { Schema, model } from "mongoose";

const userId = { type: Schema.Types.ObjectId, ref: "User", required: true, index: true } as const;
const opts = { timestamps: true };

const schedule = new Schema({ userId, month: String, days: [String], time: String, duration: Number, location: String }, opts);
schedule.index({ userId: 1, month: 1 }, { unique: true });
const log = new Schema({ userId, date: String, done: [String], water: Number, weight: Number, note: String }, opts);
log.index({ userId: 1, date: 1 }, { unique: true });

export const Schedule = model("Schedule", schedule);
export const Log = model("ProgressLog", log);
export const Plan = model("FitnessPlan", new Schema({
  userId, month: String, data: Schema.Types.Mixed, mock: Boolean,
  condition: { type: String, enum: ["None", "PCOD / PMOS"], default: "None" },
}, opts));
const chatConversation = new Schema({ userId, title: { type: String, required: true }, legacyDate: { type: String, default: undefined } }, opts);
chatConversation.index({ userId: 1, updatedAt: -1 });
chatConversation.index({ userId: 1, legacyDate: 1 }, { unique: true, partialFilterExpression: { legacyDate: { $type: "string" } } });
export const ChatConversation = model("ChatConversation", chatConversation);

const chatMessage = new Schema({
  userId,
  conversationId: { type: Schema.Types.ObjectId, ref: "ChatConversation", index: true },
  role: String,
  text: String,
  mock: Boolean,
}, opts);
chatMessage.index({ userId: 1, conversationId: 1, createdAt: 1 });
export const Chat = model("ChatMessage", chatMessage);
export const Report = model("WeeklyReport", new Schema({ userId, summary: String, suggestions: [String], stats: Schema.Types.Mixed, status: { type: String, default: "pending" }, mock: Boolean }, opts));
