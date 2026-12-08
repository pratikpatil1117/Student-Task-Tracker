import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import type { DailyLog } from '../lib/database.types';
import { daysInMonth, localDateKey, monthStartOffset } from '../lib/dates';

interface CalendarPanelProps {
  month: Date;
  logs: DailyLog[];
  onMonthChange: (month: Date) => void;
  onSelectDate: (date: string) => void;
}

const weekdayNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export default function CalendarPanel({ month, logs, onMonthChange, onSelectDate }: CalendarPanelProps) {
  const count = daysInMonth(month);
  const offset = monthStartOffset(month);
  const logByDate = new Map(logs.map((log) => [log.log_date, log]));
  const cells = [...Array(offset).fill(null), ...Array.from({ length: count }, (_, index) => index + 1)];
  while (cells.length % 7 !== 0) cells.push(null);

  function moveMonth(amount: number) {
    onMonthChange(new Date(month.getFullYear(), month.getMonth() + amount, 1));
  }

  return (
    <motion.section
      className="glass-card calendar-card"
      initial={{ y: 10, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.24, ease: 'easeOut', delay: 0.05 }}
      aria-label="Progress calendar"
    >
      <div className="section-heading calendar-heading">
        <div>
          <span className="eyebrow">YOUR MOMENTUM</span>
          <h2>Progress calendar</h2>
        </div>
        <span className="calendar-mark"><CalendarDays size={18} /></span>
      </div>
      <div className="month-controls">
        <button className="subtle-icon month-arrow" onClick={() => moveMonth(-1)} aria-label="Previous month">
          <ChevronLeft size={19} />
        </button>
        <h3>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h3>
        <button
          className="subtle-icon month-arrow"
          onClick={() => moveMonth(1)}
          aria-label="Next month"
          disabled={month.getFullYear() === new Date().getFullYear() && month.getMonth() >= new Date().getMonth()}
        >
          <ChevronRight size={19} />
        </button>
      </div>
      <div className="calendar-grid" role="grid" aria-label={month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}>
        {weekdayNames.map((day, index) => (
          <span className="weekday" key={`${day}-${index}`} role="columnheader">{day}</span>
        ))}
        {cells.map((day, index) => {
          if (!day) return <span className="calendar-empty" key={`empty-${index}`} />;
          const date = new Date(month.getFullYear(), month.getMonth(), day);
          const dateKey = localDateKey(date);
          const log = logByDate.get(dateKey);
          const status = log?.goal_met ? 'goal-met' : log && log.total_daily > 0 ? 'partial' : '';
          return (
            <button
              className={`calendar-day ${status} ${dateKey === localDateKey() ? 'today' : ''}`}
              key={dateKey}
              onClick={() => onSelectDate(dateKey)}
              aria-label={`${date.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}${log ? `, ${Math.round(Number(log.completion_pct))}% complete` : ', no activity'}`}
              title={log ? `${Math.round(Number(log.completion_pct))}% complete` : 'No activity'}
            >
              {day}
              {log && log.total_daily > 0 && <span className="day-dot" />}
            </button>
          );
        })}
      </div>
      <div className="calendar-legend">
        <span><i className="legend-dot goal" /> Goal met</span>
        <span><i className="legend-dot partial" /> Partial</span>
        <span><i className="legend-dot none" /> No activity</span>
      </div>
      <p className="calendar-hint">Choose any day to see your progress.</p>
    </motion.section>
  );
}
