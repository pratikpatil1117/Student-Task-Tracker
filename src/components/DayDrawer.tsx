import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Flame, Sparkles, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { DailyLog, Task } from '../lib/database.types';

interface DayDrawerProps {
  date: string | null;
  userId: string;
  onClose: () => void;
}

function formatDay(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function DayDrawer({ date, userId, onClose }: DayDrawerProps) {
  const [log, setLog] = useState<DailyLog | null>(null);
  const [completedTasks, setCompletedTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!date) return;
    let active = true;
    setLoading(true);
    setError('');
    const dayStart = new Date(`${date}T00:00:00`);
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);
    Promise.all([
      supabase.from('daily_logs').select('*').eq('user_id', userId).eq('log_date', date).maybeSingle(),
      supabase.from('tasks').select('*').eq('user_id', userId).eq('is_completed', true).gte('completed_at', dayStart.toISOString()).lt('completed_at', dayEnd.toISOString()).order('completed_at', { ascending: false }),
    ]).then(([logResult, tasksResult]) => {
      if (!active) return;
      if (logResult.error) throw logResult.error;
      if (tasksResult.error) throw tasksResult.error;
      setLog(logResult.data);
      setCompletedTasks(tasksResult.data ?? []);
    }).catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : 'Could not load this day.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [date, userId]);

  return (
    <AnimatePresence>
      {date && (
        <motion.div className="drawer-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}>
          <motion.aside
            className="day-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="day-drawer-title"
            initial={{ x: 32, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 32, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          >
            <div className="drawer-heading">
              <div>
                <span className="eyebrow">A DAY WELL SPENT</span>
                <h2 id="day-drawer-title">{formatDay(date)}</h2>
              </div>
              <button className="subtle-icon close-dialog" onClick={onClose} aria-label="Close day details"><X size={19} /></button>
            </div>
            {loading ? <div className="drawer-loading">Gathering your progress…</div> : error ? (
              <p className="inline-error" role="alert">{error}</p>
            ) : (
              <>
                <div className={`day-summary ${log?.goal_met ? 'day-summary-goal' : ''}`}>
                  <span className="summary-icon">{log?.goal_met ? <Flame size={20} /> : <Sparkles size={20} />}</span>
                  <strong>{Math.round(Number(log?.completion_pct ?? 0))}%</strong>
                  <span>daily completion</span>
                  <div className="drawer-progress-track">
                    <span style={{ width: `${Math.min(Number(log?.completion_pct ?? 0), 100)}%` }} />
                  </div>
                  <p>{log?.goal_met ? 'Your 75% goal was met. Keep that momentum!' : log?.total_daily ? 'Every bit of progress moves you forward.' : 'No daily tasks were recorded for this day.'}</p>
                </div>
                <div className="day-stats">
                  <div><Sparkles size={16} /><strong>{log?.credits_earned ?? 0}</strong><span>credits earned</span></div>
                  <div><Check size={16} /><strong>{log?.completed_daily ?? 0}<small> / {log?.total_daily ?? 0}</small></strong><span>daily tasks done</span></div>
                </div>
                <div className="completed-section">
                  <h3>Completed tasks <span>{completedTasks.length}</span></h3>
                  {completedTasks.length ? (
                    <ul>
                      {completedTasks.map((task) => (
                        <li key={task.id}><span className="completed-check"><Check size={13} /></span><span>{task.title}</span><small>+{task.credits}</small></li>
                      ))}
                    </ul>
                  ) : <p className="drawer-empty">Nothing checked off yet. There’s always another day.</p>}
                </div>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
