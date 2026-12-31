import { useEffect, useState, type FormEvent } from "react";
import { api, errorText } from "../api/client";

const inputs = [
  ["fullName", "Full name", "text"], ["age", "Age (18 or older)", "number", 18, 100],
  ["heightCm", "Height (cm)", "number", 100, 250], ["weightKg", "Current weight (kg)", "number", 30, 300],
  ["targetWeightKg", "Target weight (kg)", "number", 30, 300],
] as const;
const selects = [
  ["goal", "Fitness goal", ["General Fitness", "Weight Loss", "Weight Gain", "Muscle Building", "Weight Maintenance"]],
  ["experience", "Experience level", ["Beginner", "Intermediate", "Advanced"]],
  ["location", "Workout location", ["Home", "Gym", "Both"]],
  ["diet", "Diet preference", ["Vegetarian", "Non-vegetarian", "Vegan", "Eggetarian"]],
] as const;
const areas = [["allergies", "Food allergies"], ["limitations", "Injuries or physical limitations"], ["notes", "Additional notes"]] as const;
const box = "mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-[#101331]";
const labelCls = "block text-sm font-medium text-slate-700";
const sectionCls = "card hover:!transform-none !p-4 sm:!p-6";
const headingCls = "border-b border-[#e6e7f5] pb-3 text-sm font-bold uppercase tracking-wide text-violet-700";

export default function ProfilePage() {
  const [saved, setSaved] = useState<Record<string, string | number> | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [gender, setGender] = useState("Prefer not to say");
  const [condition, setCondition] = useState("None");

  useEffect(() => {
    api.get("/fitness-profile")
      .then((r) => {
        const profile = r.data.data;
        const savedGender = String(profile?.gender ?? "Prefer not to say");
        setSaved(profile);
        setGender(savedGender);
        setCondition(savedGender === "Male" ? "None" : String(profile?.condition ?? "None"));
        setStatus("ready");
      })
      .catch((e) => { setMessage(errorText(e)); setIsError(true); setStatus("failed"); });
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    setIsError(false);
    try {
      const body = Object.fromEntries(new FormData(e.currentTarget));
      const res = await api[saved ? "put" : "post"]("/fitness-profile", body);
      setSaved(res.data.data);
      setMessage("Profile saved");
    } catch (err) {
      setMessage(errorText(err));
      setIsError(true);
    }
    setBusy(false);
  }

  return (
    <div className="w-full space-y-5">
      <header className="night rounded-3xl p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-wider text-sky-300">Personal setup</p>
        <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Your fitness profile</h1>
        <p className="mt-2 text-sm text-slate-300">Share your stats, goals, and preferences so FitAI can build a plan tailored to you.</p>
      </header>

      {status === "loading" && <p className={`${sectionCls} text-sm text-slate-600`}>Loading profile…</p>}

      {status === "ready" && (
        <form onSubmit={submit} className="space-y-5">
          <section className={sectionCls}>
            <h2 className={headingCls}>Body & measurements</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {inputs.map(([name, label, type, min, max]) => (
                <label key={name} className={`${labelCls} ${name === "fullName" ? "sm:col-span-2" : ""}`}>{label}
                  <input name={name} type={type} min={min} max={max} step={name === "age" ? 1 : "any"} required defaultValue={saved?.[name]} className={box} />
                </label>
              ))}
            </div>
          </section>

          <section className={sectionCls}>
            <h2 className={headingCls}>Training & diet preferences</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className={labelCls}>Gender
                <select
                  name="gender"
                  value={gender}
                  required
                  onChange={(e) => {
                    setGender(e.target.value);
                    if (e.target.value === "Male") setCondition("None");
                  }}
                  className={box}
                >
                  <option>Prefer not to say</option>
                  <option>Female</option>
                  <option>Male</option>
                  <option>Other</option>
                </select>
              </label>
              {selects.map(([name, label, options]) => (
                <label key={name} className={`${labelCls} ${name === "diet" ? "sm:col-span-2" : ""}`}>{label}
                  <select name={name} defaultValue={saved?.[name]} className={box}>
                    {options.map((o) => <option key={o}>{o}</option>)}
                  </select>
                </label>
              ))}
            </div>
          </section>

          <section className={sectionCls}>
            <h2 className={headingCls}>Health & notes</h2>
            <div className="mt-4 grid gap-4">
              {gender !== "Male" && (
                <label className={labelCls}>Diagnosed health condition
                  <select name="condition" value={condition} onChange={(e) => setCondition(e.target.value)} className={box}>
                    <option>None</option>
                    <option>PCOD / PMOS</option>
                  </select>
                </label>
              )}
              {areas.map(([name, label]) => (
                <label key={name} className={labelCls}>{label}
                  <textarea name={name} maxLength={500} defaultValue={saved?.[name]} className={`${box} min-h-24`} />
                </label>
              ))}
            </div>
          </section>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button disabled={busy} className="btn w-full sm:w-auto">
              {busy ? "Saving…" : "Save profile"}
            </button>
            {message && (
              <p role="status" className={`rounded-xl px-4 py-2.5 text-sm font-medium ${isError ? "bg-red-50 text-red-700" : "bg-violet-50 text-violet-800"}`}>
                {message}
              </p>
            )}
          </div>
        </form>
      )}

      {status === "failed" && message && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{message}</p>
      )}
    </div>
  );
}