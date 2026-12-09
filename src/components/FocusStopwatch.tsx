import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Check, Clock3, Flag, Maximize2, Pause, Play, RotateCcw, Timer, X } from 'lucide-react';

type TimerMode = 'stopwatch' | 'focus';
interface Lap {
  number: number;
  splitMs: number;
  totalMs: number;
}

const PRESETS = [25, 50] as const;
const RADIUS = 118;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function formatTime(milliseconds: number, includeMilliseconds = true): string {
  const millisecondsPart = Math.floor(milliseconds) % 1000;
  const seconds = Math.floor(milliseconds / 1000) % 60;
  const minutes = Math.floor(milliseconds / 60_000) % 60;
  const hours = Math.floor(milliseconds / 3_600_000);
  const base = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  return includeMilliseconds ? `${base}.${String(millisecondsPart).padStart(3, '0')}` : base;
}

export default function FocusStopwatch({ onClose }: { onClose: () => void }) {
  const [mode, setMode] = useState<TimerMode>('stopwatch');
  const [presetMinutes, setPresetMinutes] = useState<(typeof PRESETS)[number]>(25);
  const [label, setLabel] = useState('');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [running, setRunning] = useState(true);
  const [laps, setLaps] = useState<Lap[]>([]);
  const elapsedRef = useRef(0);
  const startAtRef = useRef(0);
  const animationRef = useRef<number | null>(null);
  const lapsRef = useRef<Lap[]>([]);
  const durationMs = presetMinutes * 60_000;
  const timerMs = mode === 'focus' ? Math.max(0, durationMs - elapsedMs) : elapsedMs;
  const lapTimes = laps.map((lap) => lap.splitMs);
  const fastestLap = laps.length > 1 ? Math.min(...lapTimes) : -1;
  const slowestLap = laps.length > 1 ? Math.max(...lapTimes) : -1;

  useEffect(() => {
    if (!running) return undefined;
    startAtRef.current = performance.now() - elapsedRef.current;
    const tick = (now: number) => {
      const currentElapsed = Math.min(now - startAtRef.current, mode === 'focus' ? durationMs : Number.POSITIVE_INFINITY);
      elapsedRef.current = currentElapsed;
      setElapsedMs(currentElapsed);
      if (mode === 'focus' && currentElapsed >= durationMs) {
        setRunning(false);
        return;
      }
      animationRef.current = requestAnimationFrame(tick);
    };
    animationRef.current = requestAnimationFrame(tick);
    return () => {
      if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    };
  }, [durationMs, mode, running]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      const isEditing = target instanceof HTMLElement &&
        (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.repeat) return;
      if (isEditing || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.code === 'Space') {
        event.preventDefault();
        setRunning((value) => mode === 'focus' && elapsedRef.current >= durationMs ? false : !value);
      } else if (event.key.toLowerCase() === 'l') {
        event.preventDefault();
        addLap();
      } else if (event.key.toLowerCase() === 'r') {
        event.preventDefault();
        reset();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [durationMs, mode, onClose]);

  function reset() {
    setRunning(false);
    elapsedRef.current = 0;
    setElapsedMs(0);
    lapsRef.current = [];
    setLaps([]);
  }

  function addLap() {
    if (elapsedRef.current <= 0) return;
    const totalMs = elapsedRef.current;
    const currentLaps = lapsRef.current;
    const previousTotal = currentLaps[currentLaps.length - 1]?.totalMs ?? 0;
    const nextLaps = [...currentLaps, {
      number: currentLaps.length + 1,
      splitMs: totalMs - previousTotal,
      totalMs,
    }];
    lapsRef.current = nextLaps;
    setLaps(nextLaps);
  }

  function changeMode(nextMode: TimerMode) {
    if (nextMode === mode) return;
    setRunning(false);
    elapsedRef.current = 0;
    setElapsedMs(0);
    lapsRef.current = [];
    setLaps([]);
    setMode(nextMode);
    if (nextMode === 'focus') setRunning(true);
  }

  function choosePreset(minutes: (typeof PRESETS)[number]) {
    if (minutes === presetMinutes) return;
    setRunning(false);
    elapsedRef.current = 0;
    setElapsedMs(0);
    lapsRef.current = [];
    setLaps([]);
    setPresetMinutes(minutes);
    setRunning(true);
  }

  const ringProgress = mode === 'focus'
    ? elapsedMs / durationMs
    : (elapsedMs % 60_000) / 60_000;
  const ringOffset = CIRCUMFERENCE * (1 - ringProgress);

  return (
    <motion.div
      className="focus-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="focus-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
    >
      <div className="focus-shell">
        <header className="focus-topbar">
          <button className="focus-back-button" onClick={onClose} aria-label="Exit full screen">
            <ArrowLeft size={18} /><span>Back to your space</span>
          </button>
          <span className="focus-fullscreen-label"><Maximize2 size={14} /> Focus mode</span>
          <button className="focus-close-button" onClick={onClose} aria-label="Exit focus timer"><X size={19} /></button>
        </header>

        <main className="focus-content">
          <section className="focus-timer-panel">
            <div className="focus-title-block">
              <span className="focus-kicker">MAKE SPACE FOR YOURSELF</span>
              <h1 id="focus-title">{mode === 'focus' ? 'Focus timer' : 'Focus stopwatch'}</h1>
              <label className="focus-label-field">
                <span className="sr-only">Session label</span>
                <input
                  value={label}
                  maxLength={60}
                  placeholder="Name this session (optional)"
                  onChange={(event) => setLabel(event.target.value)}
                />
              </label>
            </div>

            <div className={`timer-ring ${running ? 'is-running' : ''} ${mode === 'focus' && timerMs === 0 ? 'is-finished' : ''}`}>
              <svg viewBox="0 0 280 280" aria-hidden="true">
                <circle className="timer-ring-track" cx="140" cy="140" r={RADIUS} />
                <circle
                  className="timer-ring-progress"
                  cx="140"
                  cy="140"
                  r={RADIUS}
                  strokeDasharray={CIRCUMFERENCE}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <div className="timer-readout">
                <span className="timer-readout-mode">{mode === 'focus' ? `${presetMinutes} MIN FOCUS` : 'ELAPSED TIME'}</span>
                <strong className="timer-digits" aria-live="off">{formatTime(timerMs)}</strong>
                <span className="timer-status">
                  {mode === 'focus' && timerMs === 0 ? <><Check size={14} /> Session complete</> : running ? 'You’re in the zone' : 'Paused'}
                </span>
              </div>
            </div>

            <div className="focus-mode-controls">
              <div className="focus-mode-toggle" role="group" aria-label="Timer mode">
                <button className={mode === 'stopwatch' ? 'selected' : ''} onClick={() => changeMode('stopwatch')}>
                  <Clock3 size={15} /> Stopwatch
                </button>
                <button className={mode === 'focus' ? 'selected' : ''} onClick={() => changeMode('focus')}>
                  <Timer size={15} /> Focus timer
                </button>
              </div>
              {mode === 'focus' && (
                <div className="focus-presets" role="group" aria-label="Focus session length">
                  {PRESETS.map((minutes) => (
                    <button
                      className={presetMinutes === minutes ? 'selected' : ''}
                      key={minutes}
                      onClick={() => choosePreset(minutes)}
                    >
                      {minutes} min
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="focus-actions">
              <button className="focus-reset-button" onClick={reset}><RotateCcw size={17} /><span>Reset</span><kbd>R</kbd></button>
              {mode === 'stopwatch' && <button className="focus-lap-button" onClick={addLap} disabled={elapsedMs === 0}><Flag size={17} /><span>Lap</span><kbd>L</kbd></button>}
              <button className="focus-start-button" onClick={() => setRunning((value) => !value)} disabled={mode === 'focus' && timerMs === 0}>
                {running ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
                <span>{running ? 'Pause' : 'Start'}</span><kbd>Space</kbd>
              </button>
            </div>

            {mode === 'focus' && <p className="focus-encouragement">One thing at a time. You’re doing just fine.</p>}
          </section>

          <aside className="lap-panel">
            <div className="lap-panel-heading">
              <div><span className="focus-kicker">YOUR SESSION</span><h2>{label.trim() || 'Lap splits'}</h2></div>
              <span className="lap-count">{laps.length} {laps.length === 1 ? 'lap' : 'laps'}</span>
            </div>
            {laps.length > 0 ? (
              <ol className="lap-list">
                {[...laps].reverse().map((lap) => (
                  <li
                    className={`lap-item ${laps.length > 1 && lap.splitMs === fastestLap ? 'fastest' : ''} ${laps.length > 1 && lap.splitMs === slowestLap ? 'slowest' : ''}`}
                    key={lap.number}
                  >
                    <span className="lap-number">{String(lap.number).padStart(2, '0')}</span>
                    <span className="lap-times">
                      <strong>{formatTime(lap.splitMs)}</strong><small>Split</small>
                    </span>
                    <span className="lap-total">
                      <strong>{formatTime(lap.totalMs)}</strong><small>Total</small>
                    </span>
                    {laps.length > 1 && lap.splitMs === fastestLap && <span className="lap-tag">FAST</span>}
                    {laps.length > 1 && lap.splitMs === slowestLap && <span className="lap-tag slow-tag">SLOW</span>}
                  </li>
                ))}
              </ol>
            ) : (
              <div className="lap-empty">
                <span><Flag size={19} /></span>
                <strong>Your splits will show up here</strong>
                <p>Press <kbd>L</kbd> or tap Lap while your stopwatch is running.</p>
              </div>
            )}
            <div className="focus-shortcuts">
              <span><kbd>Space</kbd> Start / pause</span><span><kbd>L</kbd> Lap</span>
              <span><kbd>R</kbd> Reset</span><span><kbd>Esc</kbd> Exit</span>
            </div>
          </aside>
        </main>
      </div>
    </motion.div>
  );
}

export function FocusStopwatchLauncher({ onOpen }: { onOpen: () => void }) {
  return (
    <motion.button
      className="focus-launch-card"
      onClick={onOpen}
      initial={{ y: 8, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      whileTap={{ scale: 0.99 }}
    >
      <span className="focus-launch-icon"><Clock3 size={20} /></span>
      <span className="focus-launch-copy"><strong>Focus stopwatch</strong><small>Make a little room to concentrate</small></span>
      <span className="focus-launch-action"><Play size={15} fill="currentColor" /> Start a session</span>
    </motion.button>
  );
}
