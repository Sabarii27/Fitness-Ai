import { useEffect, useState, type ReactNode, type SVGProps } from "react";
import { Link } from "react-router-dom";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const makeIcon = (paths: ReactNode) => ({ size = 24, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    {paths}
  </svg>
);
const Activity = makeIcon(<path d="M22 12h-4l-3 9L9 3l-3 9H2" />);
const ArrowRight = makeIcon(<><path d="M5 12h14M12 5l7 7-7 7" /></>);
const Bot = makeIcon(<><rect x="3" y="8" width="18" height="13" rx="2" /><path d="M12 4v4M8 13h.01M16 13h.01M8 17h8" /><circle cx="12" cy="3" r="1" /></>);
const CalendarCheck = makeIcon(<><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18m-13 5 2 2 4-4" /></>);
const Dumbbell = makeIcon(<><path d="m6.5 6.5 11 11m-14-8 5-5m6 14 5-5M3 9l2-2m14 10 2-2M2 12l10 10M12 2l10 10" /></>);
const HeartPulse = makeIcon(<><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" /><path d="M3 12h5l2-3 3 6 2-3h6" /></>);
const Menu = makeIcon(<path d="M4 6h16M4 12h16M4 18h16" />);
const Salad = makeIcon(<><path d="M3 12h18a9 9 0 0 1-18 0Z" /><path d="M12 12c0-4 3-7 7-7M12 12c0-4-3-7-7-7m7 7V3" /></>);
const TrendingUp = makeIcon(<><path d="m3 17 6-6 4 4 8-8" /><path d="M15 7h6v6" /></>);
const X = makeIcon(<path d="M18 6 6 18M6 6l12 12" />);

const features = [
  [Dumbbell, "Smart workouts", "Sessions built around your level, days and limits."],
  [HeartPulse, "Cardio planning", "Walking, cycling and more, at a suitable intensity."],
  [Salad, "Meal plans", "Daily meals with estimated calories and macros."],
  [Activity, "Daily tracking", "Tick off workouts and meals, log water and weight."],
  [TrendingUp, "Weekly reports", "Review your week and approve suggested changes."],
  [Bot, "AI coach", "Ask for exercise swaps and recovery tips."],
] as const;
const steps = [
  ["Tell us about you", "Add your goal, level, diet and any injuries."],
  ["Pick your days", "Choose when you can train and for how long."],
  ["Train and track", "Follow your plan and watch your progress."],
] as const;
const glow = "bg-gradient-to-r from-violet-400 via-fuchsia-400 to-sky-400 bg-clip-text text-transparent";

export default function Landing() {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <main className="bg-[#070920] text-white">
      <section className="flex min-h-screen flex-col bg-cover bg-center px-6"
        style={{ backgroundImage: "linear-gradient(90deg, #070920f2 0%, #070920b3 50%, #2a125f66 100%), linear-gradient(0deg, #070920, transparent 30%), url('/gym.jpg')" }}>
        <header className="relative mx-auto w-full max-w-6xl py-6">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-2 text-2xl font-extrabold"><Dumbbell className="text-sky-400" aria-hidden />FitAI</p>
            <nav aria-label="Main navigation" className="hidden items-center gap-6 sm:flex">
              <a href="#features" className="hover:text-sky-300">Features</a>
              <a href="#how" className="hover:text-sky-300">How it works</a>
              <Link to="/login" className="rounded-full border border-white/30 px-5 py-2 backdrop-blur hover:bg-white/10">Log in</Link>
            </nav>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="landing-mobile-menu"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-white/20 bg-white/5 text-white backdrop-blur hover:bg-white/10 sm:hidden"
            >
              {menuOpen ? <X size={24} aria-hidden /> : <Menu size={24} aria-hidden />}
            </button>
          </div>
          {menuOpen && (
            <nav id="landing-mobile-menu" aria-label="Mobile navigation" className="mt-3 flex flex-col gap-2 rounded-2xl border border-white/15 bg-[#0b0e2a]/95 p-4 backdrop-blur sm:hidden">
              <a href="#features" onClick={() => setMenuOpen(false)} className="flex min-h-11 items-center rounded-xl px-3 font-medium hover:bg-white/10">Features</a>
              <a href="#how" onClick={() => setMenuOpen(false)} className="flex min-h-11 items-center rounded-xl px-3 font-medium hover:bg-white/10">How it works</a>
              <Link to="/login" onClick={() => setMenuOpen(false)} className="mt-1 flex min-h-11 items-center justify-center rounded-full border border-white/30 px-5 py-2 font-medium hover:bg-white/10">Log in</Link>
            </nav>
          )}
        </header>
        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center py-16">
          <p className="mb-6 w-fit rounded-full border border-sky-400/40 bg-sky-400/10 px-4 py-2 text-sm text-sky-200">Your AI personal trainer</p>
          <h1 className="max-w-3xl text-5xl font-extrabold uppercase leading-[1.05] md:text-8xl">Stronger starts <span className={glow}>today.</span></h1>
          <p className="my-8 max-w-xl text-lg text-slate-200">Workouts, cardio and meals planned around your body, your goals and your week.</p>
          <div className="flex flex-wrap gap-4">
            <Link to="/register" className="btn flex items-center gap-2">Start your plan <ArrowRight size={18} aria-hidden /></Link>
            <a href="#how" className="rounded-full border border-white/30 px-7 py-3 font-bold backdrop-blur hover:bg-white/10">See how it works</a>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-6 py-24">
        <h2 className="mb-12 text-4xl font-extrabold md:text-5xl">Everything in <span className={glow}>one place</span></h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(([Icon, title, text]) => (
            <div key={title} className="group rounded-3xl border border-white/10 bg-gradient-to-b from-white/10 to-transparent p-7 transition hover:-translate-y-2 hover:border-violet-400">
              <span className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-blue-500 transition group-hover:rotate-6"><Icon aria-hidden /></span>
              <h3 className="text-xl font-bold">{title}</h3><p className="mt-2 text-slate-300">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl px-6 pb-24">
        <h2 className="mb-12 text-4xl font-extrabold md:text-5xl">How it works</h2>
        <ol className="grid gap-5 md:grid-cols-3">
          {steps.map(([title, text], i) => (
            <li key={title} className="rounded-3xl bg-white/5 p-7"><span className={`text-6xl font-extrabold ${glow}`}>{i + 1}</span><h3 className="mt-4 text-xl font-bold">{title}</h3><p className="mt-2 text-slate-300">{text}</p></li>
          ))}
        </ol>
        <div className="night mt-20 rounded-[2rem] p-10 text-center">
          <CalendarCheck className="mx-auto mb-4 text-sky-400" size={40} aria-hidden />
          <h2 className="text-3xl font-extrabold">Your next workout is one plan away</h2>
          <Link to="/register" className="btn mt-8 inline-block">Create your account</Link>
        </div>
        <p className="mt-10 text-center text-sm text-slate-400">FitAI gives general fitness guidance, not medical advice.</p>
      </section>
    </main>
  );
}