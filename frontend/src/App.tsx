import { useEffect, useState } from "react";
import type { SVGProps } from "react";
import { Navigate, NavLink, Route, Routes } from "react-router-dom";
import { api, errorText, type User } from "./api/client";
import AuthPage from "./pages/AuthPage";
import Landing from "./pages/Landing";
import ProfilePage from "./pages/ProfilePage";
import { Availability, ChatPage, Dashboard, PlanPage, Reports, Tracking } from "./pages/Pages";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
function makeIcon(path: string) {
  return function Icon({ size = 24, ...props }: IconProps) {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d={path} /></svg>;
  };
}
const Bot = makeIcon("M12 8V4H8M5 12H3m18 0h-2M7 8h10a2 2 0 0 1 2 2v8H5v-8a2 2 0 0 1 2-2Zm2 5h.01M15 13h.01M9 18v2m6-2v2");
const CalendarDays = makeIcon("M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2Zm3 10h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01");
const CheckSquare = makeIcon("M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11");
const ClipboardList = makeIcon("M9 5H5a2 2 0 0 0-2 2v13h18V7a2 2 0 0 0-2-2h-4M9 3h6v4H9zM8 12h8m-8 4h8");
const Dumbbell = makeIcon("m6.5 6.5 11 11m-14-7 7-7m3 17 7-7M3 10l7-7m4 18 7-7M2 12l10-10m0 20 10-10");
const HeartPulse = makeIcon("M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8ZM3 12h5l2-3 3 6 2-3h6");
const LayoutDashboard = makeIcon("M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z");
const LogOut = makeIcon("M10 17l5-5-5-5m5 5H3m9-9h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7");
const Menu = makeIcon("M4 6h16M4 12h16M4 18h16");
const Salad = makeIcon("M3 12h18l-2 9H5l-2-9Zm2 0a7 7 0 0 1 14 0M12 5V2m-5 5L5 5m12 2 2-2m-7 7 2-3");
const UserIcon = makeIcon("M20 21a8 8 0 0 0-16 0m8-10a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z");
const X = makeIcon("M18 6 6 18M6 6l12 12");

const links = [["/", "Dashboard"], ["/profile", "Profile"], ["/availability", "Availability"], ["/workouts", "Workouts"], ["/cardio", "Cardio"], ["/diet", "Diet"], ["/tracking", "Today"], ["/chat", "AI chat"], ["/reports", "Weekly reports"]];

const icons = [LayoutDashboard, UserIcon, CalendarDays, Dumbbell, HeartPulse, Salad, CheckSquare, Bot, ClipboardList];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    api.get("/auth/me").then((r) => setUser(r.data.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  async function logout() {
    try {
      await api.post("/auth/logout");
      setMenuOpen(false);
      setUser(null);
    } catch (e) {
      setError(errorText(e));
    }
  }

  if (loading) return (
    <main role="status" aria-label="Loading FitAI" className="grid min-h-screen place-items-center overflow-hidden bg-gradient-to-br from-slate-950 via-[#101331] to-violet-950 px-6 text-white">
      <div className="flex flex-col items-center text-center">
        <div className="relative grid h-28 w-28 place-items-center">
          <div className="absolute inset-0 rounded-full border-2 border-white/15 border-t-cyan-300 animate-spin" />
          <div className="absolute inset-3 rounded-full bg-violet-500/20 blur-md" />
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="relative h-14 w-14 animate-pulse text-cyan-300">
            <path d="M3 9v6m4-9v12m10-12v12m4-9v6M7 12h10" />
          </svg>
        </div>
        <p className="mt-5 text-xl font-extrabold tracking-wide">FitAI</p>
        <p className="mt-2 text-sm text-slate-300">Getting your training space ready…</p>
      </div>
    </main>
  );

  if (!user) return (
    <Routes>
      <Route path="/register" element={<AuthPage key="r" mode="register" onLogin={setUser} />} />
      <Route path="/login" element={<AuthPage key="l" mode="login" onLogin={setUser} />} />
      <Route path="/" element={<Landing />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );

  const navLinks = (mobile = false) => links.map(([to, label], i) => {
    const Icon = icons[i];
    return <NavLink key={to} to={to} end onClick={() => mobile && setMenuOpen(false)} className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-xl px-3 text-base ${mobile ? "w-full" : ""} ${isActive ? "bg-gradient-to-r from-violet-600 to-blue-600 font-bold" : "text-slate-300 hover:bg-white/10"}`}>
      <Icon size={18} aria-hidden />{label}
    </NavLink>;
  });

  return (
    <div className="min-h-screen md:flex">
      <nav aria-label="Main navigation" className="night hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:overflow-y-auto md:p-4">
        <p className="px-2 py-2 text-3xl font-extrabold">FitAI</p>
        <div className="mt-4 flex flex-1 flex-col gap-1">
          {navLinks()}
        </div>
        <button onClick={logout} className="mt-4 flex min-h-11 items-center gap-3 rounded-xl px-3 text-slate-300 hover:bg-white/10">
          <LogOut size={18} aria-hidden />Log out
        </button>
      </nav>
      <main className="mx-auto w-full min-w-0 max-w-5xl flex-1 p-3 sm:p-4 md:p-8">
        <header className="sticky top-0 z-40 -mx-3 -mt-3 mb-4 flex items-center justify-between gap-3 bg-[#0b0e2a] px-3 py-3 text-white sm:-mx-4 sm:-mt-4 sm:px-4 md:hidden">
          <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-controls="app-mobile-nav"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-200 hover:bg-white/10"
          >
            {menuOpen ? <X size={24} aria-hidden /> : <Menu size={24} aria-hidden />}
          </button>
            <span className="font-extrabold">FitAI</span>
          </div>
          <nav id="app-mobile-nav" aria-label="Mobile navigation" className={`${menuOpen ? "flex" : "hidden"} night absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] flex-col gap-1 overflow-y-auto rounded-b-2xl border-t border-white/10 p-3 shadow-xl`}>
            {navLinks(true)}
            <button onClick={logout} className="mt-2 flex min-h-11 items-center gap-3 rounded-xl px-3 text-slate-300 hover:bg-white/10">
              <LogOut size={18} aria-hidden />Log out
            </button>
          </nav>
        </header>
        {error && <p role="alert" className="mb-4 text-sm text-red-700">{error}</p>}
        <Routes>
          <Route path="/" element={<Dashboard name={user.name} />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/availability" element={<Availability />} />
          {(["workout", "cardio", "diet"] as const).map((v) => <Route key={v} path={v === "workout" ? "/workouts" : `/${v}`} element={<PlanPage key={v} view={v} />} />)}
          <Route path="/tracking" element={<Tracking />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}