import { useEffect, type ReactNode } from "react";
import type Lenis from "lenis";

import { isSmoothScrollLocked } from "@/lib/scroll";

declare global {
  interface Window {
    __lenis?: Lenis;
  }
}

interface SmoothScrollProps {
  children: ReactNode;
}

export function SmoothScrollProvider({ children }: SmoothScrollProps) {
  useEffect(() => {
    // Respect user's motion preferences
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    // Let touch devices use native hardware-accelerated momentum scrolling (skip Lenis only)
    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;

    let isDisposed = false;
    let cleanupScroll: (() => void) | undefined;

    const initSmoothScroll = async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);

      if (isDisposed) return;

      gsap.registerPlugin(ScrollTrigger);
      // Prevent mobile URL-bar collapse/expand resize events from stuttering mid-scroll
      ScrollTrigger.config({ ignoreMobileResize: true });
      gsap.ticker.lagSmoothing(500, 33);

      let lenis: Lenis | undefined;
      let tickerUpdate: ((time: number) => void) | undefined;

      if (!isCoarsePointer) {
        const [{ default: LenisCtor }] = await Promise.all([
          import("lenis"),
          import("lenis/dist/lenis.css"),
        ]);

        if (isDisposed) return;

        // Set scroll restoration to manual so the browser doesn't do an uncoordinated jump before Lenis is ready
        if ("scrollRestoration" in history) {
          history.scrollRestoration = "manual";
        }

        lenis = new LenisCtor({
          duration: 0.95,
          easing: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
          orientation: "vertical",
          gestureOrientation: "vertical",
          smoothWheel: true,
          wheelMultiplier: 0.95,
          touchMultiplier: 1.4,
        });

        window.__lenis = lenis;
        if (isSmoothScrollLocked()) {
          lenis.stop();
        }
        window.dispatchEvent(new Event("lenis:ready"));

        // Sync Lenis scroll events with GSAP ScrollTrigger
        lenis.on("scroll", ScrollTrigger.update);

        // Drive Lenis directly from GSAP ticker for frame-perfect sync
        tickerUpdate = (time: number) => {
          lenis?.raf(time * 1000);
        };

        gsap.ticker.add(tickerUpdate);

        // If there is an anchor hash in the URL (e.g. #projects), scroll smoothly after mount
        if (window.location.hash) {
          const target = document.querySelector(window.location.hash);
          if (target) {
            window.setTimeout(() => {
              lenis?.scrollTo(target as HTMLElement, { offset: -80 });
            }, 120);
          }
        }
      }

      // Centralized throttled refresh for content updates, font swaps, and layout shifts (both desktop & mobile)
      let timeoutId: number;
      let lastRefreshAt = 0;
      const debouncedRefresh = () => {
        window.clearTimeout(timeoutId);
        const elapsed = Date.now() - lastRefreshAt;
        const waitMs = elapsed < 450 ? Math.max(220, 450 - elapsed) : 220;
        timeoutId = window.setTimeout(() => {
          lastRefreshAt = Date.now();
          ScrollTrigger.refresh();
        }, waitMs);
      };

      // Re-measure after initial frame so all triggers know accurate positions
      const refreshId = requestAnimationFrame(() => {
        lastRefreshAt = Date.now();
        ScrollTrigger.refresh();
      });

      let lastObservedHeight = 0;
      const observedContainer = document.getElementById("main") ?? document.body;
      const resizeObserver =
        typeof ResizeObserver !== "undefined"
          ? new ResizeObserver((entries) => {
              const nextHeight = entries[0]?.contentRect.height ?? 0;
              if (lastObservedHeight > 0 && Math.abs(nextHeight - lastObservedHeight) > 24) {
                debouncedRefresh();
              }
              lastObservedHeight = nextHeight;
            })
          : null;
      if (resizeObserver && observedContainer) {
        lastObservedHeight = observedContainer.getBoundingClientRect().height;
        resizeObserver.observe(observedContainer);
      }

      document.fonts?.ready.then(debouncedRefresh).catch(() => {
        /* ignore font promise failures */
      });

      // Single centralized listeners instead of dozens across components
      window.addEventListener("load", debouncedRefresh, { once: true });
      window.addEventListener("app:content-updated", debouncedRefresh);

      cleanupScroll = () => {
        cancelAnimationFrame(refreshId);
        window.clearTimeout(timeoutId);
        resizeObserver?.disconnect();
        window.removeEventListener("load", debouncedRefresh);
        window.removeEventListener("app:content-updated", debouncedRefresh);
        if (tickerUpdate) gsap.ticker.remove(tickerUpdate);
        if (lenis) {
          lenis.destroy();
          delete window.__lenis;
        }
      };
    };

    void initSmoothScroll();

    return () => {
      isDisposed = true;
      cleanupScroll?.();
    };
  }, []);

  return <>{children}</>;
}
