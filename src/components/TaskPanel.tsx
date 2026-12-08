import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Circle, Pencil, Plus, Sparkles, Trash2, X } from 'lucide-react';
import type { Cadence, Task } from '../lib/database.types';

const creditsByCadence: Record<Cadence, number> = {
  daily: 10,
  weekly: 30,
  monthly: 75,
};

const cadenceCopy: Record<Cadence, { label: string; detail: string }> = {
  daily: { label: 'Daily', detail: 'Small steps, every day' },
  weekly: { label: 'Weekly', detail: 'Make progress this week' },
  monthly: { label: 'Monthly', detail: 'Big-picture goals' },
};

interface TaskPanelProps {
  cadence: Cadence;
  tasks: Task[];
  completedDaily: number;
  totalDaily: number;
  onCadenceChange: (cadence: Cadence) => void;
  onCreate: (title: string, cadence: Cadence) => Promise<void>;
  onEdit: (task: Task, title: string) => Promise<void>;
  onDelete: (task: Task) => Promise<void>;
  onToggle: (task: Task, completed: boolean) => Promise<void>;
}

export default function TaskPanel({
  cadence,
  tasks,
  completedDaily,
  totalDaily,
  onCadenceChange,
  onCreate,
  onEdit,
  onDelete,
  onToggle,
}: TaskPanelProps) {
  const [dialogTask, setDialogTask] = useState<Task | null | undefined>(undefined);
  const [dialogTitle, setDialogTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyIds, setBusyIds] = useState<string[]>([]);
  const [error, setError] = useState('');
  const completedCount = tasks.filter((task) => task.is_completed).length;
  const dailyPct = totalDaily ? Math.round((completedDaily / totalDaily) * 100) : 0;

  function openCreate() {
    setDialogTask(null);
    setDialogTitle('');
    setError('');
  }

  function openEdit(task: Task) {
    setDialogTask(task);
    setDialogTitle(task.title);
    setError('');
  }

  async function saveTask() {
    const title = dialogTitle.trim();
    if (!title) {
      setError('Add a title for your task.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (dialogTask) await onEdit(dialogTask, title);
      else await onCreate(title, cadence);
      setDialogTask(undefined);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save this task.');
    } finally {
      setSaving(false);
    }
  }

  async function toggle(task: Task) {
    setBusyIds((ids) => [...ids, task.id]);
    try {
      await onToggle(task, !task.is_completed);
    } catch (toggleError) {
      setError(toggleError instanceof Error ? toggleError.message : 'Could not update this task.');
    } finally {
      setBusyIds((ids) => ids.filter((id) => id !== task.id));
    }
  }

  async function remove(task: Task) {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    try {
      await onDelete(task);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Could not delete this task.');
    }
  }

  return (
    <motion.section
      className="glass-card task-card"
      initial={{ y: 10, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.24, ease: 'easeOut' }}
      aria-label="Task tracker"
    >
      <div className="section-heading">
        <div>
          <span className="eyebrow">YOUR FOCUS</span>
          <h2>Tasks that add up.</h2>
        </div>
        <button className="icon-button add-task-button" onClick={openCreate} aria-label="Add task">
          <Plus size={19} />
        </button>
      </div>

      <div className="tabs" role="tablist" aria-label="Task cadence">
        {(['daily', 'weekly', 'monthly'] as const).map((tab) => (
          <button
            className={`tab-button ${cadence === tab ? 'active' : ''}`}
            key={tab}
            role="tab"
            aria-selected={cadence === tab}
            onClick={() => onCadenceChange(tab)}
          >
            {cadenceCopy[tab].label}
            <span>+{creditsByCadence[tab]}</span>
          </button>
        ))}
      </div>

      <div className="task-subheading">
        <div>
          <h3>{cadenceCopy[cadence].detail}</h3>
          <p>{completedCount} of {tasks.length} complete</p>
        </div>
        <button className="text-button" onClick={openCreate}>
          <Plus size={16} /> Add task
        </button>
      </div>

      {cadence === 'daily' && (
        <motion.div
          className="goal-progress"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="progress-copy">
            <span><Sparkles size={15} /> Daily goal</span>
            <strong>{dailyPct}% <small>of 75%</small></strong>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-label="Daily completion progress toward 75 percent"
            aria-valuemin={0}
            aria-valuemax={75}
            aria-valuenow={Math.min(dailyPct, 75)}
          >
            <motion.div
              className={`progress-fill ${dailyPct >= 75 ? 'goal-reached' : ''}`}
              animate={{ width: `${Math.min((dailyPct / 75) * 100, 100)}%` }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
            />
            <span className="goal-marker" />
          </div>
          <p>{totalDaily === 0 ? 'Add a daily task to begin your streak.' : dailyPct >= 75 ? 'You reached today’s 75% goal!' : `${Math.max(0, 75 - dailyPct)}% more to keep your streak going.`}</p>
        </motion.div>
      )}

      {error && <p className="inline-error" role="alert">{error}</p>}

      <div className="task-list">
        <AnimatePresence initial={false}>
          {tasks.map((task, index) => (
            <motion.article
              className={`task-row ${task.is_completed ? 'is-completed' : ''}`}
              key={task.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, height: 0, marginBottom: 0 }}
              transition={{ duration: 0.2, delay: Math.min(index * 0.025, 0.15) }}
            >
              <button
                className="task-check"
                onClick={() => void toggle(task)}
                disabled={busyIds.includes(task.id)}
                aria-label={`${task.is_completed ? 'Mark incomplete' : 'Complete'} ${task.title}`}
              >
                <motion.span
                  className="check-inner"
                  animate={{ scale: task.is_completed ? 1 : 0.88 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                >
                  {task.is_completed ? <Check size={15} strokeWidth={2.6} /> : <Circle size={21} strokeWidth={1.6} />}
                </motion.span>
              </button>
              <div className="task-title-wrap">
                <span className="task-title">{task.title}</span>
                <span className="task-credit">+{task.credits} credits</span>
              </div>
              <div className="task-actions">
                <button className="subtle-icon" onClick={() => openEdit(task)} aria-label={`Edit ${task.title}`}>
                  <Pencil size={15} />
                </button>
                <button className="subtle-icon danger-icon" onClick={() => void remove(task)} aria-label={`Delete ${task.title}`}>
                  <Trash2 size={15} />
                </button>
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
        {tasks.length === 0 && (
          <div className="empty-tasks">
            <span className="empty-icon"><Sparkles size={20} /></span>
            <strong>A little progress starts here</strong>
            <p>Add your first {cadence} task and make it count.</p>
            <button className="secondary-button" onClick={openCreate}><Plus size={16} /> Create a task</button>
          </div>
        )}
      </div>

      <AnimatePresence>
        {dialogTask !== undefined && (
          <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setDialogTask(undefined);
          }}>
            <motion.div
              className="task-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="task-dialog-title"
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
            >
              <div className="dialog-heading">
                <div>
                  <span className="eyebrow">{dialogTask ? 'MAKE IT BETTER' : 'A FRESH START'}</span>
                  <h3 id="task-dialog-title">{dialogTask ? 'Edit task' : `Add a ${cadence} task`}</h3>
                </div>
                <button className="subtle-icon close-dialog" onClick={() => setDialogTask(undefined)} aria-label="Close dialog">
                  <X size={18} />
                </button>
              </div>
              <label className="field-label" htmlFor="task-title">Task name</label>
              <input
                autoFocus
                id="task-title"
                className="text-input"
                value={dialogTitle}
                maxLength={120}
                placeholder="e.g. Review chemistry notes"
                onChange={(event) => setDialogTitle(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') void saveTask();
                  if (event.key === 'Escape') setDialogTask(undefined);
                }}
              />
              <div className="dialog-footer">
                <span className="dialog-reward"><Sparkles size={15} /> +{creditsByCadence[dialogTask?.cadence ?? cadence]} credits</span>
                <button className="primary-button" disabled={saving} onClick={() => void saveTask()}>
                  {saving ? 'Saving…' : dialogTask ? 'Save changes' : 'Add task'}
                </button>
              </div>
              {error && <p className="inline-error" role="alert">{error}</p>}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
