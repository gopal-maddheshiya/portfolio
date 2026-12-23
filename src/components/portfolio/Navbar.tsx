import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  Briefcase,
  Code2,
  Cpu,
  Download,
  Github,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Linkedin,
  Mail,
  Menu,
  User,
  X,
} from "lucide-react";

import { ThemeToggleButton } from "@/components/common/ThemeToggleButton";
import { usePortfolio } from "@/context/PortfolioContext";
import { NAV_LINKS } from "@/data/profile";
import { useActiveSection } from "@/hooks/useActiveSection";
import { cn } from "@/lib/utils";
import { handleAnchorClick, pauseSmoothScroll, resumeSmoothScroll } from "@/lib/scroll";

const SECTION_IDS = NAV_LINKS.map((link) => link.id);

const NAV_ICONS: Record<string, typeof User> = {
  about: User,
  skills: Cpu,
  projects: Briefcase,
  dsa: Code2,
  profiles: Globe,
  certifications: Award,
  gallery: ImageIcon,
  faq: HelpCircle,
  contact: Mail,
};

export function Navbar() {
  const { data } = usePortfolio();
  const info = data.personalInfo;
  const derivedInitials = (info.name || "GM")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
  const monogram = info.monogram?.trim() || derivedInitials || "GM";
  const universityShort = info.universityShort?.trim() || "SRMU · CSE '28";

  const active = useActiveSection(SECTION_IDS);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const navWrapRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const pillVisibleRef = useRef(false);
  const activeRef = useRef(active);
  const lastWrapWidthRef = useRef(0);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const hasGallery = Boolean(data.academicGallery && data.academicGallery.length > 0);
  const visibleNavLinks = useMemo(
    () => NAV_LINKS.filter((link) => link.id !== "gallery" || hasGallery),
    [hasGallery],
  );

  // Lightweight scroll-state shadow toggle (zero extra visual bars)
  useEffect(() => {
    const onScroll = () => {
      const scrollY = window.__lenis ? window.__lenis.scroll : window.scrollY;
      setScrolled((prev) => {
        const next = scrollY > 10;
        return prev === next ? prev : next;
      });
    };

    onScroll();

    let lenisAttached = false;
    let nativeAttached = false;
    const detachNative = () => {
      if (nativeAttached) {
        window.removeEventListener("scroll", onScroll);
        nativeAttached = false;
      }
    };
    const attachLenis = () => {
      if (window.__lenis && !lenisAttached) {
        detachNative();
        window.__lenis.on("scroll", onScroll);
        lenisAttached = true;
        return true;
      }
      return false;
    };

    if (!attachLenis()) {
      window.addEventListener("scroll", onScroll, { passive: true });
      nativeAttached = true;
      window.addEventListener("lenis:ready", attachLenis, { once: true });
    }

    return () => {
      window.removeEventListener("lenis:ready", attachLenis);
      detachNative();
      if (window.__lenis && lenisAttached) {
        window.__lenis.off("scroll", onScroll);
      }
    };
  }, []);

  // Helper to position the sliding pill; only snaps when appearing from hidden or after a real resize
  const syncPill = (targetId: string, instant = false) => {
    const wrapper = navWrapRef.current;
    const pill = pillRef.current;
    if (!wrapper || !pill) return;

    const target = targetId ? linkRefs.current[targetId] : null;
    const wrapRect = wrapper.getBoundingClientRect();
    if (!target || wrapRect.width === 0) {
      pill.style.opacity = "0";
      pillVisibleRef.current = false;
      return;
    }

    const targetRect = target.getBoundingClientRect();
    if (targetRect.width === 0) {
      pill.style.opacity = "0";
      pillVisibleRef.current = false;
      return;
    }

    lastWrapWidthRef.current = Math.round(wrapRect.width);
    const x = Math.round((targetRect.left - wrapRect.left) * 100) / 100;
    const w = Math.round(targetRect.width * 100) / 100;
    const shouldSnap = instant || !pillVisibleRef.current;

    if (shouldSnap) {
      pill.style.transition = "none";
      pill.style.transform = `translate3d(${x}px, 0, 0)`;
      pill.style.width = `${w}px`;
      void pill.offsetWidth;
      pill.style.transition = "";
      pill.style.opacity = "1";
      pillVisibleRef.current = true;
    } else {
      pill.style.transform = `translate3d(${x}px, 0, 0)`;
      pill.style.width = `${w}px`;
      pill.style.opacity = "1";
    }
  };

  // Slide smoothly whenever active section changes (never interrupted by ResizeObserver)
  useLayoutEffect(() => {
    activeRef.current = active;
    syncPill(active, false);
  }, [active, visibleNavLinks]);

  // Snap pill ONLY on real container width changes or initial webfont settle
  useEffect(() => {
    const wrapper = navWrapRef.current;
    if (!wrapper) return;

    const ro = new ResizeObserver((entries) => {
      const nextWidth = Math.round(entries[0]?.contentRect.width ?? 0);
      if (nextWidth > 0 && nextWidth !== lastWrapWidthRef.current) {
        lastWrapWidthRef.current = nextWidth;
        syncPill(activeRef.current, true);
      }
    });
    ro.observe(wrapper);

    let mounted = true;
    document.fonts?.ready.then(() => {
      if (mounted && activeRef.current) {
        syncPill(activeRef.current, true);
      }
    });

    return () => {
      mounted = false;
      ro.disconnect();
    };
  }, []);

  // Close mobile menu on resize to desktop
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) setOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Lock background scroll, pause Lenis, and support Escape dismissal while mobile drawer is open
  useEffect(() => {
    if (!open) return;

    pauseSmoothScroll();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      resumeSmoothScroll();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex justify-center pointer-events-none px-4 sm:px-5 pt-3 sm:pt-4">
      {/* Backdrop Overlay for Outside Tap on Mobile (outside transformed .nav-entrance wrapper so fixed covers full viewport) */}
      <div
        onClick={() => setOpen(false)}
        aria-hidden="true"
        className={cn(
          "fixed inset-0 z-0 bg-background/70 transition-opacity duration-200 lg:hidden motion-reduce:transition-none",
          open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      <div className="nav-anim-bar nav-entrance relative z-10 w-full max-w-[78rem] pointer-events-auto flex flex-col items-center">
        {/* Main Nav Bar — glass pill */}
        <div className="relative w-full flex items-center justify-center">
          <nav
            aria-label="Main Navigation"
            className={cn(
              "relative flex w-full items-center justify-between gap-3 sm:gap-4 xl:gap-6 px-3.5 sm:px-5 lg:px-6 h-14 sm:h-16 rounded-full border transition-[background-color,border-color,box-shadow] duration-300",
              scrolled
                ? "bg-card/97 dark:bg-card/95 border-border shadow-lift lg:bg-card/94 lg:dark:bg-card/92 lg:backdrop-blur-2xl"
                : "bg-card/95 dark:bg-card/92 border-border/80 hover:border-border shadow-soft lg:bg-card/82 lg:dark:bg-card/80 lg:backdrop-blur-xl",
            )}
          >
            {/* Brand Logo & Name */}
            <a
              onClick={(event) => {
                handleAnchorClick(event);
                setOpen(false);
              }}
              href="#top"
              className="nav-anim-item group flex items-center gap-2.5 font-display text-sm sm:text-[0.9375rem] font-bold tracking-tight min-w-0 shrink pl-0.5"
            >
              <span className="flex size-8 sm:size-9 shrink-0 items-center justify-center rounded-full bg-primary font-mono text-xs font-bold text-primary-foreground shadow-soft transition-transform duration-200 group-hover:scale-105">
                {monogram}
              </span>
              <span className="whitespace-nowrap truncate lg:max-w-[148px] xl:max-w-none text-foreground font-semibold group-hover:text-primary transition-colors">
                {info.name}
              </span>
            </a>

            {/* Center Desktop Navigation Links with Zero-Shift Sliding Pill */}
            <div ref={navWrapRef} className="relative hidden items-center lg:flex">
              <span
                ref={pillRef}
                aria-hidden="true"
                className="nav-active-pill pointer-events-none absolute top-0 bottom-0 left-0 z-0 rounded-full bg-primary/12 dark:bg-primary/16 ring-1 ring-inset ring-primary/32 shadow-[0_1px_2px_rgba(0,0,0,0.06)] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]"
              />
              <ul className="relative z-10 flex items-center gap-0.5">
                {visibleNavLinks.map((link) => {
                  const isActive = active === link.id;
                  return (
                    <li key={link.id} className="shrink-0">
                      <a
                        ref={(el) => {
                          linkRefs.current[link.id] = el;
                        }}
                        onClick={handleAnchorClick}
                        href={`#${link.id}`}
                        aria-current={isActive ? "true" : undefined}
                        className={cn(
                          "nav-anim-item inline-flex h-8 xl:h-9 items-center justify-center rounded-full lg:px-2.5 xl:px-3.5 text-[13px] xl:text-[0.875rem] font-medium whitespace-nowrap transition-colors duration-200",
                          isActive
                            ? "text-primary"
                            : "text-muted-foreground hover:text-foreground hover:bg-secondary/65",
                        )}
                      >
                        {link.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Right Actions — inside the pill */}
            <div className="nav-anim-item flex items-center gap-1.5 sm:gap-2 shrink-0 pr-0.5">
              <ThemeToggleButton
                className="size-9 rounded-full border border-border/80 bg-secondary/60 hover:bg-secondary text-foreground/80 hover:text-foreground"
                iconClassName="size-4"
              />

              {/* Resume CTA — inside pill, hidden on mobile */}
              <a
                href={info.resume}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 text-sm font-semibold text-primary-foreground shadow-soft transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.97]"
              >
                <Download className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Resume</span>
              </a>

              {/* Mobile Menu Toggle Button with Smooth Icon Morph */}
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                aria-controls="mobile-menu"
                aria-label={open ? "Close menu" : "Open menu"}
                className={cn(
                  "relative flex size-9 items-center justify-center rounded-full border text-foreground/85 transition-[background-color,border-color,color,transform] duration-200 lg:hidden active:scale-95 cursor-pointer",
                  open
                    ? "border-primary/40 bg-primary/12 text-primary"
                    : "border-border/80 bg-secondary/60 hover:bg-secondary hover:text-foreground",
                )}
              >
                <Menu
                  className={cn(
                    "size-4 transition-[rotate,scale,opacity] duration-200 motion-reduce:transition-none",
                    open ? "rotate-90 scale-75 opacity-0" : "rotate-0 scale-100 opacity-100",
                  )}
                  aria-hidden="true"
                />
                <X
                  className={cn(
                    "absolute size-4 text-primary transition-[rotate,scale,opacity] duration-200 motion-reduce:transition-none",
                    open ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-75 opacity-0",
                  )}
                  aria-hidden="true"
                />
              </button>
            </div>
          </nav>
        </div>

        {/* Mobile Drawer Menu — Out-of-flow sheet so closed menu takes 0px height */}
        <div
          id="mobile-menu"
          aria-hidden={!open}
          className={cn(
            "absolute top-full inset-x-0 mx-auto mt-3 w-full max-w-lg overflow-hidden rounded-2xl border border-border/90 bg-card/98 dark:bg-card/97 text-card-foreground shadow-lift lg:hidden before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-primary/35 before:to-transparent max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain origin-top transition-[opacity,translate,scale,visibility] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
            open
              ? "visible pointer-events-auto translate-y-0 scale-100 opacity-100"
              : "invisible pointer-events-none -translate-y-2 scale-[0.98] opacity-0",
          )}
        >
          {/* Clean Mini Profile Header (single-line role, no Online badge) */}
          <div className="border-b border-border/70 px-4 py-3.5 bg-surface/50">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-mono text-xs font-bold text-primary-foreground shadow-xs">
                {monogram}
              </span>
              <div className="flex flex-col min-w-0 flex-1">
                <span className="font-display text-sm font-bold text-foreground leading-tight whitespace-nowrap truncate">
                  {info.name}
                </span>
                <span className="mt-1 text-[11px] text-muted-foreground tracking-tight leading-tight whitespace-nowrap truncate">
                  {info.role}
                </span>
              </div>
            </div>
          </div>

          {/* Navigation Grid (2 Columns, balanced compact spacing) */}
          <div className="p-2.5 sm:p-3">
            <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
              {visibleNavLinks.map((link, index) => {
                const isActive = active === link.id;
                const Icon = NAV_ICONS[link.id] || User;
                const spanFullRow =
                  visibleNavLinks.length % 2 === 1 && index === visibleNavLinks.length - 1;
                return (
                  <a
                    key={link.id}
                    tabIndex={open ? 0 : -1}
                    aria-current={isActive ? "true" : undefined}
                    onClick={(event) => {
                      handleAnchorClick(event);
                      setOpen(false);
                    }}
                    href={`#${link.id}`}
                    className={cn(
                      "group flex min-h-10 items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.98] cursor-pointer",
                      spanFullRow && "col-span-2",
                      isActive
                        ? "bg-primary/14 text-primary border border-primary/30 shadow-xs"
                        : "bg-surface/60 border border-border/65 text-foreground/85 hover:bg-surface hover:text-foreground hover:border-border",
                    )}
                  >
                    <div
                      className={cn(
                        "flex size-6 sm:size-7 items-center justify-center rounded-lg transition-colors shrink-0",
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-muted-foreground group-hover:text-primary group-hover:bg-primary/10",
                      )}
                    >
                      <Icon className="size-3.5" aria-hidden="true" />
                    </div>
                    <span className="truncate text-xs">{link.label}</span>
                    {isActive && (
                      <span className="ml-auto size-1.5 rounded-full bg-primary shrink-0" />
                    )}
                  </a>
                );
              })}
            </div>

            {/* Quick Social Links Bar */}
            <div className="mt-2.5 pt-2.5 border-t border-border/70 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <a
                  tabIndex={open ? 0 : -1}
                  href={info.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub Profile"
                  className="flex size-8 items-center justify-center rounded-lg bg-surface border border-border/80 text-muted-foreground hover:text-foreground hover:border-border transition-colors cursor-pointer"
                >
                  <Github className="size-3.5 sm:size-4" aria-hidden="true" />
                </a>
                <a
                  tabIndex={open ? 0 : -1}
                  href={info.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn Profile"
                  className="flex size-8 items-center justify-center rounded-lg bg-surface border border-border/80 text-muted-foreground hover:text-foreground hover:border-border transition-colors cursor-pointer"
                >
                  <Linkedin className="size-3.5 sm:size-4" aria-hidden="true" />
                </a>
                <a
                  tabIndex={open ? 0 : -1}
                  href={info.leetcode}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LeetCode Profile"
                  className="flex size-8 items-center justify-center rounded-lg bg-surface border border-border/80 text-muted-foreground hover:text-[#00b8a3] hover:border-[#00b8a3]/40 transition-colors cursor-pointer"
                >
                  <Code2 className="size-3.5 sm:size-4" aria-hidden="true" />
                </a>
                <a
                  tabIndex={open ? 0 : -1}
                  href={`mailto:${info.email}`}
                  aria-label="Send Email"
                  className="flex size-8 items-center justify-center rounded-lg bg-surface border border-border/80 text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors cursor-pointer"
                >
                  <Mail className="size-3.5 sm:size-4" aria-hidden="true" />
                </a>
              </div>

              <span className="font-mono text-[10px] text-muted-foreground shrink-0">
                {universityShort}
              </span>
            </div>

            {/* Resume Action Button */}
            <div className="mt-2.5">
              <a
                tabIndex={open ? 0 : -1}
                href={info.resume}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-soft hover:opacity-95 active:scale-[0.98] transition-[opacity,transform] cursor-pointer"
              >
                <Download className="size-4 shrink-0" aria-hidden="true" />
                <span>Download Resume (PDF)</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
