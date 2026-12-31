import { Schema, model } from "mongoose";

const text = { type: String, default: "" };
const num = { type: Number, required: true };
const str = { type: String, required: true };

export const FitnessProfile = model("FitnessProfile", new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  fullName: str, age: num, gender: str, heightCm: num, weightKg: num, targetWeightKg: num,
  condition: { type: String, enum: ["None", "PCOD / PMOS"], default: "None" },
  goal: str, experience: str, location: str, diet: str,
  allergies: text, limitations: text, notes: text,
}, { timestamps: true }));
