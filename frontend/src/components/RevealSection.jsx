import { useEffect, useRef, useState } from 'react';

/**
 * Reveals children smoothly as they enter the viewport using IntersectionObserver.
 */
export function RevealSection({ children, className = '', delayMs = 0 }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    if (visible) return undefined;
    const node = ref.current;
    if (!node) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.02, rootMargin: '80px 0px 80px 0px' }
    );

    observer.observe(node);
    const fallbackTimer = window.setTimeout(() => setVisible(true), 450);

    return () => {
      window.clearTimeout(fallbackTimer);
      observer.disconnect();
    };
  }, [visible]);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`reveal-section ${visible ? 'is-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}
