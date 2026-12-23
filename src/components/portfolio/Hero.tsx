import { useEffect, useRef, useState } from "react";
import { ArrowRight, Code2, FileText, Github, Linkedin, MapPin } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MagneticWrap } from "@/components/common/MagneticWrap";
import { prefersReducedMotion } from "@/lib/motion";
import { CutoutPortrait } from "@/components/portfolio/CutoutPortrait";
import { usePortfolio } from "@/context/PortfolioContext";
import { handleAnchorClick } from "@/lib/scroll";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const DEFAULT_HEADLINE_ROLES = [
  "Java & DSA Developer",
  "Full-Stack Web Engineer",
  "MERN Stack Specialist",
  "B.Tech CSE Student",
];

const ROLE_ROTATE_INTERVAL_MS = 3600;

function AnimatedRole({
  roles = DEFAULT_HEADLINE_ROLES,
  startDelay = 2600,
}: {
  roles?: string[];
  startDelay?: number;
}) {
  const [isReduced, setIsReduced] = useState(false);
  const activeRoles = roles && roles.length > 0 ? roles : DEFAULT_HEADLINE_ROLES;
  const roleCount = activeRoles.length;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setIsReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const [slot, setSlot] = useState<{ current: number; prev: number | null; cycle: number }>({
    current: 0,
    prev: null,
    cycle: 0,
  });
  const [isPaused, setIsPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);

  useEffect(() => {
    const onVisibility = () => setIsTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    if (roleCount <= 1 || isReduced || isPaused || isTabHidden) {
      return undefined;
    }

    const waitMs = slot.cycle === 0 ? startDelay : ROLE_ROTATE_INTERVAL_MS;
    const timer = setTimeout(() => {
      setSlot((s) => ({
        current: (s.current + 1) % roleCount,
        prev: s.current % roleCount,
        cycle: s.cycle + 1,
      }));
    }, waitMs);

    return () => clearTimeout(timer);
  }, [roleCount, startDelay, isReduced, isPaused, isTabHidden, slot.cycle]);

  // Clear exiting phrase once its 220ms exit completes (or immediately if reduced motion toggles on)
  useEffect(() => {
    if (slot.prev === null) return undefined;
    if (isReduced) {
      setSlot((s) => (s.prev !== null ? { ...s, prev: null } : s));
      return undefined;
    }

    const clearTimer = setTimeout(() => {
      setSlot((s) => (s.prev !== null ? { ...s, prev: null } : s));
    }, 280);
    return () => clearTimeout(clearTimer);
  }, [slot.prev, slot.cycle, isReduced]);

  const currentIdx = slot.current % roleCount;
  const currentText = (activeRoles[currentIdx] || "").trim();
  const prevText =
    slot.prev !== null && slot.prev % roleCount !== currentIdx
      ? (activeRoles[slot.prev % roleCount] || "").trim()
      : null;

  return (
    <span
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative block w-full text-primary whitespace-normal"
    >
      {prevText && !isReduced ? (
        <span
          key={`out-${slot.cycle}-${slot.prev}`}
          aria-hidden="true"
          className="hero-role-sweep-out pointer-events-none absolute inset-x-0 top-0 block select-none"
        >
          {prevText}
        </span>
      ) : null}
      <span
        key={`in-${slot.cycle}-${currentIdx}`}
        style={{ animationDelay: slot.cycle === 0 ? "180ms" : "90ms" }}
        className="hero-role-sweep-in relative inline-block max-w-full align-top"
      >
        {currentText}
      </span>
    </span>
  );
}

function renderUnderlinedDescription(text: string) {
  if (!text) return null;
  const keywords = ["Data Structures & Algorithms", "Java", "DSA", "React", "Node.js", "MongoDB"];
  const regex = new RegExp(
    `(${keywords.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`,
    "g",
  );
  const parts = text.split(regex);
  return parts.map((part, i) => {
    if (keywords.includes(part)) {
      return (
        <span
          key={i}
          className="font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-4"
        >
          {part}
        </span>
      );
    }
    return part;
  });
}

