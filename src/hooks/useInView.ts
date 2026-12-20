"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Returns a ref to attach to a section, and whether it has ever entered
 * the viewport (with a margin so fetching starts slightly before it's
 * actually visible, avoiding a visible pop-in). Once true, stays true —
 * this is for "start loading" gating, not visibility tracking.
 */
export function useInView<T extends HTMLElement>(rootMargin = "300px") {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (inView || !ref.current) return;
    const el = ref.current;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [inView, rootMargin]);

  return { ref, inView };
}
