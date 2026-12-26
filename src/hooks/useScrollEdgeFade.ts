import { useCallback, useEffect, useState } from "react";

/** Tracks horizontal overflow so edge fades appear only on sides with hidden content. */
export function useScrollEdgeFade<T extends HTMLElement>() {
  const [el, setEl] = useState<T | null>(null);
  const ref = useCallback((node: T | null) => {
    setEl(node);
  }, []);

  useEffect(() => {
    if (!el) return;

    const update = () => {
      const maxScroll = el.scrollWidth - el.clientWidth;
      const canFadeLeft = maxScroll > 2 && el.scrollLeft > 2;
      const canFadeRight = maxScroll > 2 && el.scrollLeft < maxScroll - 2;
      const nextLeft = canFadeLeft ? "true" : "false";
      const nextRight = canFadeRight ? "true" : "false";
      if (el.dataset["fadeLeft"] !== nextLeft) el.dataset["fadeLeft"] = nextLeft;
      if (el.dataset["fadeRight"] !== nextRight) el.dataset["fadeRight"] = nextRight;
    };

    update();
    el.addEventListener("scroll", update, { passive: true });

    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(update);
      ro.observe(el);
      if (el.firstElementChild instanceof HTMLElement) {
        ro.observe(el.firstElementChild);
      }
    }

    return () => {
      el.removeEventListener("scroll", update);
      ro?.disconnect();
    };
  }, [el]);

  return ref;
}
