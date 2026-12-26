import { useState, useEffect, useId, useRef } from "react";

import gopalCutout from "@/assets/gopal-cutout.webp";
import { resolveProfilePublicImageUrl } from "@/lib/gallery-seo";
import { resolvePortraitPhoto } from "@/lib/portrait";

interface CutoutPortraitProps {
  photoSrc?: string | undefined;
  name?: string | undefined;
  badge1?: string | undefined;
  badgeRole?: string | undefined;
}

function JavaIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M8.5 17.5c2.5.5 5.5.5 7.5-.2 0 0 .5.8-.8 1.4-2.5 1-6.5.9-8.5-.1 0 0-.4-.7 1.8-1.1z"
        fill="#5382A1"
      />
      <path
        d="M7.8 15.2c2.2.4 4.8.4 6.6-.1 0 0 .4.7-.7 1.2-2.2.9-5.7.8-7.5-.1 0 0-.3-.6 1.6-1z"
        fill="#5382A1"
      />
      <path
        d="M12.4 11.2c1 .9 2.1 2 1.3 3.5-1.2 2.3-4.5 1.2-6.3.8 0 0-.3.5.3.7 2.1.8 6.5 1 7.6-1.5 1-2.4-.7-3.9-1.9-4.8-.8-.6-1.4-1.3-.8-2.2-1.7.9-1.5 2.5-.2 3.5z"
        fill="#E76F00"
      />
      <path
        d="M15.1 8.5c.7.8 1.4 1.7.9 3-1 2-3.8 1.1-5.3.7 0 0-.2.5.3.6 1.8.7 5.5.9 6.4-1.3.9-2.1-.6-3.3-1.6-4.1-.7-.5-1.2-1.1-.7-1.9-1.4.8-1.2 2.2 0 3z"
        fill="#EA2D2E"
      />
      <path
        d="M11 20.3c3.5.2 7-.1 9.5-1.2 0 0 .7.8-.9 1.4-3.2 1.1-8.5 1.1-11.2 0 0 0-.5-.8 2.6-.2z"
        fill="#5382A1"
      />
    </svg>
  );
}

function ReactIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="-11.5 -10.23174 23 20.46348"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="0" cy="0" r="2.05" fill="currentColor" />
      <g stroke="currentColor" strokeWidth="1" fill="none">
        <ellipse rx="11" ry="4.2" />
        <ellipse rx="11" ry="4.2" transform="rotate(60)" />
        <ellipse rx="11" ry="4.2" transform="rotate(120)" />
      </g>
    </svg>
  );
}

