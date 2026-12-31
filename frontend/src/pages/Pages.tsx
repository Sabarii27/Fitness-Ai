import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode, type SVGProps } from "react";
import { Link } from "react-router-dom";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api, errorText } from "../api/client";
import { exerciseImages } from "../data/exerciseImages";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const makeIcon = (paths: ReactNode) => ({ size = 24, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>{paths}</svg>
);
const ActivityIcon = makeIcon(<path d="M22 12h-4l-3 9L9 3l-3 9H2" />);
const ArrowRightIcon = makeIcon(<><path d="M5 12h14M12 5l7 7-7 7" /></>);
const CalendarDaysIcon = makeIcon(<><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></>);
const DumbbellIcon = makeIcon(<><path d="m6.5 6.5 11 11m-14-7 7-7m3 17 7-7M3 10l7-7m4 18 7-7" /></>);
const MessageCircleIcon = makeIcon(<><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" /></>);
const SendIcon = makeIcon(<><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>);
const CoachIcon = makeIcon(<><rect x="4" y="7" width="16" height="13" rx="3" /><path d="M12 3v4M8 12h.01M16 12h.01M9 16h6" /></>);
const ScaleIcon = makeIcon(<><path d="m16 16 3-8 3 8a5 5 0 0 1-6 0ZM2 16l3-8 3 8a5 5 0 0 1-6 0ZM7 21h10M12 3v18m-4-18h8" /></>);
const UtensilsIcon = makeIcon(<><path d="M3 2v7a4 4 0 0 0 4 4v9M7 2v5m4-5v5a4 4 0 0 1-4 4m10-9v7a4 4 0 0 0 4 4v9m-4-20v6" /></>);

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const APP_TIME_ZONE = "Asia/Kolkata";
const todayFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: APP_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit", weekday: "long",
});
function getTodayInfo() {
  const now = new Date();
  const parts = Object.fromEntries(todayFormatter.formatToParts(now).map(({ type, value }) => [type, value]));
  const today = `${parts.year}-${parts.month}-${parts.day}`;
  return { now, today, month: today.slice(0, 7), weekday: parts.weekday };
}
function useTodayInfo() {
  const [info, setInfo] = useState(getTodayInfo);
  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = getTodayInfo();
      setInfo((previous) => previous.today === current.today ? previous : current);
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return info;
}
const box = "mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-[#101331]";
const btn = "btn";
const card = "card";
const formCard = "card hover:!transform-none !p-4 sm:!p-6";
const sectionHeading = "border-b border-[#e6e7f5] pb-3 text-sm font-bold uppercase tracking-wide text-violet-700";
const labelCls = "block text-sm font-medium text-slate-700";

function PageHeader({ eyebrow, title, subtitle, action }: { eyebrow: string; title: string; subtitle: string; action?: ReactNode }) {
  return (
    <header className="night flex flex-col gap-4 rounded-3xl p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-wider text-sky-300">{eyebrow}</p>
        <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">{title}</h1>
        <p className="mt-2 text-sm text-slate-300">{subtitle}</p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

function useData<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(true);
  const run = useCallback(async (action?: () => Promise<unknown>, done = "") => {
    setBusy(true);
    setMessage("");
    try {
      await action?.();
      setData((await api.get(url)).data.data);
      setMessage(done);
    } catch (e) {
      setMessage(errorText(e));
    }
    setBusy(false);
  }, [url]);
  useEffect(() => { run(); }, [run]);
  return { data, message, busy, run };
}

const Status = ({ busy, message }: { busy: boolean; message: string }) => {
  if (!busy && !message) return null;
  return <p role="status" className="rounded-xl bg-violet-50 px-4 py-2.5 text-sm font-medium text-violet-800">{busy ? "Loading…" : message}</p>;
};
const Mock = ({ on }: { on?: boolean }) => on ? <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-950">Mock mode: sample data, not personalised and ignores injuries and allergies.</p> : null;

type Schedule = { days: string[]; time: string; duration: number; location: string };
export function Availability() {
  const { month } = useTodayInfo();
  const { data, busy, message, run } = useData<Schedule>(`/schedules/${month}`);
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    run(() => api.put(`/schedules/${month}`, { ...Object.fromEntries(f), days: f.getAll("days") }), "Availability saved");
  }
  return (
    <form key={data ? "saved" : "new"} onSubmit={save} className="w-full space-y-5">
      <PageHeader
        eyebrow="Your schedule"
        title={`Availability for ${month}`}
        subtitle="Pick the days, time, and duration that fit your week so your plan stays realistic."
      />
      <section className={formCard}>
        <h2 className={sectionHeading}>Choose your workout days</h2>
        <p className="mt-3 text-sm text-slate-600">Select 1–6 days. The rest will be recovery days.</p>
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
          {DAYS.map((d) => <label key={d} className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium transition hover:border-violet-200 hover:bg-violet-50/50">
            <input type="checkbox" name="days" value={d} defaultChecked={data?.days.includes(d)} />{d}
          </label>)}
        </div>
      </section>
      <section className={formCard}>
        <h2 className={sectionHeading}>Session preferences</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className={labelCls}>Preferred time <input type="time" name="time" required defaultValue={data?.time ?? "07:00"} className={box} /></label>
          <label className={labelCls}>Workout length (minutes) <input type="number" name="duration" min={15} max={120} required defaultValue={data?.duration ?? 45} className={box} /></label>
          <label className={`${labelCls} sm:col-span-2`}>Where do you train? <select name="location" defaultValue={data?.location ?? "Home"} className={box}><option>Home</option><option>Gym</option><option>Both</option></select></label>
        </div>
      </section>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button disabled={busy} className={`${btn} w-full sm:w-auto`}>Save availability</button>
        <Status busy={busy} message={message} />
      </div>
    </form>
  );
}

