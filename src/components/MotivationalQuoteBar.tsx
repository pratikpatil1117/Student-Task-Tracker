import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Quote, RefreshCw } from 'lucide-react';
import { motivationalQuotes } from '../lib/quotes';

function dailyQuoteIndex(): number {
  const now = new Date();
  const dayNumber = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);
  return ((dayNumber % motivationalQuotes.length) + motivationalQuotes.length) % motivationalQuotes.length;
}

export default function MotivationalQuoteBar() {
  const [quoteIndex, setQuoteIndex] = useState(dailyQuoteIndex);

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setQuoteIndex((index) => (index + 1) % motivationalQuotes.length);
    }, 5 * 60_000);
    return () => window.clearInterval(timerId);
  }, []);

  function nextQuote() {
    setQuoteIndex((index) => (index + 1) % motivationalQuotes.length);
  }

  const quote = motivationalQuotes[quoteIndex];

  return (
    <section className="quote-bar" aria-label="Daily encouragement">
      <span className="quote-mark"><Quote size={17} /></span>
      <div className="quote-copy" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            className="quote-content"
            key={quoteIndex}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <p>“{quote.text}”</p>
            <span>— {quote.author}</span>
          </motion.div>
        </AnimatePresence>
      </div>
      <button className="quote-refresh" onClick={nextQuote} aria-label="Show another quote" title="Another little reminder">
        <RefreshCw size={16} />
      </button>
    </section>
  );
}
