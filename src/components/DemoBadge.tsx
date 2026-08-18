/**
 * A quiet marker that the app is running on demo data.
 *
 * Without it, "the storefront works" and "the storefront is showing the real
 * shop" look identical, which is exactly the confusion worth avoiding. Appears
 * only when no API answered; dismissible, and it stays dismissed for the tab.
 */
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Database, X } from 'lucide-react';
import { isDemoMode } from '../lib/api';
import { STORAGE_PREFIX } from '@config';

const DISMISS_KEY = `${STORAGE_PREFIX}.demoBadgeDismissed`;

export default function DemoBadge() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem(DISMISS_KEY)) return;
    // Demo mode is only known after the first request has failed, so poll
    // briefly rather than racing the initial load.
    const start = Date.now();
    const timer = setInterval(() => {
      if (isDemoMode()) {
        setShow(true);
        clearInterval(timer);
      } else if (Date.now() - start > 8000) {
        clearInterval(timer);
      }
    }, 400);
    return () => clearInterval(timer);
  }, []);

  const dismiss = () => {
    sessionStorage.setItem(DISMISS_KEY, '1');
    setShow(false);
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-4 left-4 z-[150] flex items-center gap-2.5 rounded-pill border border-line bg-surface/95 px-3.5 py-2 shadow-lift backdrop-blur"
        >
          <Database size={13} className="shrink-0 text-accent" />
          <span className="text-[0.74rem] leading-none text-muted">
            Demo data — no API connected
          </span>
          <button
            onClick={dismiss}
            aria-label="Dismiss"
            className="-mr-1 rounded-full p-1 text-faint transition-colors hover:text-ink"
          >
            <X size={12} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