export function Hero() {
  const { data } = usePortfolio();
  const info = data.personalInfo;
  const hero = data.heroData || {
    greetingBadge: `Hi, I'm ${info.name}`,
    headlinePrefix: "Building software as a",
    typewriterRoles: DEFAULT_HEADLINE_ROLES,
    floatingBadge1: "Java • DSA",
    floatingBadge2: "Full-Stack",
    availabilityStatus: "Online",
  };

  const headlinePrefixText = (hero.headlinePrefix || "Building software as a").trim();
  const prefixWords = headlinePrefixText ? headlinePrefixText.split(/\s+/) : [];
  const socialLinks = [
    {
      label: "GitHub",
      href: info.github,
      ariaLabel: "Visit Gopal's GitHub profile",
      Icon: Github,
    },
    {
      label: "LeetCode",
      href: info.leetcode,
      ariaLabel: "Visit Gopal's LeetCode profile",
      Icon: Code2,
    },
    {
      label: "LinkedIn",
      href: info.linkedin,
      ariaLabel: "Visit Gopal's LinkedIn profile",
      Icon: Linkedin,
    },
  ];

  const containerRef = useRef<HTMLElement>(null);

  // Scroll fade-out runs everywhere (lightweight GPU opacity on mobile); masked grid parallax stays desktop-only.
  useEffect(() => {
    const scopeEl = containerRef.current;
    if (!scopeEl || prefersReducedMotion()) return;

    const mm = gsap.matchMedia();

    // Desktop: cinematic fade-out + lift + background grid parallax
    mm.add(
      "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
      () => {
        gsap.to(".hero-anim-content", {
          opacity: 0,
          y: -36,
          ease: "none",
          scrollTrigger: {
            trigger: scopeEl,
            start: "top top",
            end: "bottom 28%",
            scrub: 0.5,
            invalidateOnRefresh: true,
          },
        });

        gsap.to(".hero-anim-grid", {
          yPercent: 24,
          ease: "none",
          scrollTrigger: {
            trigger: scopeEl,
            start: "top top",
            end: "bottom top",
            scrub: 0.5,
            invalidateOnRefresh: true,
          },
        });
      },
      scopeEl,
    );

    // Mobile/tablet: opacity-only 1:1 fade (zero trailing tween loop, zero masked grid parallax)
    mm.add(
      "(max-width: 1023px) and (prefers-reduced-motion: no-preference)",
      () => {
        gsap.to(".hero-anim-content", {
          opacity: 0,
          ease: "none",
          scrollTrigger: {
            trigger: scopeEl,
            start: "top top",
            end: "bottom 28%",
            scrub: true,
            invalidateOnRefresh: true,
          },
        });
      },
      scopeEl,
    );

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={containerRef}
      id="top"
      itemScope
      itemType="https://schema.org/Person"
      className="relative overflow-hidden pt-6 pb-14 sm:pt-12 sm:pb-14 md:pt-14 md:pb-16 lg:pt-12 lg:pb-16"
    >
      {/* Background grid (outer layer handles GSAP parallax cleanly without JS frame loops) */}
      <div
        aria-hidden="true"
        className="hero-anim-grid grid-backdrop pointer-events-none absolute inset-0"
      />

      {/* Scroll cue with Mouse */}
      <div
        style={{ animationDelay: "440ms" }}
        className="ssr-hero-enter pointer-events-none absolute inset-x-0 bottom-3 z-20 hidden sm:flex justify-center select-none"
      >
        <div className="flex flex-col items-center gap-1.5 opacity-80">
          <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.25em] text-muted-foreground">
            Scroll
          </span>
          {/* Mouse Chassis with animated rolling wheel */}
          <div className="relative w-4.5 h-7 rounded-full border-2 border-muted-foreground/60 flex justify-center pt-1 shadow-xs">
            <span className="w-1 h-1.5 rounded-full bg-primary animate-mouse-wheel" />
          </div>
        </div>
      </div>

      <div className="hero-anim-content container-page relative grid gap-6 sm:gap-8 lg:gap-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center">
        {/* Left Column: Intro & Call to Actions */}
        <div className="flex flex-col items-start min-w-0">
          {/* Greeting / Subtitle Badge */}
          <div
            style={{ animationDelay: "20ms" }}
            className="ssr-hero-enter inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 font-mono text-xs text-muted-foreground shadow-xs"
          >
            <span className="relative flex size-2 shrink-0" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-primary" />
            </span>
            <span itemProp="name">{hero.greetingBadge || `Hi, I'm ${info.name}`}</span>
          </div>

          {/* Heading with staggered word reveal + smooth animated rotating roles */}
          <h1 className="mt-4 sm:mt-6 text-[21px] min-[375px]:text-2xl sm:text-3xl md:text-4xl lg:text-[3.1rem] font-bold leading-[1.22] tracking-tight text-foreground">
            {/* Semantic full heading for screen readers & search engines (WCAG 2.4.6 & SEO/AEO) */}
            <span className="sr-only">
              {`${info.name} — ${headlinePrefixText} ${(hero.typewriterRoles && hero.typewriterRoles[0]) || DEFAULT_HEADLINE_ROLES[0]}`}
            </span>

            {/* Visual animated presentation */}
            <span aria-hidden="true" className="block">
              <span className="block">
                {prefixWords.map((word, idx) => (
                  <span key={`${idx}-${word}`}>
                    <span className="inline-block overflow-hidden align-bottom pb-[0.08em] -mb-[0.08em]">
                      <span
                        style={{ animationDelay: `${50 + idx * 45}ms` }}
                        className="ssr-hero-word-enter inline-block"
                      >
                        {word}
                      </span>
                    </span>
                    {idx < prefixWords.length - 1 ? " " : ""}
                  </span>
                ))}
              </span>
              <span className="block pt-0.5 min-h-[1.25em]">
                <AnimatedRole roles={hero.typewriterRoles} startDelay={2600} />
              </span>
            </span>
          </h1>

          {/* Bio Description with staggered slight delay */}
          <p
            style={{ animationDelay: "160ms" }}
            className="ssr-hero-enter mt-4 sm:mt-6 max-w-xl text-base sm:text-lg leading-relaxed text-muted-foreground"
          >
            {renderUnderlinedDescription(info.siteDescription)}
          </p>

          {/* Location */}
          <p
            style={{ animationDelay: "210ms" }}
            className="ssr-hero-enter mt-3 sm:mt-4 inline-flex items-center gap-2 text-xs sm:text-sm text-muted-foreground"
          >
            <MapPin className="size-4 text-primary shrink-0" aria-hidden="true" />
            <span>{info.location}</span>
          </p>

          {/* Staggered CTA Buttons with magnetic wrap + responsive hover & tap motion */}
          <div className="mt-6 sm:mt-8 flex flex-row items-center gap-3 sm:gap-4 w-full sm:w-auto">
            <div
              style={{ animationDelay: "250ms" }}
              className="ssr-hero-enter flex-1 sm:flex-initial sm:w-auto"
            >
              <MagneticWrap className="w-full sm:w-auto">
                <a
                  onClick={handleAnchorClick}
                  href="#projects"
                  className="group inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm font-medium text-primary-foreground shadow-soft transition-[transform,opacity] duration-150 ease-out hover:-translate-y-0.5 hover:scale-[1.015] hover:opacity-90 active:scale-[0.975] motion-reduce:hover:translate-y-0 motion-reduce:hover:scale-100 motion-reduce:active:scale-100 cursor-pointer whitespace-nowrap"
                >
                  <span>{hero.ctaPrimary || "View my work"}</span>
                  <ArrowRight
                    className="size-3.5 sm:size-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </a>
              </MagneticWrap>
            </div>

            <div
              style={{ animationDelay: "310ms" }}
              className="ssr-hero-enter flex-1 sm:flex-initial sm:w-auto"
            >
              <MagneticWrap className="w-full sm:w-auto">
                <a
                  href={info.resume}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-border-strong bg-card px-4 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm font-medium text-foreground transition-[transform,background-color] duration-150 ease-out hover:-translate-y-0.5 hover:scale-[1.015] hover:bg-secondary active:scale-[0.975] motion-reduce:hover:translate-y-0 motion-reduce:hover:scale-100 motion-reduce:active:scale-100 cursor-pointer whitespace-nowrap"
                >
                  <FileText
                    className="size-3.5 sm:size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span>{hero.ctaSecondary || "View Resume"}</span>
                </a>
              </MagneticWrap>
            </div>
          </div>

          {/* Staggered Social Profiles */}
          <ul
            className="mt-7 sm:mt-8 flex flex-wrap items-center gap-5 sm:gap-6"
            aria-label="Social profiles"
          >
            {socialLinks.map(({ label, href, ariaLabel, Icon }, idx) => (
              <li
                key={label}
                style={{ animationDelay: `${350 + idx * 45}ms` }}
                className="ssr-hero-enter"
              >
                <a
                  className="inline-flex items-center gap-2 py-1 text-xs sm:text-sm font-medium text-muted-foreground transition-[transform,color] duration-150 ease-out hover:-translate-y-0.5 hover:text-foreground hover:underline underline-offset-4 decoration-primary/75 active:scale-[0.97] motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100"
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer me"
                  aria-label={ariaLabel}
                >
                  <Icon className="size-4 shrink-0 text-primary/85" aria-hidden="true" />
                  <span>{label}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Right Column: Premium Cutout Portrait with Abstract Orange Shape */}
        <div className="flex justify-center lg:justify-end min-w-0 -mt-2 sm:mt-0">
          <div className="relative group shrink-0 w-full max-w-[275px] xs:max-w-[315px] sm:max-w-[360px] md:max-w-[395px] lg:max-w-[420px] xl:max-w-[430px] aspect-square">
            <CutoutPortrait
              photoSrc={
                info.profilePhoto && info.profilePhoto.trim().length > 0
                  ? info.profilePhoto.trim()
                  : undefined
              }
              name={info.name || "Gopal Maddheshiya"}
              badge1={hero.floatingBadge1 || "Java • DSA"}
              badgeRole={hero.floatingBadge2 || info.role || "Full-Stack Developer"}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
