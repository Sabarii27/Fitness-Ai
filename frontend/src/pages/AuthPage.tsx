import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api, errorText, type User } from "../api/client";

export default function AuthPage({ mode, onLogin }: { mode: "login" | "register"; onLogin: (u: User) => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isNew = mode === "register";
  const input = "w-full rounded-lg border border-slate-300 p-3";

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const body = Object.fromEntries(new FormData(e.currentTarget));
      const res = await api.post(`/auth/${mode}`, body);
      onLogin(res.data.data);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <main className="night grid min-h-screen place-items-center p-4">
      <form onSubmit={submit} className="w-full max-w-md space-y-4 rounded-3xl bg-white p-8 text-slate-900 shadow-2xl">
        <Link to="/" className="font-bold text-violet-700">FitAI</Link>
        <h1 className="text-3xl font-bold text-slate-950">{isNew ? "Create your account" : "Log in to FitAI"}</h1>
        {isNew && <label className="block">Name<input name="name" required minLength={2} className={input} /></label>}
        <label className="block">Email<input name="email" type="email" required className={input} /></label>
        <label className="block">Password<input name="password" type="password" required minLength={8} maxLength={72} className={input} /></label>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button disabled={busy} className="btn w-full">
          {busy ? "Please wait" : isNew ? "Create account" : "Log in"}
        </button>
        <Link className="block text-violet-700 underline" to={isNew ? "/login" : "/register"}>
          {isNew ? "I already have an account" : "Create a new account"}
        </Link>
      </form>
    </main>
  );
}