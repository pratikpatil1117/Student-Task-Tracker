import { useEffect, useState } from 'react';
import { Clock3 } from 'lucide-react';

function getTimeOfDay(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Morning';
  if (hour >= 12 && hour < 17) return 'Afternoon';
  if (hour >= 17 && hour < 21) return 'Evening';
  return 'Night';
}

export default function RealTimeWatch() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timerId = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timerId);
  }, []);

  const dayProgress = ((now.getHours() * 60 + now.getMinutes()) / 1440) * 100;
  const timeOfDay = getTimeOfDay(now.getHours());

  return (
    <div className={`real-time-watch period-${timeOfDay.toLowerCase()}`} aria-label={`Local time ${now.toLocaleTimeString()}, ${timeOfDay}`}>
      <svg className="watch-arc" viewBox="0 0 44 44" aria-hidden="true">
        <circle className="watch-arc-track" cx="22" cy="22" r="18" />
        <circle
          className="watch-arc-progress"
          cx="22"
          cy="22"
          r="18"
          strokeDasharray={`${(dayProgress / 100) * 113.1} 113.1`}
        />
      </svg>
      <span className="watch-face" aria-hidden="true"><Clock3 size={16} /></span>
      <span className="watch-copy">
        <time className="watch-time" dateTime={now.toISOString()}>
          {now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}
        </time>
        <span className="watch-meta">
          {now.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
          <i />
          {timeOfDay}
        </span>
      </span>
    </div>
  );
}
