import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Code2,
  ExternalLink,
  FileText,
  Github,
  Layers,
  Lightbulb,
  Target,
  TrendingUp,
  UserCheck,
  X,
} from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { MagneticWrap } from "@/components/common/MagneticWrap";
import { canHoverFinePointer, prefersReducedMotion } from "@/lib/motion";
import { usePortfolio } from "@/context/PortfolioContext";
import { useScrollEdgeFade } from "@/hooks/useScrollEdgeFade";
import { DEFAULT_SECTION_HEADERS, type Project } from "@/data/profile";
import { pauseSmoothScroll, resumeSmoothScroll, scrollToId } from "@/lib/scroll";
import { cn } from "@/lib/utils";
import { Section, SectionHeading } from "./Section";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const CATEGORIES = ["All", "Full-Stack", "Backend & APIs", "Frontend"] as const;
type ProjectCategory = (typeof CATEGORIES)[number];

const INITIAL_PROJECT_COUNT = 3;
const MAX_CARD_TECH_PILLS = 5;

function matchesProjectCategory(project: Project, category: ProjectCategory): boolean {
  if (category === "All") return true;
  const cat = (project.category || "").toLowerCase();
  if (category === "Full-Stack") return cat.includes("full-stack");
  if (category === "Backend & APIs") return cat.includes("backend");
  if (category === "Frontend") return cat.includes("frontend");
  return true;
}

