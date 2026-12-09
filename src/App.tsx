import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useSpring } from 'framer-motion';
import { CalendarDays, Check, ChevronRight, Flame, LogOut, Sparkles, Target } from 'lucide-react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import CalendarPanel from './components/CalendarPanel';
import BrandLogo from './components/BrandLogo';
import DayDrawer from './components/DayDrawer';
import FocusStopwatch, { FocusStopwatchLauncher } from './components/FocusStopwatch';
import MotivationalQuoteBar from './components/MotivationalQuoteBar';
import RealTimeWatch from './components/RealTimeWatch';
import TaskPanel from './components/TaskPanel';
import { localDateKey, periodKey } from './lib/dates';
import type { Cadence, DailyLog, Profile, Task } from './lib/database.types';
import { supabase, supabaseConfigured } from './lib/supabase';
import type { Session } from '@supabase/supabase-js';

function LoadingScreen({ message = 'Getting your day ready…' }: { message?: string }) {
  return (
    <div className="loading-screen">
      <span className="brand-mark"><Sparkles size={19} /></span>
      <span>{message}</span>
    </div>
  );
}

function LoginPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function signIn() {
    setBusy(true);
    setError('');
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (authError) {
      setError(authError.message);
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <motion.div
        className="login-card glass-card"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: 'easeOut' }}
      >
        <BrandLogo className="brand-mark login-brand" />
        <span className="eyebrow">YOUR SPACE TO GROW</span>
        <h1>Make today<br /><em>count.</em></h1>
        <p>Build small, steady habits. Celebrate every bit of progress along the way.</p>
        <button className="google-button" onClick={() => void signIn()} disabled={busy}>
          <GoogleMark />
          {busy ? 'Connecting…' : 'Continue with Google'}
        </button>
        {error && <p className="inline-error" role="alert">{error}</p>}
        <span className="login-footnote">Your goals, your pace. One day at a time.</span>
      </motion.div>
      <span className="login-decoration decoration-one" />
      <span className="login-decoration decoration-two" />
    </main>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" transform="translate(0 5)" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.41 38.12 46.98 31.84 46.98 24.55Z" transform="translate(0 0)" />
      <path fill="#FBBC05" d="M10.53 28.41a14.4 14.4 0 0 1 0-8.82l-7.98-6.2a23.9 23.9 0 0 0 0 21.22l7.98-6.2Z" transform="translate(0 0)" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.13 1.43-4.86 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.2C6.51 42.62 14.62 48 24 48Z" transform="translate(0 -5)" />
    </svg>
  );
}

function CreditCount({ value }: { value: number }) {
  const spring = useSpring(value, { stiffness: 90, damping: 22, mass: 0.7 });
  const [displayValue, setDisplayValue] = useState(value);
  useEffect(() => spring.set(value), [spring, value]);
  useMotionValueEvent(spring, 'change', (latest) => setDisplayValue(Math.round(latest)));
  return <>{displayValue.toLocaleString()}</>;
}

