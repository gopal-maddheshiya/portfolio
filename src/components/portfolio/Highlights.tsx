import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Code2,
  Cpu,
  Database,
  Globe,
  GraduationCap,
  Layers,
  Star,
  Terminal,
  Trophy,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { usePortfolio } from "@/context/PortfolioContext";
import type { HighlightItem } from "@/data/profile";
import { useLeetCodeStats } from "@/hooks/useLeetCodeStats";
import { canHoverFinePointer } from "@/lib/motion";
import { handleAnchorClick } from "@/lib/scroll";
import { cn } from "@/lib/utils";

const ICONS_MAP: Record<string, LucideIcon> = {
  grad: GraduationCap,
  code: Code2,
  trophy: Trophy,
  db: Database,
  award: Award,
  sparkles: Briefcase,
  cpu: Cpu,
  zap: Zap,
  terminal: Terminal,
  codechef: Code2,
  globe: Globe,
  layers: Layers,
  book: BookOpen,
  briefcase: Briefcase,
  star: Star,
  check: CheckCircle2,
};

const BASE_DRIFT_SPEED = -0.58;
const DRAG_THRESHOLD_PX = 5;
const MAX_FLING_SPEED = 14;
const IDLE_SPOTLIGHT_POS = "-300px";

/** Keeps continuous marquee offset seamlessly wrapped within (-halfWidth, 0]. */
function normalizeLoopOffset(pos: number, halfWidth: number): number {
  if (halfWidth <= 0) return pos;
  let next = pos;
  while (next <= -halfWidth) next += halfWidth;
  while (next > 0) next -= halfWidth;
  return next;
}

interface HighlightCardProps {
  item: HighlightItem;
  resolvedDetail: string;
  isOpportunity: boolean;
  isClone: boolean;
  isDragging: boolean;
  consumeDragClick: () => boolean;
}

/** Tactile single-surface highlight capsule with cursor spotlight and keyboard-safe micro-motion. */
function HighlightCard({
  item,
  resolvedDetail,
  isOpportunity,
  isClone,
  isDragging,
  consumeDragClick,
}: HighlightCardProps) {
  const Icon = (item.icon && ICONS_MAP[item.icon]) || Code2;

  const handleCardPointerMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (isDragging || !canHoverFinePointer()) return;
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--spot-x", `${(e.clientX - rect.left).toFixed(1)}px`);
    e.currentTarget.style.setProperty("--spot-y", `${(e.clientY - rect.top).toFixed(1)}px`);
  };

  const resetCardSpotlight = (e: React.PointerEvent<HTMLAnchorElement>) => {
    e.currentTarget.style.setProperty("--spot-x", IDLE_SPOTLIGHT_POS);
    e.currentTarget.style.setProperty("--spot-y", IDLE_SPOTLIGHT_POS);
  };

  return (
    <a
      href={item.section ? `#${item.section}` : undefined}
      aria-hidden={isClone ? "true" : undefined}
      tabIndex={isClone ? -1 : undefined}
      draggable={false}
      onPointerMove={handleCardPointerMove}
      onPointerLeave={resetCardSpotlight}
      onClick={(event) => {
        if (consumeDragClick()) {
          event.preventDefault();
          return;
        }
        handleAnchorClick(event);
      }}
      style={{
        backgroundImage: isOpportunity
          ? "radial-gradient(200px circle at var(--spot-x, -300px) var(--spot-y, -300px), oklch(0.68 0.17 155 / 0.11), transparent 72%)"
          : "radial-gradient(200px circle at var(--spot-x, -300px) var(--spot-y, -300px), oklch(0.72 0.15 52 / 0.10), transparent 72%)",
      }}
      className={cn(
        "group relative inline-flex items-center gap-2.5 sm:gap-3 overflow-hidden rounded-xl border border-border/75 bg-card/85 dark:bg-card/70 px-3.5 py-2 sm:px-4 sm:py-2.5 shadow-2xs transition-[transform,border-color,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-card hover:shadow-soft active:scale-[0.97]",
        "focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-[-2px]",
        "before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:to-transparent before:opacity-0 group-hover:before:opacity-100 group-focus-visible:before:opacity-100 before:transition-opacity",
        isOpportunity
          ? "hover:border-emerald-500/45 focus-visible:border-emerald-500/45 before:via-emerald-500/55"
          : "hover:border-primary/45 focus-visible:border-primary/45 before:via-primary/50",
      )}
    >
      <span
        className={cn(
          "flex size-8 sm:size-9 shrink-0 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-105 group-focus-visible:scale-105",
          isOpportunity
            ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
            : "bg-primary/10 text-primary",
        )}
      >
        <Icon className="size-4 sm:size-[18px] shrink-0" aria-hidden="true" />
      </span>

      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              "font-display text-xs sm:text-sm font-semibold text-foreground tracking-tight transition-colors",
              isOpportunity
                ? "group-hover:text-emerald-600 dark:group-hover:text-emerald-400 group-focus-visible:text-emerald-600 dark:group-focus-visible:text-emerald-400"
                : "group-hover:text-primary group-focus-visible:text-primary",
            )}
          >
            {item.label}
          </span>
          {isOpportunity ? (
            <span className="relative flex size-2 shrink-0" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 text-[11px] font-mono text-muted-foreground leading-tight">
          {resolvedDetail}
        </p>
      </div>

      <ArrowUpRight
        className={cn(
          "size-3.5 shrink-0 text-muted-foreground opacity-60 sm:opacity-35 transition-[opacity,transform,color] duration-200 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-focus-visible:translate-x-0.5 group-focus-visible:-translate-y-0.5",
          isOpportunity
            ? "group-hover:text-emerald-600 dark:group-hover:text-emerald-400 group-focus-visible:text-emerald-600 dark:group-focus-visible:text-emerald-400"
            : "group-hover:text-primary group-focus-visible:text-primary",
        )}
        aria-hidden="true"
      />
    </a>
  );
}

