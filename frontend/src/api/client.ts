import axios from "axios";

export type User = { id: string; name: string; email: string };
export const api = axios.create({ baseURL: "/api" });
export const errorText = (e: unknown) =>
  (axios.isAxiosError(e) && e.response?.data?.message) || "Cannot reach the server. Check that the backend is running.";
