import { Router, type Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { env } from "../../config/env.js";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { User } from "./user.model.js";

const login = z.object({
  email: z.email().toLowerCase(),
  password: z.string().min(8).max(72),
});
const register = login.extend({ name: z.string().trim().min(2).max(60) });

const cookie = { httpOnly: true, sameSite: "lax", secure: env.NODE_ENV === "production" } as const;
const limit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 });

function send(res: Response, status: number, user: { id?: string; name: string; email: string }) {
  const token = jwt.sign({ sub: user.id! }, env.JWT_SECRET, { expiresIn: "7d" });
  res.cookie("token", token, { ...cookie, maxAge: 7 * 24 * 60 * 60 * 1000 });
  res.status(status).json({ success: true, data: { id: user.id, name: user.name, email: user.email } });
}

export const authRoutes = Router();

authRoutes.post("/register", limit, async (req, res) => {
  const { password, ...data } = register.parse(req.body);
  const user = await User.create({ ...data, passwordHash: await bcrypt.hash(password, 12) });
  send(res, 201, user);
});

authRoutes.post("/login", limit, async (req, res) => {
  const { email, password } = login.parse(req.body);
  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    res.status(401).json({ success: false, message: "Wrong email or password" });
    return;
  }
  send(res, 200, user);
});

authRoutes.post("/logout", (_req, res) => {
  res.clearCookie("token", cookie).json({ success: true });
});

authRoutes.get("/me", requireAuth, async (_req, res) => {
  const user = await User.findById(res.locals.userId);
  if (!user) {
    res.status(401).json({ success: false, message: "Please log in" });
    return;
  }
  res.json({ success: true, data: { id: user.id, name: user.name, email: user.email } });
});