export function CutoutPortrait({
  photoSrc,
  name = "Gopal Maddheshiya",
  badge1 = "Java • DSA",
  badgeRole = "Full-Stack Developer",
}: CutoutPortraitProps) {
  const uid = useId().replace(/:/g, "");
  const orbitalArcGradId = `orbitalArcGrad-${uid}`;
  const outerTrackGradId = `outerTrackGrad-${uid}`;
  const cutoutBlobGradId = `cutoutBlobGrad-${uid}`;
  const blobInnerShineId = `blobInnerShine-${uid}`;
  const blobCoreGlowId = `blobCoreGlow-${uid}`;

  const resolvedPhoto = resolvePortraitPhoto(photoSrc);
  const seoPhoto = resolveProfilePublicImageUrl(resolvedPhoto, "portrait", name) || resolvedPhoto;
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const currentPhoto = !failedUrls.includes(seoPhoto)
    ? seoPhoto
    : !failedUrls.includes(resolvedPhoto)
      ? resolvedPhoto
      : gopalCutout;

  const [isPaused, setIsPaused] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Pause orbital SVG and glow animations when scrolled out of viewport
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setIsPaused(!entry.isIntersecting);
      },
      { rootMargin: "120px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={rootRef}
      data-paused={isPaused ? "true" : "false"}
      className="relative size-full aspect-square flex items-center justify-center select-none isolate"
    >
      {/* ── Layer 0: Controlled Ambient Amber Glow Behind Blob & Portrait ── */}
      <div
        className="portrait-glow-entrance pointer-events-none absolute inset-0 -z-10"
        aria-hidden="true"
      >
        <div className="animate-ambient-glow absolute -inset-4 rounded-full bg-[radial-gradient(ellipse_at_50%_45%,rgba(249,115,22,0.14),rgba(249,115,22,0.03)_50%,transparent_70%)] sm:blur-2xl" />
        <div className="hidden sm:block absolute top-1/4 right-1/4 size-40 rounded-full bg-cyan-500/5 blur-2xl" />
      </div>

      {/* Unified composite: renders Rings (z-[5]) -> Organic Blob (z-10) -> Opaque Cutout Photo (z-20) first so rings stay strictly behind subject; Dark mode applies subtle bottom edge blend only after compositing */}
      <div className="portrait-stage-composite relative size-full flex items-center justify-center isolate">
        {/* ── Layer 2: Ultra High Classy Animated Cosmic Rings & Orbiting Satellites (Strictly Behind Photo) ── */}
        <div className="portrait-orbit-entrance absolute inset-0 size-full pointer-events-none z-[5] overflow-visible">
          <svg
            viewBox="0 0 500 500"
            className="size-full overflow-visible"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <defs>
              {/* Sweeping gradient from warm orange to electric cyan */}
              <linearGradient id={orbitalArcGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--orbit-warm, #FB923C)" stopOpacity="0.1" />
                <stop offset="25%" stopColor="var(--orbit-warm, #F97316)" stopOpacity="0.95" />
                <stop offset="70%" stopColor="var(--orbit-cool, #06B6D4)" stopOpacity="0.95" />
                <stop offset="100%" stopColor="var(--orbit-cool, #06B6D4)" stopOpacity="0.15" />
              </linearGradient>

              {/* Secondary outer dashed orbit track gradient */}
              <linearGradient id={outerTrackGradId} x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="var(--orbit-cool, #06B6D4)" stopOpacity="0.45" />
                <stop offset="50%" stopColor="var(--orbit-warm, #FB923C)" stopOpacity="0.25" />
                <stop offset="100%" stopColor="var(--orbit-cool, #06B6D4)" stopOpacity="0.45" />
              </linearGradient>
            </defs>

            {/* Counter-rotating subtle dashed outer cosmic orbit (44s reverse drift) */}
            <g className="cutout-orbit-counter">
              <circle
                cx="250"
                cy="250"
                r="238"
                stroke={`url(#${outerTrackGradId})`}
                strokeWidth="1.2"
                strokeDasharray="4 16"
                className="opacity-45 dark:opacity-40"
              />
              {/* Micro star satellites on the outer ring */}
              <circle
                cx="250"
                cy="12"
                r="2"
                fill="var(--orbit-cool, #06B6D4)"
                className="opacity-75"
              />
              <circle
                cx="488"
                cy="250"
                r="1.5"
                fill="var(--orbit-warm, #FB923C)"
                className="opacity-70"
              />
              <circle
                cx="250"
                cy="488"
                r="2"
                fill="var(--orbit-cool, #06B6D4)"
                className="opacity-65"
              />
            </g>

            {/* Clockwise rotating primary halo & glowing energy satellites (26s silky spin) */}
            <g className="cutout-orbit-clockwise cutout-shimmer">
              {/* Primary elegant sweeping orbital arc */}
              <path
                d="M 120 75 C 220 20, 395 35, 455 145 C 500 225, 475 355, 410 420"
                stroke={`url(#${orbitalArcGradId})`}
                strokeWidth="2.2"
                strokeLinecap="round"
              />

              {/* Bright accent segment with lightweight GPU halo */}
              <path
                d="M 280 32 C 375 52, 452 135, 462 230"
                stroke="var(--orbit-cool, #06B6D4)"
                strokeWidth="6"
                strokeLinecap="round"
                opacity="0.18"
              />
              <path
                d="M 280 32 C 375 52, 452 135, 462 230"
                stroke="var(--orbit-cool, #06B6D4)"
                strokeWidth="2.6"
                strokeLinecap="round"
              />

              {/* Cool Lead Satellite with subtle outer halo ring */}
              <g transform="translate(462, 230)">
                <circle r="8" fill="var(--orbit-cool, #06B6D4)" opacity="0.22" />
                <circle r="4" fill="var(--orbit-cool, #06B6D4)" />
                <circle
                  r="7"
                  fill="var(--orbit-cool, #06B6D4)"
                  className="animate-ping opacity-75"
                  style={{ animationDuration: "2.8s" }}
                />
              </g>

              {/* Warm Secondary Satellite */}
              <g transform="translate(455, 145)">
                <circle r="7" fill="var(--orbit-warm, #F97316)" opacity="0.22" />
                <circle r="3.5" fill="var(--orbit-warm, #F97316)" />
              </g>

              {/* Warm Orbital Accent */}
              <circle cx="410" cy="420" r="5.5" fill="var(--orbit-warm, #FB923C)" opacity="0.22" />
              <circle cx="410" cy="420" r="2.5" fill="var(--orbit-warm, #FB923C)" />

              {/* North-west Cool Node */}
              <circle
                cx="120"
                cy="75"
                r="2.5"
                fill="var(--orbit-cool, #06B6D4)"
                className="opacity-80"
              />
            </g>
          </svg>
        </div>

        {/* ── Synchronized Portrait Core: Layer 1 (Blob) + Layer 3 (Opaque Subject Cutout) ── */}
        <div className="portrait-core-entrance relative z-20 size-full flex items-center justify-center isolate">
          {/* Layer 1: Large Organic Orange Abstract Blob with Soft Shadow on Static Wrapper (Avoids Animated Filter Repaints) */}
          <div className="absolute inset-0 size-[92%] sm:size-[90%] m-auto pointer-events-none z-10 flex items-center justify-center drop-shadow-[0_8px_18px_color-mix(in_oklch,var(--color-primary)_18%,transparent)]">
            <svg
              viewBox="0 0 500 500"
              className="size-full cutout-blob-floating will-change-transform"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id={cutoutBlobGradId} x1="15%" y1="5%" x2="85%" y2="95%">
                  <stop
                    offset="0%"
                    stopColor="color-mix(in oklch, var(--color-primary) 88%, white 12%)"
                  />
                  <stop offset="30%" stopColor="var(--color-primary)" />
                  <stop
                    offset="75%"
                    stopColor="color-mix(in oklch, var(--color-primary) 90%, black 10%)"
                  />
                  <stop
                    offset="100%"
                    stopColor="color-mix(in oklch, var(--color-primary) 76%, black 24%)"
                  />
                </linearGradient>
                <linearGradient id={blobInnerShineId} x1="25%" y1="0%" x2="75%" y2="100%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.25" />
                  <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.05" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </linearGradient>
                <radialGradient id={blobCoreGlowId} cx="50%" cy="40%" r="55%">
                  <stop
                    offset="0%"
                    stopColor="color-mix(in oklch, var(--color-primary) 78%, white 22%)"
                    stopOpacity="0.28"
                  />
                  <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0" />
                </radialGradient>
              </defs>
              {/* Main Organic Blob Path - Balanced to cradle head, left shoulder, and right shoulder */}
              <path
                d="M 255 45 C 370 40, 458 115, 464 230 C 470 345, 420 445, 260 454 C 115 462, 52 375, 56 248 C 60 120, 140 50, 255 45 Z"
                fill={`url(#${cutoutBlobGradId})`}
              />
              {/* Core Radial Inner Glow for extra 3D warmth */}
              <path
                d="M 255 45 C 370 40, 458 115, 464 230 C 470 345, 420 445, 260 454 C 115 462, 52 375, 56 248 C 60 120, 140 50, 255 45 Z"
                fill={`url(#${blobCoreGlowId})`}
              />
              {/* Top highlight curve for sleek dimensional depth */}
              <path
                d="M 125 125 C 165 75, 255 52, 345 68 C 390 76, 425 110, 442 150"
                stroke={`url(#${blobInnerShineId})`}
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
          </div>

          {/* Layer 3: Foreground Background-Free Portrait Cutout (100% opaque over rings & blob) */}
          <div className="relative z-20 w-[92%] sm:w-[88%] h-auto max-h-[96%] flex items-end justify-center pointer-events-none">
            <img
              src={currentPhoto}
              alt={`${name?.trim() || "Gopal Maddheshiya"} — Developer Portrait`}
              width={520}
              height={520}
              fetchPriority="high"
              loading="eager"
              decoding="sync"
              onError={() => {
                if (currentPhoto !== gopalCutout) {
                  setFailedUrls((prev) =>
                    prev.includes(currentPhoto) ? prev : [...prev, currentPhoto],
                  );
                }
              }}
              className="w-full h-auto object-contain object-bottom sm:drop-shadow-[0_6px_14px_rgba(0,0,0,0.22)] transition-transform duration-500 hover:scale-[1.015] pointer-events-auto"
            />
          </div>
        </div>
      </div>

      {/* ── Layer 4A: Top-Left Floating Aurora Pill (Java • DSA) ── */}
      {badge1 && (
        <div className="portrait-badge-left-entrance absolute top-3.5 sm:top-4 -left-2 min-[375px]:-left-4 sm:-left-6 lg:-left-8 z-30 pointer-events-auto select-none">
          <div className="transition-transform duration-300 hover:-translate-y-0.5 hover:scale-105 active:scale-[0.97]">
            <div className="aurora-badge-wrapper rounded-full shadow-[0_6px_16px_-4px_rgba(32,26,20,0.10)] dark:shadow-md dark:shadow-black/25">
              <div className="inline-flex items-center gap-2 rounded-full bg-card/98 dark:bg-[#0f1016]/96 px-3 py-1.5 sm:px-3.5">
                <div className="flex size-5 sm:size-5.5 items-center justify-center rounded-full bg-primary/10 border border-primary/20 text-primary shrink-0">
                  <JavaIcon className="size-3.5" />
                </div>
                <span className="font-display font-semibold text-xs text-foreground tracking-tight whitespace-nowrap">
                  {badge1}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Layer 4B: Bottom-Right Floating Aurora Pill (Full-Stack Developer) ── */}
      <div className="portrait-badge-right-entrance absolute -bottom-2 sm:-bottom-1 right-0 sm:-right-2 z-30 pointer-events-auto select-none">
        <div className="transition-transform duration-300 hover:-translate-y-0.5 hover:scale-105 active:scale-[0.97]">
          <div className="aurora-badge-wrapper rounded-full shadow-[0_6px_16px_-4px_rgba(32,26,20,0.10)] dark:shadow-md dark:shadow-black/25">
            <div className="inline-flex items-center gap-2.5 rounded-full bg-card/98 dark:bg-[#0f1016]/96 px-3.5 py-1.5 sm:px-4 sm:py-2">
              <div className="flex size-5.5 sm:size-6 items-center justify-center rounded-full bg-cyan-600/12 dark:bg-cyan-500/10 border border-cyan-600/30 dark:border-cyan-500/25 text-[#0284c7] dark:text-[#61DAFB] shrink-0 shadow-[0_0_8px_rgba(2,132,199,0.16)] dark:shadow-[0_0_8px_rgba(97,218,251,0.25)]">
                <ReactIcon className="size-3.5 sm:size-4" />
              </div>
              <span className="font-display font-semibold text-xs sm:text-sm text-foreground tracking-tight whitespace-nowrap">
                {badgeRole}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