/* ─────────────── Project Visual Frame (Clean Single Image, Zero Badge Overlap) ─────────────── */
function ProjectVisual({
  title,
  image,
  liveUrl,
}: {
  title: string;
  image?: string | undefined;
  liveUrl?: string | undefined;
}) {
  const tiltRef = useRef<HTMLDivElement>(null);
  const quickRotXRef = useRef<gsap.QuickToFunc | null>(null);
  const quickRotYRef = useRef<gsap.QuickToFunc | null>(null);

  useEffect(() => {
    const node = tiltRef.current;
    if (!node || !canHoverFinePointer()) return;

    const ctx = gsap.context(() => {
      gsap.set(node, { transformPerspective: 800 });
      quickRotXRef.current = gsap.quickTo(node, "rotationX", {
        duration: 0.3,
        ease: "power2.out",
      });
      quickRotYRef.current = gsap.quickTo(node, "rotationY", {
        duration: 0.3,
        ease: "power2.out",
      });
    }, tiltRef);

    return () => {
      quickRotXRef.current = null;
      quickRotYRef.current = null;
      ctx.revert();
    };
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (
      !tiltRef.current ||
      !quickRotXRef.current ||
      !quickRotYRef.current ||
      !canHoverFinePointer()
    ) {
      return;
    }
    const rect = tiltRef.current.getBoundingClientRect();
    const rotateX = ((e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)) * -3.5;
    const rotateY = ((e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)) * 3.5;

    quickRotXRef.current(rotateX);
    quickRotYRef.current(rotateY);
  }, []);

  const handlePointerLeave = useCallback(() => {
    if (!tiltRef.current || !canHoverFinePointer()) return;
    quickRotXRef.current?.(0);
    quickRotYRef.current?.(0);
  }, []);

  const frame = (
    <div
      ref={tiltRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="group/image relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-border/80 bg-zinc-950/90 dark:bg-surface/85 transition-[border-color,box-shadow] duration-300 hover:border-primary/40 hover:shadow-soft"
      style={{ transformStyle: "preserve-3d" }}
    >
      {image ? (
        <img
          src={image}
          alt={`${title} preview`}
          loading="lazy"
          decoding="async"
          width={900}
          height={560}
          className="h-full w-full object-contain object-center p-1 sm:p-1.5 transition-transform duration-500 ease-out sm:group-hover/image:scale-[1.02]"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-surface">
          <Code2 className="size-8 text-muted-foreground/40" aria-hidden="true" />
        </div>
      )}
    </div>
  );

  if (liveUrl) {
    return (
      <a
        href={liveUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open live demo for ${title}`}
        className="block rounded-xl focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
      >
        {frame}
      </a>
    );
  }

  return frame;
}

/* ─────────────── Compact Tech Tag List (Borderless Tonal Chips) ─────────────── */
function TechList({ items, onExpandClick }: { items: string[]; onExpandClick?: () => void }) {
  const visible = items.slice(0, MAX_CARD_TECH_PILLS);
  const overflowCount = Math.max(0, items.length - MAX_CARD_TECH_PILLS);

  return (
    <div className="mt-3 flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
      {visible.map((tech) => (
        <span
          key={tech}
          className="inline-flex items-center rounded-md bg-secondary/70 dark:bg-secondary/50 px-2 py-0.5 text-foreground/80"
        >
          {tech}
        </span>
      ))}
      {overflowCount > 0 && onExpandClick ? (
        <button
          type="button"
          onClick={onExpandClick}
          className="inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 font-medium text-primary hover:bg-primary/15 transition-colors cursor-pointer"
        >
          +{overflowCount} more
        </button>
      ) : null}
    </div>
  );
}

function splitParagraphs(text: string): string[] {
  return text
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);
}

/* ─────────────── Spacious Project Case Study Reader Dialog ─────────────── */
function ProjectCaseDialog({
  projects,
  project,
  onSelectProject,
  onClose,
}: {
  projects: Project[];
  project: Project | null;
  onSelectProject: (next: Project) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startY: number;
    startOffset: number;
    lastY: number;
    lastTime: number;
    velocity: number;
    currentOffset: number;
  }>({
    active: false,
    pointerId: -1,
    startY: 0,
    startOffset: 0,
    lastY: 0,
    lastTime: 0,
    velocity: 0,
    currentOffset: 0,
  });
  const settledOffsetRef = useRef(0);
  const snapTimerRef = useRef<number | null>(null);
  const isOpen = Boolean(project);

  const activeIndex = useMemo(() => {
    if (!project) return -1;
    return projects.findIndex(
      (p) => p.title === project.title && p.githubUrl === project.githubUrl,
    );
  }, [projects, project]);

  const prevProject =
    activeIndex >= 0 && projects.length > 1
      ? projects[(activeIndex - 1 + projects.length) % projects.length] || null
      : null;
  const nextProject =
    activeIndex >= 0 && projects.length > 1
      ? projects[(activeIndex + 1) % projects.length] || null
      : null;

  const sections = useMemo(() => {
    if (!project) return [];
    const list: Array<{ id: string; num: string; label: string }> = [];
    let count = 1;
    const add = (id: string, label: string) => {
      list.push({ id, num: String(count).padStart(2, "0"), label });
      count += 1;
    };
    if (project.problem?.trim()) add("case-problem", "Problem");
    if (project.architecture?.trim()) add("case-architecture", "Architecture");
    if (project.challenges?.trim()) add("case-challenge", "Challenge");
    if (project.features?.some((f) => f.trim())) add("case-features", "Features");
    if (project.impact?.some((i) => i.trim())) add("case-impact", "Impact");
    if (project.technologies?.length) add("case-stack", "Stack");
    return list;
  }, [project]);

  const sectionNum = useCallback(
    (id: string) => sections.find((s) => s.id === id)?.num || "",
    [sections],
  );

  // Stop Lenis smooth scroll while top-layer dialog is open so wheel scrolls the reader natively
  useEffect(() => {
    if (!isOpen) return undefined;
    pauseSmoothScroll();
    return () => resumeSmoothScroll();
  }, [isOpen]);

  // Open/close modal and reset reader position + progress bar on project switch
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (project && !dialog.open) {
      dialog.showModal();
    } else if (!project && dialog.open) {
      dialog.close();
    }

    if (project) {
      if (snapTimerRef.current !== null) {
        window.clearTimeout(snapTimerRef.current);
        snapTimerRef.current = null;
      }
      settledOffsetRef.current = 0;
      dragStateRef.current.active = false;
      dragStateRef.current.currentOffset = 0;
      dialog.style.transition = "";
      dialog.style.transform = "";
      if (bodyRef.current) bodyRef.current.scrollTop = 0;
      if (progressBarRef.current) progressBarRef.current.style.transform = "scaleX(0)";
    }
  }, [project]);

  // Keyboard Prev/Next navigation while reader is open
  useEffect(() => {
    if (!isOpen || projects.length <= 1) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.key === "ArrowLeft" && prevProject) {
        e.preventDefault();
        onSelectProject(prevProject);
      } else if (e.key === "ArrowRight" && nextProject) {
        e.preventDefault();
        onSelectProject(nextProject);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, projects.length, prevProject, nextProject, onSelectProject]);

  // Progressive light-dismiss pointer fallback for browsers without native closedby="any"
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    const handleDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const handleUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", handleDown);
    dialog.addEventListener("pointerup", handleUp);
    return () => {
      dialog.removeEventListener("pointerdown", handleDown);
      dialog.removeEventListener("pointerup", handleUp);
    };
  }, []);

  const handleBodyScroll = useCallback(() => {
    const body = bodyRef.current;
    const bar = progressBarRef.current;
    if (!body || !bar) return;
    const scrollable = Math.max(1, body.scrollHeight - body.clientHeight);
    const ratio =
      body.scrollHeight <= body.clientHeight + 4 ? 1 : Math.min(1, body.scrollTop / scrollable);
    bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  }, []);

  const jumpToSection = useCallback((sectionId: string) => {
    const body = bodyRef.current;
    if (!body) return;
    const target = body.querySelector<HTMLElement>(`#${sectionId}`);
    if (!target) return;
    const top = Math.max(0, target.offsetTop - 16);
    body.scrollTo({ top, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, []);

  const resetSheetPosition = useCallback((clearInline = true) => {
    if (snapTimerRef.current !== null) {
      window.clearTimeout(snapTimerRef.current);
      snapTimerRef.current = null;
    }
    settledOffsetRef.current = 0;
    dragStateRef.current.active = false;
    dragStateRef.current.currentOffset = 0;
    const dialog = dialogRef.current;
    if (dialog && clearInline) {
      dialog.style.transition = "";
      dialog.style.transform = "";
    }
  }, []);

  const handleClose = useCallback(() => {
    resetSheetPosition(true);
    const dialog = dialogRef.current;
    if (dialog) dialog.returnValue = "";
    onClose();
  }, [onClose, resetSheetPosition]);

  useEffect(() => {
    return () => {
      if (snapTimerRef.current !== null) {
        window.clearTimeout(snapTimerRef.current);
      }
    };
  }, []);

  // Native 60fps mobile bottom-sheet drag (Full ↔ Half Peek ↔ Swipe Down to Close)
  const handleSheetPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (typeof window === "undefined" || window.innerWidth >= 640) return;
    if (e.button > 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("button, a, form")) return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (snapTimerRef.current !== null) {
      window.clearTimeout(snapTimerRef.current);
      snapTimerRef.current = null;
    }

    const now = performance.now();
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      startOffset: settledOffsetRef.current,
      lastY: e.clientY,
      lastTime: now,
      velocity: 0,
      currentOffset: settledOffsetRef.current,
    };

    dialog.style.transition = "none";
    e.currentTarget.setPointerCapture(e.pointerId);
  }, []);

  const handleSheetPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    const dialog = dialogRef.current;
    if (!state.active || state.pointerId !== e.pointerId || !dialog) return;

    const now = performance.now();
    const dt = Math.max(1, now - state.lastTime);
    state.velocity = (e.clientY - state.lastY) / dt; // px / ms
    state.lastY = e.clientY;
    state.lastTime = now;

    const rawOffset = state.startOffset + (e.clientY - state.startY);
    const offset = rawOffset < 0 ? rawOffset * 0.18 : rawOffset; // soft rubber-band upward
    state.currentOffset = offset;
    dialog.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
  }, []);

  const handleSheetPointerEnd = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const state = dragStateRef.current;
      const dialog = dialogRef.current;
      if (!state.active || state.pointerId !== e.pointerId || !dialog) return;

      state.active = false;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }

      const sheetHeight = dialog.getBoundingClientRect().height || window.innerHeight * 0.92;
      const peekOffset = Math.round(Math.min(sheetHeight * 0.4, window.innerHeight * 0.36));
      const offset = state.currentOffset;
      const delta = offset - state.startOffset;
      const vel = state.velocity;
      const ease = "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)";

      const shouldDismiss =
        offset > sheetHeight * 0.58 ||
        (vel > 0.65 && delta > 55) ||
        (state.startOffset > 0 && delta > 90 && vel > 0.25);

      dialog.style.transition = prefersReducedMotion() ? "none" : ease;

      if (shouldDismiss) {
        dialog.style.transform = "translate3d(0, 100%, 0)";
        snapTimerRef.current = window.setTimeout(
          () => {
            snapTimerRef.current = null;
            dialog.close();
            resetSheetPosition(true);
          },
          prefersReducedMotion() ? 0 : 230,
        );
        return;
      }

      // Snap smoothly between Full (0) and Half Peek (peekOffset)
      let targetOffset = 0;
      if (state.startOffset === 0) {
        targetOffset = offset > 90 || (vel > 0.45 && delta > 35) ? peekOffset : 0;
      } else {
        targetOffset = offset < peekOffset - 70 || (vel < -0.4 && delta < -30) ? 0 : peekOffset;
      }

      settledOffsetRef.current = targetOffset;
      dialog.style.transform = `translate3d(0, ${targetOffset}px, 0)`;

      if (targetOffset === 0) {
        snapTimerRef.current = window.setTimeout(
          () => {
            snapTimerRef.current = null;
            dialog.style.transition = "";
            dialog.style.transform = "";
          },
          prefersReducedMotion() ? 0 : 270,
        );
      }
    },
    [resetSheetPosition],
  );

  const architectureParagraphs = useMemo(
    () => (project?.architecture ? splitParagraphs(project.architecture) : []),
    [project?.architecture],
  );
  const challengeParagraphs = useMemo(
    () => (project?.challenges ? splitParagraphs(project.challenges) : []),
    [project?.challenges],
  );
  const cleanFeatures = useMemo(
    () => (project?.features || []).map((f) => f.trim()).filter(Boolean),
    [project?.features],
  );
  const cleanImpact = useMemo(
    () => (project?.impact || []).map((i) => i.trim()).filter(Boolean),
    [project?.impact],
  );

  return (
    <dialog
      ref={dialogRef}
      data-lenis-prevent=""
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby="project-case-dialog-title"
      onClose={handleClose}
      className="project-case-dialog max-h-[92dvh] sm:max-h-[90dvh] w-full sm:w-[calc(100%-2.5rem)] max-w-4xl overflow-hidden rounded-t-3xl sm:rounded-2xl border border-border bg-card text-foreground shadow-lift p-0"
    >
      {project ? (
        <div className="flex max-h-[92dvh] sm:max-h-[90dvh] flex-col">
          {/* Draggable Mobile Handle + Ultra-Clean Sticky Header */}
          <div
            onPointerDown={handleSheetPointerDown}
            onPointerMove={handleSheetPointerMove}
            onPointerUp={handleSheetPointerEnd}
            onPointerCancel={handleSheetPointerEnd}
            className="relative border-b border-border/75 bg-card shrink-0 max-sm:touch-none max-sm:select-none"
          >
            {/* Interactive 1cm Bottom-Sheet Drag Handle (Full ↔ Peek ↔ Close) */}
            <div
              className="flex justify-center pt-2.5 pb-1 sm:hidden cursor-grab active:cursor-grabbing"
              aria-hidden="true"
            >
              <span className="h-1.5 w-11 rounded-full bg-border-strong/90" />
            </div>

            <div className="flex items-center justify-between gap-3 px-4 pt-1.5 pb-3 sm:px-7 sm:py-4">
              <div className="min-w-0">
                <p className="font-mono text-[11px] text-muted-foreground truncate">
                  <span className="font-semibold text-primary">
                    {project.category || "Full-Stack"}
                  </span>
                  <span aria-hidden="true" className="mx-1.5 opacity-50">
                    &middot;
                  </span>
                  <span className="tabular-nums">{project.year}</span>
                </p>
                <h2
                  id="project-case-dialog-title"
                  className="mt-0.5 font-display text-base sm:text-xl font-bold tracking-tight text-foreground leading-snug truncate"
                >
                  {project.title}
                </h2>
              </div>

              <form method="dialog" className="shrink-0">
                <button
                  type="submit"
                  autoFocus
                  aria-label="Close case study reader"
                  className="flex size-9 items-center justify-center rounded-full border border-border/80 bg-surface/60 text-muted-foreground transition-colors hover:border-border-strong hover:bg-secondary hover:text-foreground cursor-pointer"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </form>
            </div>

            {/* Zero-Rerender 2px GPU Reading Progress Bar */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-transparent"
            >
              <div
                ref={progressBarRef}
                className="h-full w-full origin-left bg-primary"
                style={{ transform: "scaleX(0)" }}
              />
            </div>
          </div>

          {/* Spacious Centered Reading Body (Sleek thin scrollbar, uncropped cover) */}
          <div
            ref={bodyRef}
            onScroll={handleBodyScroll}
            data-lenis-prevent=""
            className="case-reader-scroll relative flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4 sm:px-7 sm:py-6 lg:px-10"
          >
            <div className="mx-auto max-w-[68ch] space-y-6 sm:space-y-7">
              {/* Uncropped Full Cover Preview (Zero Text Cut Off) */}
              {project.image ? (
                <div className="overflow-hidden rounded-xl border border-border/75 bg-zinc-950/95">
                  <img
                    src={project.image}
                    alt={`${project.title} live interface preview`}
                    className="block w-full h-auto max-h-[260px] sm:max-h-[400px] object-contain mx-auto"
                  />
                </div>
              ) : null}

              {/* Clean Lead Summary & Role Line */}
              <div className="space-y-3">
                {project.role || activeIndex >= 0 ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-muted-foreground">
                    {project.role ? (
                      <span className="inline-flex items-center gap-1.5 text-foreground/85">
                        <UserCheck className="size-3.5 text-primary shrink-0" aria-hidden="true" />
                        <span>{project.role}</span>
                      </span>
                    ) : (
                      <span />
                    )}
                    {activeIndex >= 0 ? (
                      <span className="tabular-nums opacity-80">
                        Case {activeIndex + 1} of {projects.length}
                      </span>
                    ) : null}
                  </div>
                ) : null}

                <p className="text-[14.5px] sm:text-[15.5px] leading-[1.72] text-foreground/90">
                  {project.summary}
                </p>
              </div>

              {/* Clean Open Quick-Jump Index Strip (No Bulky Pills, Doesn't Waste Sticky Header Height) */}
              {sections.length > 1 ? (
                <nav
                  aria-label="Case study sections"
                  className="flex items-center gap-4 overflow-x-auto border-y border-border/65 py-2.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {sections.map((section) => (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => jumpToSection(section.id)}
                      className="shrink-0 inline-flex items-center gap-1 font-mono text-[11.5px] text-muted-foreground transition-colors hover:text-primary cursor-pointer"
                    >
                      <span className="text-primary/80 font-semibold">{section.num}</span>
                      <span>{section.label}</span>
                    </button>
                  ))}
                </nav>
              ) : null}

              {/* 01 Problem & Goal */}
              {project.problem?.trim() ? (
                <section id="case-problem" className="scroll-mt-4">
                  <div className="border-l-2 border-primary/80 pl-4 py-0.5">
                    <h3 className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                      <span>{sectionNum("case-problem")}</span>
                      <Lightbulb className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>Problem &amp; Goal</span>
                    </h3>
                    <p className="mt-2 text-[14px] sm:text-[15px] leading-[1.75] text-foreground/88">
                      {project.problem}
                    </p>
                  </div>
                </section>
              ) : null}

              {/* 02 Architecture & How It Works */}
              {architectureParagraphs.length > 0 ? (
                <section
                  id="case-architecture"
                  className="scroll-mt-4 pt-5 border-t border-border/65"
                >
                  <h3 className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground">
                    <span className="text-primary">{sectionNum("case-architecture")}</span>
                    <Layers className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                    <span>Architecture &amp; How It Works</span>
                  </h3>
                  <div className="mt-2.5 space-y-3 text-[14px] sm:text-[15px] leading-[1.75] text-muted-foreground">
                    {architectureParagraphs.map((para, idx) => (
                      <p key={idx} className={idx === 0 ? "text-foreground/85" : undefined}>
                        {para}
                      </p>
                    ))}
                  </div>
                </section>
              ) : null}

              {/* 03 Key Challenge & Solution */}
              {challengeParagraphs.length > 0 ? (
                <section id="case-challenge" className="scroll-mt-4 pt-5 border-t border-border/65">
                  <h3 className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground">
                    <span className="text-primary">{sectionNum("case-challenge")}</span>
                    <Target className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                    <span>Key Challenge &amp; Solution</span>
                  </h3>
                  <div className="mt-2.5 space-y-3 text-[14px] sm:text-[15px] leading-[1.75] text-muted-foreground">
                    {challengeParagraphs.map((para, idx) => (
                      <p key={idx} className={idx === 0 ? "text-foreground/85" : undefined}>
                        {para}
                      </p>
                    ))}
                  </div>
                </section>
              ) : null}

              {/* 04 Verified Features */}
              {cleanFeatures.length > 0 ? (
                <section id="case-features" className="scroll-mt-4 pt-5 border-t border-border/65">
                  <h3 className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground mb-3">
                    <span className="text-primary">{sectionNum("case-features")}</span>
                    <span>Verified Features ({cleanFeatures.length})</span>
                  </h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2.5 text-[13.5px] sm:text-[14px] text-foreground/88">
                    {cleanFeatures.map((feature, idx) => (
                      <li key={`${feature}-${idx}`} className="flex items-start gap-2">
                        <CheckCircle2
                          className="size-4 shrink-0 mt-0.5 text-primary"
                          aria-hidden="true"
                        />
                        <span className="leading-relaxed">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {/* 05 Outcomes & Impact */}
              {cleanImpact.length > 0 ? (
                <section id="case-impact" className="scroll-mt-4 pt-5 border-t border-border/65">
                  <h3 className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground mb-3">
                    <span className="text-primary">{sectionNum("case-impact")}</span>
                    <TrendingUp className="size-3.5 text-primary" aria-hidden="true" />
                    <span>Outcomes &amp; Impact</span>
                  </h3>
                  <ul className="space-y-2 text-[14px] sm:text-[14.5px] text-foreground/88">
                    {cleanImpact.map((outcome, idx) => (
                      <li key={`${outcome}-${idx}`} className="flex items-start gap-2.5">
                        <span
                          className="mt-2 size-1.5 rounded-full bg-primary shrink-0"
                          aria-hidden="true"
                        />
                        <span className="leading-relaxed">{outcome}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {/* 06 Technology Stack */}
              {project.technologies?.length ? (
                <section id="case-stack" className="scroll-mt-4 pt-5 border-t border-border/65">
                  <h3 className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground mb-2.5">
                    <span className="text-primary">{sectionNum("case-stack")}</span>
                    <span>Technology Stack</span>
                  </h3>
                  <div className="flex flex-wrap gap-1.5 sm:gap-2">
                    {project.technologies.map((tech, idx) => (
                      <span
                        key={`${tech}-${idx}`}
                        className="inline-flex items-center rounded-md bg-secondary/75 dark:bg-secondary/55 px-2.5 py-1 font-mono text-xs text-foreground/90"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </section>
              ) : null}

              {project.liveUrl?.includes(".onrender.com") ? (
                <p className="pt-2 font-mono text-[11px] text-muted-foreground">
                  Note: Hosted on Render free tier — first wake-up load can take ~30 seconds.
                </p>
              ) : null}
            </div>
          </div>

          {/* Slim Single-Row Sticky Footer (Same Compact Height on Phone & Laptop) */}
          <div className="border-t border-border/75 bg-card px-4 py-2.5 sm:px-7 sm:py-3 shrink-0">
            <div className="flex items-center justify-between gap-2">
              {prevProject && nextProject ? (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectProject(prevProject)}
                    aria-label={`Previous case study: ${prevProject.title}`}
                    className="inline-flex size-9 sm:w-auto sm:px-3 items-center justify-center gap-1 rounded-full sm:rounded-lg border border-border/80 bg-surface/60 font-mono text-xs text-foreground/85 transition-colors hover:border-primary/45 hover:text-foreground cursor-pointer"
                  >
                    <ChevronLeft className="size-4 sm:size-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Prev</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectProject(nextProject)}
                    aria-label={`Next case study: ${nextProject.title}`}
                    className="inline-flex size-9 sm:w-auto sm:px-3 items-center justify-center gap-1 rounded-full sm:rounded-lg border border-border/80 bg-surface/60 font-mono text-xs text-foreground/85 transition-colors hover:border-primary/45 hover:text-foreground cursor-pointer"
                  >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight className="size-4 sm:size-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : null}

              <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
                {project.liveUrl ? (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary-premium flex-1 sm:flex-initial min-h-9 inline-flex items-center justify-center gap-1.5 rounded-full px-4 sm:px-5 py-2 text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <span>Live Demo</span>
                    <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                  </a>
                ) : null}

                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary-premium inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full px-4 sm:px-5 py-2 text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Github className="size-4 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Source Code</span>
                  <span className="sm:hidden">Code</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}

/* ─────────────── Main Projects Section ─────────────── */
export function Projects() {
  const { data } = usePortfolio();
  const [activeCategory, setActiveCategory] = useState<ProjectCategory>("All");
  const [showAll, setShowAll] = useState(false);
  const [activeDialogProject, setActiveDialogProject] = useState<Project | null>(null);

  useEffect(() => {
    const handleOpenCaseStudy = (e: Event) => {
      const customEvent = e as CustomEvent<{ title?: string }>;
      const targetTitle = customEvent.detail?.title?.trim().toLowerCase();
      if (!targetTitle) return;
      const found = data.projects.find((p) => {
        const lower = p.title.toLowerCase();
        const short = lower.split("—")[0]?.trim() || "";
        return (
          lower === targetTitle ||
          lower.includes(targetTitle) ||
          (short.length >= 4 && targetTitle.includes(short))
        );
      });
      if (found) {
        setActiveDialogProject(found);
      }
    };
    window.addEventListener("open-project-case-study", handleOpenCaseStudy);
    return () => window.removeEventListener("open-project-case-study", handleOpenCaseStudy);
  }, [data.projects]);

  const sectionRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tabsScrollRef = useScrollEdgeFade<HTMLDivElement>();
  const prevViewSignatureRef = useRef<string | null>(null);

  const categoryCounts = useMemo(() => {
    const map: Record<ProjectCategory, number> = {
      All: data.projects.length,
      "Full-Stack": 0,
      "Backend & APIs": 0,
      Frontend: 0,
    };
    CATEGORIES.forEach((cat) => {
      if (cat !== "All") {
        map[cat] = data.projects.filter((p) => matchesProjectCategory(p, cat)).length;
      }
    });
    return map;
  }, [data.projects]);

  const filteredProjects = useMemo(
    () => data.projects.filter((p) => matchesProjectCategory(p, activeCategory)),
    [data.projects, activeCategory],
  );

  const displayedProjects = useMemo(() => {
    if (showAll) return filteredProjects;
    return filteredProjects.slice(0, INITIAL_PROJECT_COUNT);
  }, [filteredProjects, showAll]);

  const handleCategoryChange = useCallback((category: ProjectCategory, index: number) => {
    setActiveCategory(category);
    setShowAll(false);
    tabRefs.current[index]?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "nearest",
    });
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }, []);

  const handleTabKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
      let nextIdx: number | null = null;
      if (e.key === "ArrowRight") nextIdx = (currentIndex + 1) % CATEGORIES.length;
      else if (e.key === "ArrowLeft")
        nextIdx = (currentIndex - 1 + CATEGORIES.length) % CATEGORIES.length;
      else if (e.key === "Home") nextIdx = 0;
      else if (e.key === "End") nextIdx = CATEGORIES.length - 1;

      if (nextIdx !== null) {
        e.preventDefault();
        const nextCat = CATEGORIES[nextIdx];
        if (nextCat) {
          handleCategoryChange(nextCat, nextIdx);
          tabRefs.current[nextIdx]?.focus();
        }
      }
    },
    [handleCategoryChange],
  );

  const toggleShowAll = useCallback(() => {
    if (showAll) {
      setShowAll(false);
      scrollToId("projects");
    } else {
      setShowAll(true);
    }
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }, [showAll]);

  /* ── StrictMode-safe Heading + Tabs ScrollTrigger Entrance ── */
  useEffect(() => {
    if (!sectionRef.current || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".projects-anim-heading",
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.42,
          ease: "power2.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: ".projects-anim-heading",
            start: "top 98%",
            once: true,
          },
        },
      );

      gsap.fromTo(
        ".projects-anim-tabs",
        { opacity: 0, y: 10 },
        {
          opacity: 1,
          y: 0,
          duration: 0.36,
          ease: "power2.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: ".projects-anim-tabs",
            start: "top 99%",
            once: true,
          },
        },
      );
    }, sectionRef);

    return () => {
      ctx.revert();
    };
  }, []);

  /* ── Smooth Card Entrance on Initial Scroll, Crisp Tab Transition on Category/ShowAll Changes ── */
  useEffect(() => {
    if (!sectionRef.current || prefersReducedMotion()) return;

    const currentSignature = `${activeCategory}:${showAll}`;
    const isInteractiveUpdate =
      prevViewSignatureRef.current !== null && prevViewSignatureRef.current !== currentSignature;
    prevViewSignatureRef.current = currentSignature;

    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>(".project-card-anim");
      if (!cards.length) return;

      if (isInteractiveUpdate) {
        gsap.fromTo(
          cards,
          { opacity: 0, y: 14, scale: 0.99 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.34,
            stagger: 0.04,
            ease: "power2.out",
            clearProps: "transform,opacity",
          },
        );
      } else {
        cards.forEach((card, i) => {
          gsap.fromTo(
            card,
            { opacity: 0, y: 12, scale: 0.99 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.42,
              delay: Math.min(i * 0.035, 0.1),
              ease: "power2.out",
              clearProps: "transform,opacity",
              scrollTrigger: {
                trigger: card,
                start: "top 99%",
                once: true,
              },
            },
          );
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [displayedProjects, activeCategory, showAll]);

  const sectionHeader = {
    eyebrow: data.sectionHeaders?.projects?.eyebrow || DEFAULT_SECTION_HEADERS.projects.eyebrow,
    title: data.sectionHeaders?.projects?.title || DEFAULT_SECTION_HEADERS.projects.title,
    description:
      data.sectionHeaders?.projects?.description || DEFAULT_SECTION_HEADERS.projects.description,
  };

  return (
    <Section id="projects" ref={sectionRef} className="py-10 sm:py-14 lg:py-16">
      <div className="projects-anim-heading">
        <SectionHeading
          animate={false}
          eyebrow={sectionHeader.eyebrow}
          title={sectionHeader.title}
          description={sectionHeader.description}
        />
      </div>

      {/* Accessible Scrollable Segmented Category Tabs with Live Counts */}
      <div className="projects-anim-tabs mt-5 sm:mt-7 border-b border-border/80">
        <div
          ref={tabsScrollRef}
          className="skills-edge-mask overflow-x-auto py-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <div
            role="tablist"
            aria-label="Filter projects by category"
            className="projects-tablist inline-flex min-w-max items-center gap-1 pr-6 md:pr-0 pb-2"
          >
            {CATEGORIES.map((category, idx) => {
              const isSelected = activeCategory === category;
              const count = categoryCounts[category];

              return (
                <button
                  key={category}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`projects-tab-${idx}`}
                  aria-selected={isSelected}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => handleCategoryChange(category, idx)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={cn(
                    "projects-tab-item inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer",
                    isSelected
                      ? "text-foreground font-semibold"
                      : "text-muted-foreground hover:text-foreground hover:bg-card/60",
                  )}
                >
                  <span>{category}</span>
                  <span className="text-[10px] text-muted-foreground/75">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Project Cards List or Clean Empty State */}
      {displayedProjects.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border bg-card/60 p-8 text-center">
          <p className="text-sm text-muted-foreground">
            No projects found under{" "}
            <span className="text-foreground font-medium">{activeCategory}</span>.
          </p>
          <button
            type="button"
            onClick={() => handleCategoryChange("All", 0)}
            className="btn-primary-premium mt-3 inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-mono text-xs font-semibold cursor-pointer"
          >
            Show All Projects
          </button>
        </div>
      ) : (
        <div
          role="tabpanel"
          aria-labelledby={`projects-tab-${CATEGORIES.indexOf(activeCategory)}`}
          className="mt-5 sm:mt-6 divide-y divide-border/75"
        >
          {displayedProjects.map((project, index) => {
            const isEven = index % 2 === 1;

            return (
              <article
                key={project.title}
                className="project-card-anim relative py-6 sm:py-7 lg:py-8 first:pt-2 last:pb-2 sm:-mx-3 sm:px-3 rounded-2xl transition-colors duration-200 sm:hover:bg-surface/45 dark:sm:hover:bg-surface/28"
              >
                <div className="grid gap-5 sm:gap-6 lg:grid-cols-12 lg:items-center">
                  {/* Visual / Screenshot column */}
                  <div className={cn("lg:col-span-5", isEven ? "lg:order-2" : "lg:order-1")}>
                    <ProjectVisual
                      title={project.title}
                      image={project.image}
                      liveUrl={project.liveUrl}
                    />
                  </div>

                  {/* Content column */}
                  <div
                    className={cn(
                      "flex flex-col justify-center lg:col-span-7 min-w-0",
                      isEven ? "lg:order-1" : "lg:order-2",
                    )}
                  >
                    {/* Top Meta Row (Distinct Numeric Anchor + Crisp Category) */}
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-bold tabular-nums text-primary/90">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="opacity-35">/</span>
                        <span className="font-semibold text-foreground/90">
                          {project.category || "Full-Stack"}
                        </span>
                        <span className="opacity-40">&bull;</span>
                        <span>{project.year}</span>
                      </div>

                      {project.featured ? (
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-primary">
                          <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
                          <span>Featured</span>
                        </span>
                      ) : null}
                    </div>

                    {/* Title */}
                    <h3 className="mt-1.5 font-display text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                      {project.title}
                    </h3>

                    {/* Summary */}
                    <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-muted-foreground max-w-2xl">
                      {project.summary}
                    </p>

                    {/* Clean Key Features (Zero mid-word truncate on mobile!) */}
                    {project.features?.length ? (
                      <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                        {project.features.slice(0, 2).map((feature) => (
                          <li key={feature} className="flex items-start gap-2">
                            <CheckCircle2
                              className="size-3.5 shrink-0 mt-0.5 text-primary/85"
                              aria-hidden="true"
                            />
                            <span className="line-clamp-2 leading-snug">{feature}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    {/* Tech stack tags */}
                    <TechList
                      items={project.technologies}
                      onExpandClick={() => setActiveDialogProject(project)}
                    />

                    {/* Action links (1 Primary CTA + Clean Open Links) */}
                    <div className="mt-4 pt-3 border-t border-border/55 flex flex-wrap items-center gap-x-5 gap-y-2">
                      {project.liveUrl ? (
                        <MagneticWrap strength={0.22} className="inline-flex">
                          <a
                            href={project.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-primary-premium group min-h-10 sm:min-h-9 inline-flex items-center justify-center gap-1.5 rounded-full px-4 sm:px-5 py-2 text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
                          >
                            <span>Live Demo</span>
                            <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                            <span className="sr-only"> for {project.title}</span>
                          </a>
                        </MagneticWrap>
                      ) : null}

                      <a
                        href={project.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 py-1.5 text-xs sm:text-sm font-medium text-foreground/85 hover:text-primary hover:underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Github className="size-4 shrink-0" aria-hidden="true" />
                        <span>Source Code</span>
                        <span className="sr-only"> for {project.title}</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => setActiveDialogProject(project)}
                        className="inline-flex items-center gap-1.5 py-1.5 font-mono text-xs text-muted-foreground hover:text-foreground hover:underline underline-offset-4 transition-colors cursor-pointer sm:ml-auto whitespace-nowrap"
                      >
                        <FileText className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                        <span>Case Study</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* View More / Show Less Toggle Button (Dead shadow-glow replaced cleanly) */}
      {filteredProjects.length > INITIAL_PROJECT_COUNT && (
        <div className="mt-8 sm:mt-10 flex justify-center">
          <MagneticWrap strength={0.18} className="inline-block">
            <button
              type="button"
              onClick={toggleShowAll}
              aria-expanded={showAll}
              className="btn-secondary-premium group min-h-10 inline-flex items-center gap-2.5 rounded-full px-5 py-2.5 font-mono text-xs sm:text-sm font-medium cursor-pointer"
            >
              <span>{showAll ? "Show Less" : "View More Projects"}</span>
              {!showAll && (
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                  +{filteredProjects.length - INITIAL_PROJECT_COUNT} more
                </span>
              )}
              {showAll ? (
                <ChevronUp
                  className="size-4 text-muted-foreground transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:text-foreground"
                  aria-hidden="true"
                />
              ) : (
                <ChevronDown
                  className="size-4 text-muted-foreground transition-transform duration-200 group-hover:translate-y-0.5 group-hover:text-foreground"
                  aria-hidden="true"
                />
              )}
            </button>
          </MagneticWrap>
        </div>
      )}

      {/* Native Accessible Case Study Reader Dialog */}
      <ProjectCaseDialog
        projects={data.projects}
        project={activeDialogProject}
        onSelectProject={setActiveDialogProject}
        onClose={() => setActiveDialogProject(null)}
      />
    </Section>
  );
}