type Plan = { mock: boolean; condition?: "None" | "PCOD / PMOS"; data: {
  days: { day: string; focus: string; warmup: string; cooldown: string;
    exercises: { name: string; muscle: string; sets: number; reps: string; restSec: number; minutes: number; difficulty: string; instructions: string }[];
    cardio: { activity: string; minutes: number; intensity: string; calories: number } | null }[];
  weeks: string[];
  meals: { meal: string; items: string; serving: string; calories: number; protein: number; carbs: number; fat: number }[];
} };

function exerciseImage(exercise: { name: string; muscle: string }) {
  const normalized = `${exercise.name}`.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (exerciseImages[normalized]) return exerciseImages[normalized];

  const aliases: Record<string, string> = {
    "sit to stand": "chair squat",
    "wall push up": "push up wide",
    "wall push-up": "push up wide",
    "push up": "push up wide",
  };
  const alias = aliases[normalized];
  if (alias && exerciseImages[alias]) return exerciseImages[alias];

  const matches = Object.keys(exerciseImages).filter((key) =>
    normalized === key ||
    normalized.includes(key) ||
    key.includes(normalized)
  );
  matches.sort((a, b) => b.length - a.length);
  if (matches[0]) return exerciseImages[matches[0]];

  const text = `${exercise.name} ${exercise.muscle}`.toLowerCase();
  if (/squat|lunge|plank|push.?up|burpee|mountain climber|crunch|sit.?up|bodyweight/.test(text)) return "/bodyweight.jpg";
  if (/bench|press|curl|row|deadlift|pull|dip|chest|back|shoulder|tricep|bicep|leg/.test(text)) return "/strength.jpg";
  return "/exercise.jpg";
}

function cardioImage(activity: string) {
  const text = activity.toLowerCase();
  if (/swim/.test(text)) return "/swimming.jpg";
  if (/elliptical|cross trainer/.test(text)) return exerciseImages["elliptical trainer"] ?? "/running.jpg";
  if (/\brow(?:ing)?\b/.test(text)) return exerciseImages["rowing stationary"] ?? "/running.jpg";
  if (/stair|stepper/.test(text)) return exerciseImages["stairmaster"] ?? "/walking.jpg";
  if (/running|run|jog|sprint/.test(text)) return "/running.jpg";
  if (/walking|walk|hike/.test(text)) return "/walking.jpg";
  if (/cycling|cycle|bike|biking/.test(text)) return "/cycling.jpg";
  return "/running.jpg";
}

function PlanImage({ name, fallback, className }: { name: string; fallback: string; className: string }) {
  const [source, setSource] = useState(fallback);
  useEffect(() => {
    setSource(fallback);
  }, [name, fallback]);
  return <img
    src={source}
    alt={name}
    className={className}
    loading="lazy"
    onError={() => {
      if (source !== fallback) setSource(fallback);
    }}
  />;
}