/** Slim interactive credential ribbon above About with hover-brake, grab-fling inertia, and live metrics. */
export function Highlights() {
  const { data } = usePortfolio();
  const highlights = data.highlights || [];
  const { total: leetCodeTotal } = useLeetCodeStats(data.personalInfo?.leetcodeUsername);

  const [hasMounted, setHasMounted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocusedWithin, setIsFocusedWithin] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const posRef = useRef(0);
  const currentSpeedRef = useRef(BASE_DRIFT_SPEED);
  const scrollBoostRef = useRef(0);
  const flingVelocityRef = useRef(0);
  const lastScrollYRef = useRef(0);
  const isInViewRef = useRef(true);

  const pointerDownRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartPosRef = useRef(0);
  const lastPointerXRef = useRef(0);
  const lastPointerTimeRef = useRef(0);
  const dragVelocityRef = useRef(0);
  const hasDraggedRef = useRef(false);

  useEffect(() => {
    setHasMounted(true);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(mq.matches);
    syncMotion();
    mq.addEventListener("change", syncMotion);
    return () => mq.removeEventListener("change", syncMotion);
  }, []);

  const marqueeItems =
    hasMounted && !reducedMotion
      ? [...highlights, ...highlights, ...highlights, ...highlights]
      : highlights;

  useEffect(() => {
    if (reducedMotion && trackRef.current) {
      posRef.current = 0;
      flingVelocityRef.current = 0;
      scrollBoostRef.current = 0;
      trackRef.current.style.transform = "";
    }
  }, [reducedMotion]);

  // Pause RAF when ticker leaves viewport to save GPU & battery frames
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) isInViewRef.current = entry.isIntersecting;
      },
      { rootMargin: "120px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Subtle unidirectional forward glide boost on vertical page scroll
  useEffect(() => {
    if (reducedMotion) return;
    let scrollTimer: ReturnType<typeof setTimeout>;
    lastScrollYRef.current = window.__lenis ? window.__lenis.scroll : window.scrollY;

    const onScroll = () => {
      const currentScrollY = window.__lenis ? window.__lenis.scroll : window.scrollY;
      const delta = currentScrollY - lastScrollYRef.current;
      lastScrollYRef.current = currentScrollY;

      if (Math.abs(delta) > 0.5) {
        scrollBoostRef.current = -Math.min(Math.abs(delta) * 0.12, 2.2);
      }

      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        scrollBoostRef.current = 0;
      }, 140);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      clearTimeout(scrollTimer);
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion) return;
    let animId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = Math.min(Math.max((now - lastTime) / 16.6667, 0.1), 2.5);
      lastTime = now;

      const track = trackRef.current;
      if (track && !isDragging && isInViewRef.current && !document.hidden) {
        const isInteracting = isHovered || isFocusedWithin;
        const targetSpeed = isInteracting ? 0 : BASE_DRIFT_SPEED;
        const smoothFactor = 1 - Math.exp(-0.14 * dt);
        currentSpeedRef.current += (targetSpeed - currentSpeedRef.current) * smoothFactor;
        if (isInteracting && Math.abs(currentSpeedRef.current) < 0.01) {
          currentSpeedRef.current = 0;
        }

        const damp = Math.pow(0.94, dt);
        scrollBoostRef.current *= damp;
        if (Math.abs(scrollBoostRef.current) < 0.01) scrollBoostRef.current = 0;

        flingVelocityRef.current *= damp;
        if (Math.abs(flingVelocityRef.current) < 0.02) flingVelocityRef.current = 0;

        const step =
          (currentSpeedRef.current + scrollBoostRef.current + flingVelocityRef.current) * dt;
        if (Math.abs(step) > 0.001) {
          posRef.current = normalizeLoopOffset(posRef.current + step, track.scrollWidth / 2);
          track.style.transform = `translate3d(${posRef.current.toFixed(2)}px, 0, 0)`;
        }
      }

      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, [isHovered, isFocusedWithin, isDragging, reducedMotion]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.button > 0) return;
    const now = performance.now();
    pointerDownRef.current = true;
    hasDraggedRef.current = false;
    flingVelocityRef.current = 0;
    dragVelocityRef.current = 0;
    dragStartXRef.current = e.clientX;
    dragStartPosRef.current = posRef.current;
    lastPointerXRef.current = e.clientX;
    lastPointerTimeRef.current = now;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerDownRef.current || reducedMotion) return;
    const deltaX = e.clientX - dragStartXRef.current;
    if (!hasDraggedRef.current && Math.abs(deltaX) > DRAG_THRESHOLD_PX) {
      hasDraggedRef.current = true;
      setIsDragging(true);
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.setPointerCapture(e.pointerId);
      }
    }
    if (!hasDraggedRef.current) return;

    const now = performance.now();
    const dtMs = Math.max(1, now - lastPointerTimeRef.current);
    const instantVelocity = ((e.clientX - lastPointerXRef.current) / dtMs) * 16.6667;
    dragVelocityRef.current = dragVelocityRef.current * 0.45 + instantVelocity * 0.55;
    lastPointerXRef.current = e.clientX;
    lastPointerTimeRef.current = now;

    const track = trackRef.current;
    if (!track) return;
    posRef.current = normalizeLoopOffset(dragStartPosRef.current + deltaX, track.scrollWidth / 2);
    track.style.transform = `translate3d(${posRef.current.toFixed(2)}px, 0, 0)`;
  };

  const finishPointerDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerDownRef.current) return;
    pointerDownRef.current = false;
    setIsDragging(false);

    if (hasDraggedRef.current && performance.now() - lastPointerTimeRef.current < 90) {
      flingVelocityRef.current = Math.max(
        -MAX_FLING_SPEED,
        Math.min(MAX_FLING_SPEED, dragVelocityRef.current),
      );
    }

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const consumeDragClick = () => {
    if (!hasDraggedRef.current) return false;
    hasDraggedRef.current = false;
    return true;
  };

  // Horizontal trackpad/Shift+wheel scrub without obstructing vertical page scroll
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (reducedMotion || isDragging) return;
    const absX = Math.abs(e.deltaX);
    const absY = Math.abs(e.deltaY);
    if (absX <= absY || absX < 0.5) return;

    const track = trackRef.current;
    if (!track) return;
    posRef.current = normalizeLoopOffset(posRef.current - e.deltaX * 0.85, track.scrollWidth / 2);
    track.style.transform = `translate3d(${posRef.current.toFixed(2)}px, 0, 0)`;
  };

  if (highlights.length === 0) return null;

  return (
    <section
      aria-label="Profile highlights"
      className="relative py-3 sm:py-3.5 overflow-hidden border-y border-border/65 bg-surface/35 select-none"
    >
      <div
        ref={containerRef}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsFocusedWithin(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            setIsFocusedWithin(false);
          }
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointerDrag}
        onPointerCancel={finishPointerDrag}
        onWheel={handleWheel}
        className={cn(
          "w-full overflow-hidden flex items-center touch-pan-y overscroll-x-contain",
          !reducedMotion &&
            "[mask-image:linear-gradient(to_right,transparent,black_44px,black_calc(100%-44px),transparent)] sm:[mask-image:linear-gradient(to_right,transparent,black_96px,black_calc(100%-96px),transparent)]",
          reducedMotion
            ? "container-page justify-center"
            : isDragging
              ? "cursor-grabbing"
              : "cursor-grab",
        )}
      >
        <div
          ref={trackRef}
          className={cn(
            "flex items-center gap-2.5 sm:gap-3.5 py-0.5",
            reducedMotion ? "flex-wrap justify-center" : "whitespace-nowrap will-change-transform",
          )}
        >
          {marqueeItems.map((item, index) => {
            const isOpportunity =
              item.section === "contact" ||
              item.icon === "sparkles" ||
              item.label.includes("Opportunit");
            const isClone = index >= highlights.length;

            const isDefaultDsaPlaceholder =
              item.section === "dsa" &&
              (item.detail || "").trim().toLowerCase() === "active leetcode practice";
            const resolvedDetail =
              hasMounted && isDefaultDsaPlaceholder && leetCodeTotal > 0
                ? `${leetCodeTotal}+ Solved · ${data.dsaInfo?.language || "Java"}`
                : item.detail;

            return (
              <HighlightCard
                key={`${item.label}-${index}`}
                item={item}
                resolvedDetail={resolvedDetail}
                isOpportunity={isOpportunity}
                isClone={isClone}
                isDragging={isDragging}
                consumeDragClick={consumeDragClick}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
