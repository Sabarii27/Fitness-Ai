import express, { type ErrorRequestHandler } from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import { z } from "zod";
import { env } from "./config/env.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { profileRoutes } from "./modules/fitness-profile/profile.routes.js";
import { fitnessRoutes } from "./modules/fitness/fitness.routes.js";
import { ChatConversation } from "./modules/fitness/models.js";

const app = express();
app.set("trust proxy", 1);
app.use(helmet(), cors({ origin: env.CLIENT_URL, credentials: true }), express.json({ limit: "20kb" }), cookieParser());
app.use("/api/auth", authRoutes);
app.use("/api/fitness-profile", profileRoutes);
app.use("/api", fitnessRoutes);

const onError: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof z.ZodError) {
    const message = err.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(", ");
    res.status(400).json({ success: false, message });
  } else if (err.code === 11000) {
    res.status(409).json({ success: false, message: "That email is already registered" });
  } else {
    if (!err.status) console.error(err);
    res.status(err.status ?? 500).json({ success: false, message: err.expose ? err.message : "Request failed" });
  }
};
app.use(onError);

await mongoose.connect(env.MONGODB_URI);
await Promise.all([mongoose.model("User").init(), ChatConversation.init()]);
app.listen(env.PORT, () => console.log(`API running on http://localhost:${env.PORT}`));