export function PlanPage({ view }: { view: "workout" | "cardio" | "diet" }) {
  const { month } = useTodayInfo();
  const { data, busy, message, run } = useData<Plan>(`/plans/${month}`);
  const [checkingRequirements, setCheckingRequirements] = useState(false);
  const [requirementWarning, setRequirementWarning] = useState("");
  const title = view === "workout" ? "Workout plan" : view === "cardio" ? "Cardio plan" : "Meal plan";
  const subtitle = view === "workout"
    ? "Structured weekly strength sessions built around your schedule and limits."
    : view === "cardio"
      ? "Daily cardio intensity and duration matched to your fitness profile."
      : "Balanced daily meal suggestions with estimated calories and macros.";

  async function createPlan() {
    setRequirementWarning("");
    setCheckingRequirements(true);
    try {
      const [profileResponse, availabilityResponse] = await Promise.all([
        api.get("/fitness-profile"),
        api.get(`/schedules/${month}`),
      ]);
      const missing: string[] = [];
      if (!profileResponse.data.data) missing.push("your fitness profile");
      if (!availabilityResponse.data.data?.days?.length) missing.push("your availability");
      if (missing.length) {
        setRequirementWarning(`Complete and save ${missing.join(" and ")} before generating a plan.`);
        return;
      }
    } catch (error) {
      setRequirementWarning(errorText(error));
      return;
    } finally {
      setCheckingRequirements(false);
    }
    await run(() => api.post(`/plans/${month}`), "New plan saved");
  }

  return (
    <div className="w-full space-y-5">
      <PageHeader
        eyebrow={`Your plan · ${month}`}
        title={title}
        subtitle={subtitle}
        action={<button disabled={busy || checkingRequirements} className={`${btn} w-full sm:w-auto`} onClick={createPlan}>{checkingRequirements ? "Checking requirements…" : busy ? "Please wait…" : "Create a new plan"}</button>}
      />
      <Status busy={busy} message={message} />
      {requirementWarning && (
        <div role="alert" className="flex gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <span aria-hidden="true" className="text-lg font-bold leading-5">⚠</span>
          <div>
            <p className="font-semibold">{requirementWarning}</p>
            <p className="mt-1">
              Go to <Link to="/profile" className="font-semibold underline">Profile</Link> and{" "}
              <Link to="/availability" className="font-semibold underline">Availability</Link> to complete and save them.
            </p>
          </div>
        </div>
      )}
      <Mock on={data?.mock} />
      {data?.condition === "PCOD / PMOS" && (view === "workout" || view === "diet") && (
        <p className="rounded-xl bg-amber-50 p-3.5 text-sm leading-6 text-amber-950">
          General guidance, not medical advice. Check this plan with your doctor or dietitian.
        </p>
      )}
      {!data && !busy && <p className={`${formCard} text-sm text-slate-600`}>Create your profile and set your availability to build a plan tailored to you.</p>}
      {view === "workout" && data && <section className={formCard}>
        <h2 className={sectionHeading}>Your 4-week progression</h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {data.data.weeks.map((w, i) => <li key={i} className="rounded-xl bg-violet-50 p-3.5"><span className="block text-xs font-bold uppercase tracking-wide text-violet-700">Week {i + 1}</span><span className="mt-1 block text-sm">{w}</span></li>)}
        </ol>
      </section>}
      {view === "workout" && data?.data.days.map((d) => (
        <section key={d.day} className={`${formCard} min-w-0`}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div><h2 className="text-lg font-bold sm:text-xl">{d.day}</h2><p className="mt-1 text-sm text-slate-600">{d.focus}</p></div>
            <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-800">{d.exercises.length ? `${d.exercises.length} exercises` : "Recovery day"}</span>
          </div>
          {!d.exercises.length && <p className="mt-4 text-sm text-slate-600">Take a rest day or do gentle movement if it feels comfortable.</p>}
          {d.warmup && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm"><b>Warm up:</b> {d.warmup}</p>}
          {d.exercises.length > 0 && <div className="mt-4 space-y-3">
            {d.exercises.map((x, i) => <article key={`${x.name}-${i}`} className="overflow-hidden rounded-xl border border-slate-200 sm:flex">
              <PlanImage name={`${x.name} exercise`} fallback={exerciseImage(x)} className="h-36 w-full object-cover sm:h-auto sm:w-44 sm:shrink-0" />
              <div className="min-w-0 flex-1 p-3 sm:p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <h3 className="font-bold">{i + 1}. {x.name}</h3>
                  <span className="text-xs text-slate-500">{x.muscle} · {x.difficulty}</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                  <p><b>{x.sets}</b> sets</p><p><b>{x.reps}</b> reps</p><p><b>{x.restSec}s</b> rest</p><p><b>{x.minutes} min</b></p>
                </div>
                {x.instructions && <p className="mt-3 break-words text-sm leading-6 text-slate-600">{x.instructions}</p>}
              </div>
            </article>)}
          </div>}
          {d.cardio && <div className="mt-3 flex overflow-hidden rounded-xl border border-emerald-100 bg-emerald-50">
            <PlanImage name={`${d.cardio.activity} cardio`} fallback={cardioImage(d.cardio.activity)} className="h-20 w-24 shrink-0 object-cover" />
            <p className="self-center p-3 text-sm"><b>Cardio:</b> {d.cardio.activity} · {d.cardio.minutes} min · {d.cardio.intensity}</p>
          </div>}
          {d.cooldown && <p className="mt-3 text-sm text-slate-600"><b>Cool down:</b> {d.cooldown}</p>}
        </section>
      ))}
      {view === "cardio" && data && (
        <div className="grid gap-4 sm:grid-cols-2">
          {data.data.days.map((d) => (
            <section key={d.day} className={`${card} min-w-0 overflow-hidden !p-0`}>
              {d.cardio ? (
                <>
                  <PlanImage name={`${d.cardio.activity} cardio`} fallback={cardioImage(d.cardio.activity)} className="h-36 w-full object-cover" />
                  <div className="p-4 sm:p-5"><div className="flex items-center justify-between gap-2"><h2 className="font-bold">{d.day}</h2><span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-800">{d.cardio.minutes} min</span></div>
                    <p className="mt-2 break-words text-sm leading-6 text-slate-600">{d.cardio.activity} · {d.cardio.intensity} pace <span className="block text-xs">About {d.cardio.calories} kcal (estimate)</span></p>
                  </div>
                </>
              ) : (
                <div className="flex min-h-36 items-center gap-3 p-4 sm:p-5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-100 font-bold text-sky-800">{d.day.slice(0, 2)}</span>
                  <div><h2 className="font-bold">{d.day}</h2><p className="mt-1 text-sm text-slate-600">Rest and recovery</p></div>
                </div>
              )}
            </section>
          ))}
        </div>
      )}
      {view === "diet" && data && <>
        <p className="rounded-xl bg-amber-50 p-3.5 text-sm leading-6 text-amber-950">Nutrition amounts are estimates. Check ingredients and serving sizes, especially for allergies.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {data.data.meals.map((m) => <article key={m.meal} className={`${card} min-w-0 !p-4 sm:!p-5`}>
              <div className="flex items-start justify-between gap-2"><h2 className="font-bold">{m.meal}</h2><span className="shrink-0 rounded-full bg-violet-50 px-3 py-1 text-sm font-bold text-violet-800">{m.calories} kcal</span></div>
              <p className="mt-3 break-words leading-6">{m.items}</p>
              <p className="mt-2 text-sm text-slate-600">Serving: {m.serving}</p>
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center text-xs sm:text-sm">
                <p><b className="block">{m.protein} g</b>protein</p><p><b className="block">{m.carbs} g</b>carbs</p><p><b className="block">{m.fat} g</b>fat</p>
              </div>
          </article>)}
        </div>
      </>}
    </div>
  );
}

type Log = { date: string; done: string[]; water: number; weight: number | null; note: string };
type TodayActivity = { id: string; label: string; kind: "exercise" | "cardio" | "meal" };
export function Tracking() {
  const { today, month, weekday } = useTodayInfo();
  const logs = useData<Log[]>("/logs");
  const plan = useData<Plan>(`/plans/${month}`);
  if (!logs.data) return (
    <div className="w-full space-y-5">
      <PageHeader eyebrow="Daily check-in" title={`Today, ${weekday}`} subtitle="Tick off today's workouts and meals, and log your water and weight." />
      <Status {...logs} />
    </div>
  );
  const log = logs.data.find((l) => l.date === today);
  const day = plan.data?.data.days.find((d) => d.day === weekday);
  const items: TodayActivity[] = [
    ...(day?.exercises.map((x) => ({ id: `ex:${x.name}`, label: x.name, kind: "exercise" as const })) ?? []),
    ...(day?.cardio ? [{ id: "cardio", label: `Cardio: ${day.cardio.activity}`, kind: "cardio" as const }] : []),
    ...(plan.data?.data.meals.map((m) => ({ id: `meal:${m.meal}`, label: m.meal, kind: "meal" as const })) ?? []),
  ];
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    logs.run(() => api.put(`/logs/${today}`, { done: f.getAll("done"), water: Number(f.get("water")), weight: f.get("weight") ? Number(f.get("weight")) : null, note: f.get("note") }), "Saved");
  }
  return (
    <form key={`${today}-${log?.date}-${items.length}`} onSubmit={save} className="w-full space-y-5">
      <PageHeader eyebrow="Daily check-in" title={`Today, ${weekday}`} subtitle="Tick off today's workouts and meals, and log your water and weight." />
      {!items.length && <p className={`${formCard} text-sm text-slate-600`}>{plan.busy ? "Loading plan…" : "Generate a plan to see today's activities."}</p>}
      {items.length > 0 && <section className={formCard}>
        <h2 className={sectionHeading}>Today's activities</h2>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {items.map((item) => {
            const image = item.kind === "cardio"
              ? cardioImage(item.label.replace("Cardio: ", ""))
              : exerciseImage({ name: item.label, muscle: "" });
            return <label key={item.id} className="flex min-h-16 cursor-pointer items-center gap-3 overflow-hidden rounded-xl border border-slate-200 pr-3 text-sm font-medium transition hover:border-violet-200 hover:bg-violet-50/50">
            {item.kind !== "meal" && <PlanImage name={item.label} fallback={image} className="h-16 w-20 shrink-0 object-cover" />}
            <input type="checkbox" name="done" value={item.id} defaultChecked={log?.done.includes(item.id)} />
            <span>{item.label}</span>
          </label>;
          })}
        </div>
      </section>}
      <section className={formCard}>
        <h2 className={sectionHeading}>Hydration, weight & notes</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className={labelCls}>Water (glasses) <input type="number" name="water" min={0} max={30} defaultValue={log?.water ?? 0} className={box} /></label>
          <label className={labelCls}>Body weight (kg) <input type="number" name="weight" step="any" min={30} max={300} defaultValue={log?.weight ?? ""} className={box} /></label>
          <label className={`${labelCls} sm:col-span-2`}>Notes <textarea name="note" maxLength={500} defaultValue={log?.note} className={`${box} min-h-24`} /></label>
        </div>
      </section>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button disabled={logs.busy} className={`${btn} w-full sm:w-auto`}>{logs.busy ? "Saving…" : "Save today's check-in"}</button>
        <Status {...logs} />
      </div>
    </form>
  );
}