function Dashboard({ session }: { session: Session }) {
  const user = session.user;
  const today = localDateKey();
  const [todayKey, setTodayKey] = useState(today);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [cadence, setCadence] = useState<Cadence>('daily');
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<'tasks' | 'calendar'>('tasks');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [signingOut, setSigningOut] = useState(false);
  const [milestonePulse, setMilestonePulse] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  const previousGoal = useRef<boolean | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = window.setInterval(() => {
      const currentDay = localDateKey();
      setTodayKey((existing) => existing === currentDay ? existing : currentDay);
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const loadData = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError('');
    const { error: progressError } = await supabase.rpc('refresh_daily_progress', { p_log_date: todayKey });
    if (progressError) {
      setError(progressError.message);
      setLoading(false);
      return;
    }

    const startDate = localDateKey(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1));
    const endDate = localDateKey(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0));
    const [profileResult, tasksResult, logsResult] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).single(),
      supabase.from('tasks').select('*').eq('user_id', user.id).eq('cadence', cadence).eq('period_key', periodKey(cadence)).order('created_at', { ascending: true }),
      supabase.from('daily_logs').select('*').eq('user_id', user.id).gte('log_date', startDate).lte('log_date', endDate),
    ]);

    const loadError = profileResult.error || tasksResult.error || logsResult.error;
    if (loadError) {
      setError(loadError.message);
    } else {
      setProfile(profileResult.data);
      setTasks(tasksResult.data ?? []);
      setLogs(logsResult.data ?? []);
    }
    setLoading(false);
  }, [calendarMonth, cadence, todayKey, user.id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const todayLog = useMemo(() => logs.find((log) => log.log_date === todayKey), [logs, todayKey]);
  useEffect(() => {
    if (!todayLog) return;
    const currentGoal = todayLog.goal_met;
    if (previousGoal.current === false && currentGoal) {
      setMilestonePulse(true);
      const timer = window.setTimeout(() => setMilestonePulse(false), 600);
      previousGoal.current = currentGoal;
      return () => window.clearTimeout(timer);
    }
    previousGoal.current = currentGoal;
  }, [todayLog]);

  async function createTask(title: string, selectedCadence: Cadence) {
    const { error: insertError } = await supabase.rpc('create_task', {
      p_title: title,
      p_cadence: selectedCadence,
      p_period_key: periodKey(selectedCadence),
      p_log_date: todayKey,
    });
    if (insertError) throw insertError;
    await loadData(false);
  }

  async function editTask(task: Task, title: string) {
    const { error: updateError } = await supabase.from('tasks').update({ title }).eq('id', task.id).eq('user_id', user.id);
    if (updateError) throw updateError;
    await loadData(false);
  }

  async function deleteTask(task: Task) {
    const { error: deleteError } = await supabase.rpc('delete_task', {
      p_task_id: task.id,
      p_log_date: todayKey,
    });
    if (deleteError) throw deleteError;
    await loadData(false);
  }

  async function toggleTask(task: Task, completed: boolean) {
    const { error: toggleError } = await supabase.rpc('set_task_completion', {
      p_task_id: task.id,
      p_is_completed: completed,
      p_log_date: todayKey,
    });
    if (toggleError) throw toggleError;
    await loadData(false);
  }

  async function signOut() {
    setSigningOut(true);
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      setError(signOutError.message);
      setSigningOut(false);
      return;
    }
    navigate('/login', { replace: true });
  }

  const userName = user.user_metadata?.full_name?.split(' ')[0] || user.email?.split('@')[0] || 'there';
  const initials = (user.user_metadata?.full_name || user.email || 'S').slice(0, 1).toUpperCase();
  const dailyCount = cadence === 'daily' ? tasks.length : todayLog?.total_daily ?? 0;
  const dailyComplete = cadence === 'daily' ? tasks.filter((task) => task.is_completed).length : todayLog?.completed_daily ?? 0;

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Daylight home">
          <BrandLogo className="brand-mark" />
          <span>daylight<span className="brand-period">.</span></span>
        </a>
        <RealTimeWatch />
        <div className="header-note"><span className="header-sun" /> A little progress, every day.</div>
        <div className="header-actions">
          <div className={`streak-pill ${milestonePulse ? 'milestone-pulse' : ''}`} title="Current daily streak">
            <Flame size={17} fill="currentColor" />
            <strong>{profile?.current_streak ?? 0}</strong>
            <span>day streak</span>
          </div>
          <div className="credit-pill" title="Total credits earned">
            <Sparkles size={16} />
            <strong><CreditCount value={profile?.total_credits ?? 0} /></strong>
            <span>credits</span>
          </div>
          <button className="profile-button" onClick={() => void signOut()} disabled={signingOut} aria-label={`Sign out ${userName}`} title={`Signed in as ${user.email ?? userName} — sign out`}>
            {user.user_metadata?.avatar_url ? <img src={user.user_metadata.avatar_url} alt="" /> : <span>{initials}</span>}
            <LogOut size={14} className="logout-glyph" />
          </button>
        </div>
      </header>

      <main className="dashboard-main">
        <section className="welcome-row">
          <div>
            <span className="eyebrow">{new Date(`${todayKey}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).toUpperCase()}</span>
            <h1>Good to see you, {userName}<span className="wave"> ✨</span></h1>
            <p>Let’s make room for a little progress today.</p>
          </div>
          <div className="welcome-target">
            <span className="target-icon"><Target size={17} /></span>
            <span>Today’s target</span>
            <strong>75%</strong>
          </div>
        </section>

        <FocusStopwatchLauncher onOpen={() => setFocusOpen(true)} />

        {error && (
          <div className="error-banner" role="alert">
            <span>{error}</span>
            <button onClick={() => void loadData()}><ChevronRight size={16} /> Retry</button>
          </div>
        )}

        {loading ? <LoadingScreen /> : (
          <div className={`dashboard-grid ${mobileView === 'calendar' ? 'show-calendar-mobile' : ''}`}>
            <div className="tasks-column">
              <TaskPanel
                cadence={cadence}
                tasks={tasks}
                completedDaily={dailyComplete}
                totalDaily={dailyCount}
                onCadenceChange={setCadence}
                onCreate={createTask}
                onEdit={editTask}
                onDelete={deleteTask}
                onToggle={toggleTask}
              />
            </div>
            <div className="calendar-column">
              <CalendarPanel
                month={calendarMonth}
                logs={logs}
                onMonthChange={setCalendarMonth}
                onSelectDate={setSelectedDate}
              />
              <motion.section
                className="glass-card encouragement-card"
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.24, delay: 0.1 }}
              >
                <span className="encouragement-icon"><Check size={17} /></span>
                <div><strong>Small steps are still steps.</strong><p>Your longest streak is {profile?.longest_streak ?? 0} {profile?.longest_streak === 1 ? 'day' : 'days'}. Keep showing up.</p></div>
              </motion.section>
            </div>
          </div>
        )}
        {!loading && <MotivationalQuoteBar />}
      </main>

      <nav className="mobile-nav" aria-label="Main navigation">
        <button className={mobileView === 'tasks' ? 'selected' : ''} onClick={() => setMobileView('tasks')}>
          <Check size={19} /><span>Tasks</span>
        </button>
        <button className={mobileView === 'calendar' ? 'selected' : ''} onClick={() => setMobileView('calendar')}>
          <CalendarDays size={19} /><span>Calendar</span>
        </button>
      </nav>

      <DayDrawer date={selectedDate} userId={user.id} onClose={() => setSelectedDate(null)} />
      <AnimatePresence>
        {focusOpen && <FocusStopwatch onClose={() => setFocusOpen(false)} />}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
    });
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) console.error('Unable to restore the Supabase session:', error.message);
      setSession(data.session);
      setAuthReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  if (!supabaseConfigured) {
    return (
      <main className="config-page">
        <div className="glass-card config-card">
          <BrandLogo className="brand-mark" />
          <h1>Connect your Supabase project</h1>
          <p>Copy <code>.env.example</code> to <code>.env</code>, then add your project URL and anon key to get started.</p>
        </div>
      </main>
    );
  }

  if (!authReady) return <LoadingScreen message="Checking your sign-in…" />;

  return (
    <Routes>
      <Route path="/login" element={session ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/*" element={session ? <Dashboard session={session} /> : <Navigate to="/login" replace />} />
    </Routes>
  );
}
