'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

/* A click has to register the moment it happens. This paints a progress bar
   straight away, marks the link that was clicked, and clears itself when the
   new route commits. Without it the old screen sits there until the server
   answers, which reads as a dead click. */

const MIN_VISIBLE_MS = 320;
const SAFETY_MS = 8000;

export default function NavPending() {
  const pathname = usePathname();
  const [active, setActive] = useState(false);
  const shownAt = useRef(0);
  const hideTimer = useRef<number | null>(null);
  const safetyTimer = useRef<number | null>(null);

  const stop = () => {
    const shown = Date.now() - shownAt.current;
    const wait = Math.max(0, MIN_VISIBLE_MS - shown);
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      setActive(false);
      document.documentElement.removeAttribute('data-nav-pending');
      document.querySelectorAll('a[data-nav-pending]').forEach((a) => a.removeAttribute('data-nav-pending'));
    }, wait);
  };

  // the new route committed
  useEffect(() => {
    stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    const internal = (node: EventTarget | null) => {
      if (!(node instanceof Element)) return null;
      const a = node.closest('a');
      if (!a || !(a instanceof HTMLAnchorElement)) return null;
      if (a.target && a.target !== '_self') return null;
      if (a.hasAttribute('download')) return null;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return null;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return null;
      return a;
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = internal(e.target);
      if (!a) return;
      shownAt.current = Date.now();
      setActive(true);
      document.documentElement.setAttribute('data-nav-pending', 'true');
      document.querySelectorAll('a[data-nav-pending]').forEach((n) => n.removeAttribute('data-nav-pending'));
      a.setAttribute('data-nav-pending', 'true');
      if (safetyTimer.current) window.clearTimeout(safetyTimer.current);
      safetyTimer.current = window.setTimeout(stop, SAFETY_MS);
    };

    const onPop = () => stop();

    document.addEventListener('click', onClick, true);
    window.addEventListener('popstate', onPop);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('popstate', onPop);
      if (safetyTimer.current) window.clearTimeout(safetyTimer.current);
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="nav-progress" data-active={active ? 'true' : 'false'} role="status" aria-live="polite">
      <span className="nav-progress__bar" />
      <span className="sr-only">{active ? 'Loading the next page' : ''}</span>
    </div>
  );
}