export function Dashboard({ name }: { name: string }) {
  const { now, today, month } = useTodayInfo();
  const logs = useData<Log[]>("/logs");
  const profile = useData<{ weightKg: number; targetWeightKg: number }>("/fitness-profile");
  const schedule = useData<Schedule>(`/schedules/${month}`);
  const all = [...(logs.data ?? [])].reverse();
  const sinceDate = new Date(`${today}T00:00:00Z`);
  sinceDate.setUTCDate(sinceDate.getUTCDate() - 6);
  const since = sinceDate.toISOString().slice(0, 10);
  const week = all.filter((l) => l.date >= since);
  const trained = (list: Log[]) => list.filter((l) => l.done.some((x) => x.startsWith("ex:"))).length;
  const weights = all.filter((l) => l.weight);
  const current = weights.at(-1)?.weight ?? profile.data?.weightKg;
  const target = profile.data?.targetWeightKg;
  const planned = schedule.data?.days.length;
  const completedThisWeek = trained(week);
  const goal = planned ? Math.min(100, Math.round((completedThisWeek / planned) * 100)) : 0;
  const meals = week.reduce((a, l) => a + l.done.filter((x) => x.startsWith("meal:")).length, 0);
  const workoutsThisMonth = trained(all.filter((l) => l.date.startsWith(month)));
  const dateLabel = new Intl.DateTimeFormat(undefined, {
    timeZone: APP_TIME_ZONE, weekday: "long", month: "long", day: "numeric",
  }).format(now);
  const stats = [
    { label: "Workouts this week", value: planned ? `${completedThisWeek}/${planned}` : String(completedThisWeek), detail: planned ? `${goal}% of your weekly target` : "Set your training days", Icon: DumbbellIcon, color: "bg-violet-100 text-violet-700" },
    { label: "Meals tracked", value: String(meals), detail: week.length ? `Across ${week.length} logged days` : "Start with today's check-in", Icon: UtensilsIcon, color: "bg-emerald-100 text-emerald-700" },
    { label: "Current weight", value: current ? `${current} kg` : "—", detail: current !== undefined && target !== undefined ? `${Math.abs(current - target).toFixed(1)} kg from your target` : "Add a target in your profile", Icon: ScaleIcon, color: "bg-sky-100 text-sky-700" },
    { label: "Workout days this month", value: String(workoutsThisMonth), detail: "Keep building your streak", Icon: CalendarDaysIcon, color: "bg-amber-100 text-amber-700" },
  ];
  const recentLogs = [...week].reverse().slice(0, 4);
  return (
    <div className="space-y-5 sm:space-y-6">
      <section className="relative isolate overflow-hidden rounded-3xl bg-[#0b0e2a] p-5 text-white shadow-xl sm:p-8 lg:p-10"
        style={{ backgroundImage: "linear-gradient(100deg, #090b22f2 0%, #13133fdc 52%, #152d69a8 100%), url('/gym.jpg')", backgroundPosition: "center 55%", backgroundSize: "cover" }}>
        <div className="relative grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="min-w-0">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-sky-200">Your fitness dashboard</p>
            <h1 className="break-words text-2xl font-extrabold sm:text-3xl lg:text-4xl">Welcome back, {name}</h1>
            <p className="mt-2 text-sm text-slate-200 sm:text-base">{dateLabel} <span className="mx-1 text-slate-400">·</span> Small steps make strong progress.</p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <Link to="/tracking" className="btn inline-flex min-h-11 items-center justify-center gap-2 !bg-white !text-violet-800 !shadow-none hover:!bg-violet-50">Today's check-in <ArrowRightIcon size={17} aria-hidden /></Link>
              <Link to="/chat" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/30 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10"><MessageCircleIcon size={17} aria-hidden />Ask your coach</Link>
            </div>
          </div>
          <div className="flex items-center gap-4 justify-self-center rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm sm:block sm:border-0 sm:bg-transparent sm:p-0 sm:text-center">
            <div role="img" aria-label={`Weekly workout goal ${goal}%`} className="grid h-24 w-24 shrink-0 place-items-center rounded-full sm:mx-auto sm:h-32 sm:w-32" style={{ background: `conic-gradient(#38bdf8 ${goal}%, #ffffff30 0)` }}>
              <div className="grid h-[4.5rem] w-[4.5rem] place-items-center rounded-full bg-[#101333] text-center sm:h-24 sm:w-24">
                <p><b className="block text-2xl font-extrabold sm:text-3xl">{goal}%</b><span className="text-[10px] text-slate-300 sm:text-xs">weekly goal</span></p>
              </div>
            </div>
            <p className="max-w-32 text-sm font-semibold text-slate-100 sm:mt-3 sm:max-w-none">{planned ? `${completedThisWeek} of ${planned} workout days done` : "Set your training days"}</p>
          </div>
        </div>
      </section>

      <section aria-label="Your weekly summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ label, value, detail, Icon, color }) => (
          <article key={label} className="card group min-w-0 !p-3 sm:!p-4">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl sm:h-11 sm:w-11 ${color}`}><Icon size={20} aria-hidden /></span>
              <p className="min-w-0 text-xs font-semibold leading-4 text-slate-600 sm:text-sm">{label}</p>
            </div>
            <p className="mt-3 break-words text-xl font-extrabold text-slate-950 sm:text-2xl">{value}</p>
            <p className="mt-1 text-[11px] leading-4 text-slate-500 sm:text-xs">{detail}</p>
          </article>
        ))}
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(260px,.85fr)]">
        <section className="card min-w-0 !p-4 sm:!p-5">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div><h2 className="text-lg font-bold sm:text-xl">Weight progress</h2><p className="mt-1 text-sm text-slate-500">{target ? `Your target is ${target} kg` : "Track your weight to see your progress over time."}</p></div>
            <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700">{weights.length ? `${weights.length} entries` : "Getting started"}</span>
          </div>
          {weights.length ? (
            <div className="h-56 w-full sm:h-64">
              <ResponsiveContainer>
                <LineChart data={weights} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                  <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                  <YAxis domain={["auto", "auto"]} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e6e7f5" }} />
                  <Line type="monotone" dataKey="weight" name="Weight" stroke="#6d3df5" strokeWidth={3} dot={{ r: 4, fill: "#6d3df5" }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="grid min-h-44 place-items-center rounded-2xl border border-dashed border-violet-200 bg-violet-50/50 p-5 text-center">
              <div><span className="mx-auto mb-2 grid h-11 w-11 place-items-center rounded-full bg-white text-violet-700 shadow-sm"><ActivityIcon size={21} aria-hidden /></span><p className="font-semibold">Your progress will appear here</p><p className="mt-1 text-sm text-slate-500">Log your weight in Today to start your chart.</p><Link to="/tracking" className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-violet-700 hover:text-violet-900">Go to check-in <ArrowRightIcon size={15} aria-hidden /></Link></div>
            </div>
          )}
        </section>

        <section className="card !p-4 sm:!p-5">
          <h2 className="text-lg font-bold sm:text-xl">Quick actions</h2>
          <p className="mt-1 text-sm text-slate-500">Pick up where you left off.</p>
          <div className="mt-4 space-y-2">
            {[
              { label: "View workout plan", detail: "See today's exercises", to: "/workouts", Icon: DumbbellIcon, tone: "bg-violet-100 text-violet-700" },
              { label: "Log today's progress", detail: "Check off activities", to: "/tracking", Icon: ActivityIcon, tone: "bg-sky-100 text-sky-700" },
              { label: "Ask your AI coach", detail: "Get help with your plan", to: "/chat", Icon: MessageCircleIcon, tone: "bg-emerald-100 text-emerald-700" },
            ].map(({ label, detail, to, Icon, tone }) => (
              <Link key={to} to={to} className="group flex min-h-16 items-center gap-3 rounded-2xl border border-slate-100 p-3 transition hover:border-violet-200 hover:bg-violet-50/60">
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone}`}><Icon size={19} aria-hidden /></span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-bold">{label}</span><span className="mt-0.5 block text-xs text-slate-500">{detail}</span></span>
                <ArrowRightIcon size={17} aria-hidden className="shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-violet-700" />
              </Link>
            ))}
          </div>
        </section>
      </div>

      <section className="card !p-4 sm:!p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div><h2 className="text-lg font-bold sm:text-xl">Recent activity</h2><p className="mt-1 text-sm text-slate-500">Your latest check-ins this week.</p></div>
          <Link to="/tracking" className="shrink-0 text-sm font-bold text-violet-700 hover:text-violet-900">View all</Link>
        </div>
        {recentLogs.length ? <ul className="divide-y divide-slate-100">
          {recentLogs.map((log) => <li key={log.date} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <div className="flex min-w-0 items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700"><CalendarDaysIcon size={18} aria-hidden /></span><span className="min-w-0"><span className="block font-semibold">{new Date(`${log.date}T12:00:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</span><span className="block text-xs text-slate-500">{log.done.length} activities completed</span></span></div>
            <span className="text-sm text-slate-600">{log.weight ? `${log.weight} kg` : `${log.water} glasses of water`}</span>
          </li>)}
        </ul> : <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">No check-ins yet. Your first one is a great place to start.</p>}
      </section>
      <Status {...logs} />
    </div>
  );
}

export function ChatPage() {
  type Conversation = { _id: string; title: string; createdAt: string; updatedAt: string };
  type ChatMessage = { _id: string; role: string; text: string };
  const [conversations, setConversations] = useState<Conversation[] | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(true);
  const [status, setStatus] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const selection = useRef(0);
  const composer = useRef<HTMLTextAreaElement>(null);
  const messagesEnd = useRef<HTMLDivElement>(null);
  const starterPrompts = [
    "How can I improve my workout?",
    "Suggest an easier exercise alternative",
    "How should I recover after training?",
  ];

  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  useEffect(() => {
    let active = true;
    api.get<{ data: Conversation[] }>("/chat/conversations")
      .then((response) => { if (active) setConversations(response.data.data); })
      .catch((error) => { if (active) setStatus(errorText(error)); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, []);

  function startNewChat() {
    selection.current += 1;
    setActiveId(null);
    setMessages([]);
    setText("");
    setStatus("");
    setHistoryOpen(false);
  }

  async function openConversation(id: string) {
    const request = ++selection.current;
    setBusy(true);
    setStatus("");
    setActiveId(id);
    setMessages([]);
    setHistoryOpen(false);
    try {
      const response = await api.get<{ data: ChatMessage[] }>(`/chat/conversations/${id}/messages`);
      if (request === selection.current) setMessages(response.data.data);
    } catch (error) {
      if (request === selection.current) setStatus(errorText(error));
    } finally {
      if (request === selection.current) setBusy(false);
    }
  }

  async function send(e: FormEvent) {
    e.preventDefault();
    const question = text.trim();
    if (!question || busy) return;
    setBusy(true);
    setSending(true);
    setStatus("");
    try {
      const response = await api.post<{ data: string; conversation: Conversation }>("/chat", {
        text: question,
        ...(activeId ? { conversationId: activeId } : {}),
      });
      setActiveId(response.data.conversation._id);
      setMessages((current) => [
        ...current,
        { _id: `${Date.now()}-user`, role: "user", text: question },
        { _id: `${Date.now()}-coach`, role: "assistant", text: response.data.data },
      ]);
      setConversations((current) => [
        response.data.conversation,
        ...(current ?? []).filter((conversation) => conversation._id !== response.data.conversation._id),
      ]);
      setText("");
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
      setSending(false);
    }
  }

  const activeConversation = conversations?.find((conversation) => conversation._id === activeId);

  return (
    <div className="flex min-h-[75vh] w-full flex-col gap-4">
      <PageHeader
        eyebrow="Personal fitness help"
        title="AI fitness coach"
        subtitle="Ask a question about your plan, exercises, or recovery. For medical concerns, contact a healthcare professional."
        action={<button type="button" onClick={startNewChat} disabled={busy} className={`${btn} min-h-11 w-full !bg-white !text-violet-800 !shadow-none hover:!bg-violet-50 sm:w-auto`}>+ New chat</button>}
      />
      <button type="button" onClick={() => setHistoryOpen((open) => !open)} aria-expanded={historyOpen} className="flex min-h-11 w-full items-center justify-between rounded-xl border border-violet-200 bg-white px-4 text-left text-sm font-bold text-violet-800 shadow-sm md:hidden">
        <span>{historyOpen ? "Back to chat" : "Recent conversations"}</span>
        <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs">{conversations?.length ?? 0}</span>
      </button>
      <div className="grid min-h-[65vh] flex-1 gap-4 md:grid-cols-[260px_minmax(0,1fr)]">
        <aside className={`${historyOpen ? "block" : "hidden"} min-w-0 overflow-hidden rounded-2xl border border-violet-100 bg-white shadow-[0_16px_50px_-36px_#312e81] md:block`}>
          <div className="border-b border-violet-100 bg-gradient-to-br from-violet-50 to-sky-50 p-4">
            <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-violet-700 shadow-sm"><MessageCircleIcon size={20} aria-hidden /></span><div><h2 className="font-bold">Your chats</h2><p className="mt-0.5 text-xs text-slate-500">Pick up where you left off</p></div></div>
          </div>
          <div className="max-h-[55vh] space-y-1 overflow-y-auto p-2 md:max-h-[65vh]">
            {conversations?.map((conversation) => (
              <button key={conversation._id} type="button" disabled={busy} onClick={() => openConversation(conversation._id)} className={`block min-h-16 w-full rounded-xl border px-3 py-2.5 text-left transition disabled:opacity-60 ${activeId === conversation._id ? "border-violet-200 bg-violet-50 shadow-sm" : "border-transparent hover:border-slate-100 hover:bg-slate-50"}`}>
                <span className="block break-words text-sm font-semibold leading-5">{conversation.title}</span>
                <span className="mt-1.5 block text-xs text-slate-500">{new Date(conversation.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
              </button>
            ))}
            {conversations?.length === 0 && !busy && <p className="m-2 rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-500">Your saved conversations will appear here.</p>}
            {conversations === null && busy && <p className="p-3 text-sm text-slate-500">Loading your chats…</p>}
          </div>
        </aside>

        <section className={`${historyOpen ? "hidden" : "flex"} min-h-[65vh] min-w-0 flex-col overflow-hidden rounded-2xl border border-violet-100 bg-white shadow-[0_16px_50px_-36px_#312e81] md:flex`}>
          <header className="flex items-center gap-3 border-b border-white/10 bg-gradient-to-r from-[#17123d] via-violet-900 to-indigo-800 px-4 py-3.5 text-white sm:px-5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/20"><CoachIcon size={23} aria-hidden /></span>
            <div className="min-w-0 flex-1"><h2 className="truncate font-bold">{activeConversation?.title ?? "Your fitness coach"}</h2><p className="mt-0.5 flex items-center gap-1.5 text-xs text-violet-100"><span className="h-2 w-2 rounded-full bg-emerald-400" />Ready to help with your fitness goals</p></div>
            <span className="hidden rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold sm:inline">FitAI Coach</span>
          </header>
          <div className="flex-1 space-y-4 overflow-y-auto bg-gradient-to-b from-slate-50 via-white to-violet-50/50 p-3 sm:p-5" aria-live="polite">
            {activeId === null && messages.length === 0 && !busy && (
              <div className="grid min-h-64 place-items-center rounded-2xl border border-violet-100/80 bg-white/80 p-5 text-center shadow-sm sm:min-h-80">
                <div className="w-full max-w-lg">
                  <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-blue-600 text-white shadow-lg shadow-violet-200"><CoachIcon size={27} aria-hidden /></span>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-700">Your personal fitness helper</p>
                  <h2 className="mt-2 text-xl font-extrabold sm:text-2xl">What would you like help with?</h2>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">Ask about your plan, an exercise, or how to recover. Choose a suggestion or type your own question below.</p>
                  <div className="mt-5 grid gap-2 text-left sm:grid-cols-3">
                    {starterPrompts.map((prompt) => <button key={prompt} type="button" onClick={() => { setText(prompt); composer.current?.focus(); }} className="min-h-16 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold leading-5 text-slate-700 transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-800 focus-visible:border-violet-400">{prompt}</button>)}
                  </div>
                </div>
              </div>
            )}
            {activeId !== null && messages.length === 0 && !busy && !status && (
              <div className="mx-auto mt-8 max-w-md rounded-2xl border border-violet-100 bg-white p-5 text-center shadow-sm">
                <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-violet-50 text-violet-700"><MessageCircleIcon size={21} aria-hidden /></span>
                <p className="mt-3 font-bold">Ready when you are</p>
                <p className="mt-1 text-sm leading-6 text-slate-600">Send a question to continue this conversation.</p>
              </div>
            )}
            {messages.map((chatMessage) => {
              const fromUser = chatMessage.role === "user";
              return <div key={chatMessage._id} className={`flex items-end gap-2.5 ${fromUser ? "justify-end" : "justify-start"}`}>
                {!fromUser && <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-700"><CoachIcon size={17} aria-hidden /></span>}
                <article className={`max-w-[88%] min-w-0 rounded-2xl px-4 py-3 shadow-sm sm:max-w-[78%] ${fromUser ? "rounded-br-md bg-gradient-to-br from-violet-700 to-indigo-700 text-white" : "rounded-bl-md border border-slate-200 bg-white"}`}>
                  <p className={`mb-1.5 text-[11px] font-bold uppercase tracking-wider ${fromUser ? "text-violet-100" : "text-violet-700"}`}>{fromUser ? "You" : "FitAI coach"}</p>
                  <p className="whitespace-pre-wrap break-words text-sm leading-6 sm:text-base sm:leading-7">{chatMessage.text}</p>
                </article>
                {fromUser && <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-slate-200 text-[10px] font-extrabold text-slate-700">YOU</span>}
              </div>;
            })}
            {busy && activeId !== null && messages.length === 0 && <p className="text-sm text-slate-500">Loading conversation…</p>}
            {sending && <div className="flex items-end gap-2.5" role="status" aria-label="FitAI coach is replying">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-700"><CoachIcon size={17} aria-hidden /></span>
              <div className="rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 shadow-sm">Coach is thinking…</div>
            </div>}
            <div ref={messagesEnd} />
          </div>
          <form onSubmit={send} className="border-t border-slate-100 bg-white p-3 sm:p-4">
            <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 transition focus-within:border-violet-300 focus-within:ring-4 focus-within:ring-violet-100">
              <textarea ref={composer} aria-label="Message your coach" placeholder="Ask your fitness coach…" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); }
              }} required maxLength={1000} rows={2} className="min-h-12 w-full flex-1 resize-y !rounded-xl !border-0 !bg-transparent p-3 text-sm text-[#101331] !shadow-none" />
              <button type="submit" disabled={busy || !text.trim()} aria-label={busy ? "Sending message" : "Send message"} className="flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 px-4 font-bold text-white shadow-md shadow-violet-200 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">
                <SendIcon size={17} aria-hidden /><span className="hidden sm:inline">{busy ? "Sending…" : "Send"}</span>
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 px-1 text-[11px] text-slate-500"><span>Enter to send · Shift + Enter for a new line</span><span>{text.length}/1000</span></div>
          </form>
        </section>
      </div>
      {status && <p role="status" className="text-sm text-slate-600">{status}</p>}
    </div>
  );
}

export function Reports() {
  const { data, busy, message, run } = useData<{ _id: string; summary: string; suggestions: string[]; status: string; mock: boolean; createdAt: string }[]>("/reports");
  return (
    <div className="w-full space-y-5">
      <PageHeader
        eyebrow="Your progress"
        title="Weekly reports"
        subtitle="Review your past 7 days of activity and approve plan adjustments."
        action={<button disabled={busy} className={`${btn} w-full sm:w-auto`} onClick={() => run(() => api.post("/reports"), "Report ready")}>{busy ? "Preparing report…" : "Review my last 7 days"}</button>}
      />
      <Status busy={busy} message={message} />
      {data?.length === 0 && !busy && (
        <p className={`${formCard} text-sm text-slate-600`}>No weekly reports yet. Click "Review my last 7 days" to generate your first summary.</p>
      )}
      {data?.map((r) => (
        <section key={r._id} className={`${formCard} min-w-0`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e6e7f5] pb-3">
            <h2 className="font-bold">{new Date(r.createdAt).toLocaleDateString()}</h2>
            <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-800">{r.status}</span>
          </div>
          <p className="mt-3 whitespace-pre-wrap break-words leading-7">{r.summary}</p>
          {r.suggestions.length > 0 && <div className="mt-4"><h3 className="mb-2 text-sm font-bold text-violet-700">Suggestions to consider</h3><ul className="space-y-2">{r.suggestions.map((s, i) => <li key={`${i}-${s}`} className="flex gap-2 text-sm leading-6"><span className="font-bold text-violet-700">{i + 1}.</span><span className="min-w-0 break-words">{s}</span></li>)}</ul></div>}
          {r.mock && <p className="mt-3 rounded-lg bg-amber-50 p-2 text-sm">Sample report, not personalised.</p>}
          {r.status === "pending" ? ["accepted", "rejected"].map((status) => (
            <button key={status} className="mt-4 mr-3 min-h-11 rounded-full border border-violet-200 px-4 font-bold text-violet-800 hover:bg-violet-50" onClick={() => run(() => api.patch(`/reports/${r._id}`, { status }))}>{status === "accepted" ? "Use suggestions" : "Dismiss"}</button>
          )) : <p className="mt-3 text-sm text-slate-600">{r.status === "accepted" ? "Your approved suggestions will be considered next time you create a plan." : "You dismissed these suggestions."}</p>}
        </section>
      ))}
    </div>
  );
}