import { z } from "zod";

const s = z.string(), n = z.number().min(0);
export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

export const planSchema = z.object({
  days: z.array(z.object({
    day: z.enum(DAYS), focus: s, warmup: s, cooldown: s,
    exercises: z.array(z.object({ name: s, muscle: s, sets: n, reps: s, restSec: n, minutes: n, difficulty: s, instructions: s })).max(10),
    cardio: z.object({ activity: s, minutes: n.max(90), intensity: s, calories: n }).nullable(),
  })).length(7),
  weeks: z.array(s).length(4),
  meals: z.array(z.object({ meal: s, items: s, serving: s, calories: n, protein: n, carbs: n, fat: n })).length(5)
    .refine((m) => { const total = m.reduce((a, x) => a + x.calories, 0); return total >= 1500 && total <= 4500; }),
});

export const reportSchema = z.object({ summary: s, suggestions: z.array(s).max(4) });

export const samplePlan = (available: string[], sessionMinutes = 45, exerciseCount = 4): z.infer<typeof planSchema> => {
  const warmupMinutes = Math.min(5, Math.max(2, Math.round(sessionMinutes * 0.06)));
  const cooldownMinutes = warmupMinutes;
  const cardioMinutes = Math.min(20, Math.round(sessionMinutes * 0.2));
  const workoutMinutes = Math.max(4, sessionMinutes - warmupMinutes - cooldownMinutes - cardioMinutes);
  const baseExerciseMinutes = Math.floor(workoutMinutes / exerciseCount);
  const extraExerciseMinutes = workoutMinutes % exerciseCount;
  const sampleExercises = [
    { name: "Sit to stand", muscle: "Legs", instructions: "Rise from a chair and sit back slowly." },
    { name: "Wall push-up", muscle: "Chest", instructions: "Keep your body straight and press gently against a wall." },
    { name: "Glute bridge", muscle: "Glutes", instructions: "Lie on your back, bend your knees, and lift your hips comfortably." },
    { name: "Bird dog", muscle: "Core", instructions: "From hands and knees, extend the opposite arm and leg with control." },
  ];

  return {
    days: DAYS.map((day) => {
      const on = available.includes(day);
      return {
        day,
        focus: on ? "Full body (sample)" : "Rest and recovery",
        warmup: on ? `${warmupMinutes} minutes of easy marching` : "",
        cooldown: on ? `${cooldownMinutes} minutes of gentle stretching` : "",
        exercises: on ? sampleExercises.slice(0, exerciseCount).map((exercise, index) => ({
          ...exercise,
          sets: 2,
          reps: "10",
          restSec: 60,
          minutes: baseExerciseMinutes + (index < extraExerciseMinutes ? 1 : 0),
          difficulty: "Beginner",
        })) : [],
        cardio: on ? { activity: "Walking", minutes: cardioMinutes, intensity: "Easy", calories: 80 } : null,
      };
    }),
    weeks: ["Learn the movements", "Add 1 or 2 reps", "Add a set if comfortable", "Take it lighter"],
    meals: ["Breakfast", "Morning snack", "Lunch", "Evening snack", "Dinner"].map((meal) => ({ meal, items: "Sample placeholder (not a food suggestion)", serving: "-", calories: 360, protein: 18, carbs: 45, fat: 12 })),
  };
};
