import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Calendar,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  Layers,
  Maximize2,
  Play,
  Tag,
  Video,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

import { ModalDialog } from "@/components/common/ModalDialog";
import { usePortfolio } from "@/context/PortfolioContext";
import { DEFAULT_SECTION_HEADERS, type AcademicMediaItem } from "@/data/profile";
import {
  buildYouTubeEmbedUrl,
  extractYouTubeId,
  normalizeSeoOwnerName,
  resolveGalleryAltText,
  resolveGalleryPublicImageUrl,
  resolveGallerySeoCaption,
  resolveRawGalleryPosterUrl,
} from "@/lib/gallery-seo";
import { prefersReducedMotion } from "@/lib/motion";
import { scrollToId } from "@/lib/scroll";
import { cn } from "@/lib/utils";
import { Reveal } from "./Reveal";
import { Section, SectionHeading } from "./Section";

const MAX_DESKTOP_GRID_INITIAL = 6;

/** Keeps desktop 2-col and 3-col bento rows balanced with zero orphan empty slots or giant stretched images. */
function getGalleryBentoSpanClass(index: number, total: number): string {
  if (total === 1) return "md:col-span-2 lg:col-span-3";
  if (total === 2 || total === 4) return "md:col-span-1 lg:col-span-3";

  const remainder = total % 3;
  if (remainder === 2 && index >= total - 2) {
    return "md:col-span-1 lg:col-span-3";
  }
  if (remainder === 1 && index === total - 1) {
    return "md:col-span-2 lg:col-span-6";
  }
  return "md:col-span-1 lg:col-span-2";
}

/* ─────────────── Card Media Visual (Auto Photo / Video Frame / Poster) ─────────────── */
function GalleryMediaVisual({
  item,
  ownerName,
  priority = false,
  imgClassName,
}: {
  item: AcademicMediaItem;
  ownerName: string;
  priority?: boolean;
  imgClassName?: string;
}) {
  const directSrc = resolveRawGalleryPosterUrl(item);
  const seoSrc = resolveGalleryPublicImageUrl(item, ownerName);
  const [failedSeoSrc, setFailedSeoSrc] = useState<string | null>(null);
  const posterSrc =
    failedSeoSrc && seoSrc === failedSeoSrc && directSrc && directSrc !== seoSrc
      ? directSrc
      : seoSrc || directSrc;
  const resolvedAlt = resolveGalleryAltText(item, ownerName);

  const [hasMounted, setHasMounted] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  useEffect(() => {
    setHasError(false);
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setIsLoaded(true);
    }
  }, [posterSrc]);

  if (item.type === "video" && !posterSrc) {
    return (
      <div className="relative size-full overflow-hidden bg-zinc-950">
        {item.url ? (
          <video
            src={`${item.url}#t=0.5`}
            preload="metadata"
            muted
            playsInline
            className="size-full object-cover object-[50%_12%] opacity-90 transition-transform duration-500 group-hover/card:scale-[1.03]"
          />
        ) : (
          <div className="size-full flex flex-col items-center justify-center text-zinc-400 gap-2">
            <Video className="size-10 text-primary/80" aria-hidden="true" />
            <span className="font-mono text-xs">Video Demo</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative size-full overflow-hidden bg-surface/80">
      {hasMounted && !isLoaded && !hasError ? (
        <div className="pointer-events-none absolute inset-0 z-1 flex items-center justify-center bg-card/40">
          <div className="size-6 rounded-full border-2 border-border border-t-primary animate-spin opacity-55" />
        </div>
      ) : null}

      {hasError || !posterSrc ? (
        <div className="size-full flex flex-col items-center justify-center bg-zinc-900 text-zinc-400 gap-2 p-4 text-center">
          <Camera className="size-8 text-zinc-600" aria-hidden="true" />
          <span className="text-xs">Media preview unavailable</span>
        </div>
      ) : (
        <img
          ref={imgRef}
          src={posterSrc}
          alt={resolvedAlt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          onLoad={() => setIsLoaded(true)}
          onError={() => {
            if (seoSrc && posterSrc === seoSrc && directSrc && directSrc !== seoSrc) {
              setFailedSeoSrc(seoSrc);
              return;
            }
            setHasError(true);
          }}
          className={cn(
            "size-full object-cover object-[50%_12%] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/card:scale-[1.04]",
            imgClassName,
          )}
        />
      )}
    </div>
  );
}

/* ─────────────── Clean Minimal Media Scrim (Zero Top-Corner Clutter) ─────────────── */
function GalleryMediaScrim({ item }: { item: AcademicMediaItem }) {
  return (
    <>
      {/* Subtle bottom scrim preserves faces & top presentation slides unobstructed */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent opacity-75 transition-opacity duration-300 group-hover/card:opacity-95" />

      {item.type === "video" ? (
        <>
          <div className="pointer-events-none absolute bottom-3 left-3 z-10">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-black/65 backdrop-blur-md px-2.5 py-1 font-mono text-[10px] font-semibold text-white border border-white/15">
              <Video className="size-3 text-rose-400" aria-hidden="true" />
              <span>Video Demo</span>
            </span>
          </div>

          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="flex size-12 sm:size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/35 transition-transform duration-300 group-hover/card:scale-110">
              <Play className="size-5 fill-current translate-x-0.5" aria-hidden="true" />
            </div>
          </div>
        </>
      ) : (
        <div className="pointer-events-none absolute bottom-3 right-3 z-10 hidden sm:flex opacity-0 translate-y-1 transition-[opacity,transform] duration-200 group-hover/card:opacity-100 group-hover/card:translate-y-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/70 backdrop-blur-md px-3 py-1 font-mono text-[11px] font-medium text-white border border-white/20 shadow-sm">
            <Maximize2 className="size-3 text-primary" aria-hidden="true" />
            <span>Inspect</span>
          </span>
        </div>
      )}
    </>
  );
}

/* ─────────────── Desktop Spotlight Feature Card ─────────────── */
function GallerySpotlightCard({
  item,
  ownerName,
  onSelect,
}: {
  item: AcademicMediaItem;
  ownerName: string;
  onSelect: () => void;
}) {
  return (
    <Reveal>
      <article className="gallery-card-interactive group/card relative hidden md:grid md:grid-cols-12 md:gap-6 lg:gap-8 items-stretch rounded-2xl">
        <figure className="relative md:col-span-7 aspect-[16/10] max-h-[380px] w-full overflow-hidden rounded-2xl border border-border/75 bg-surface shadow-soft transition-[border-color,box-shadow] duration-200 group-hover/card:border-primary/45">
          <GalleryMediaVisual item={item} ownerName={ownerName} priority />
          <GalleryMediaScrim item={item} />
          <figcaption className="sr-only">{resolveGallerySeoCaption(item, ownerName)}</figcaption>
        </figure>

        <div className="md:col-span-5 flex flex-col justify-between gap-4 border-y border-border/70 py-4 lg:py-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10.5px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-primary">
                <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
                <span>Spotlight</span>
              </span>
              {item.category ? (
                <>
                  <span aria-hidden="true" className="opacity-40">
                    &middot;
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-foreground/85">
                    <Tag className="size-3 text-primary" aria-hidden="true" />
                    <span>{item.category}</span>
                  </span>
                </>
              ) : null}
              {item.date ? (
                <>
                  <span aria-hidden="true" className="opacity-40">
                    &middot;
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="size-3 text-primary" aria-hidden="true" />
                    <span>{item.date}</span>
                  </span>
                </>
              ) : null}
            </div>

            <h3 className="font-display text-xl lg:text-2xl font-bold tracking-tight text-foreground leading-snug group-hover/card:text-primary transition-colors">
              <button
                type="button"
                onClick={onSelect}
                className="gallery-card-trigger text-left cursor-pointer"
              >
                {item.title}
              </button>
            </h3>

            <p className="text-sm leading-relaxed text-muted-foreground line-clamp-5">
              {item.caption || "Academic milestone and university memory."}
            </p>
          </div>

          <div className="flex items-center justify-between pt-2 text-xs sm:text-sm font-medium text-primary">
            <span className="inline-flex items-center gap-2 group-hover/card:underline underline-offset-4">
              {item.type === "video" ? (
                <>
                  <Play className="size-4 fill-current" aria-hidden="true" />
                  <span>Watch Video &amp; Full Story</span>
                </>
              ) : (
                <>
                  <Maximize2 className="size-3.5" aria-hidden="true" />
                  <span>Inspect Photo &amp; Story</span>
                </>
              )}
            </span>
            <ArrowUpRight
              className="size-4 transition-transform duration-200 group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5"
              aria-hidden="true"
            />
          </div>
        </div>
      </article>
    </Reveal>
  );
}

/* ─────────────── Editorial Bento Gallery Card (Framed Photo, Crisp Baseline Text) ─────────────── */
function GalleryCardItem({
  item,
  ownerName,
  priority = false,
  isWideOrphan = false,
  onSelect,
}: {
  item: AcademicMediaItem;
  ownerName: string;
  priority?: boolean;
  isWideOrphan?: boolean;
  onSelect: () => void;
}) {
  return (
    <article
      className={cn(
        "gallery-card-interactive group/card gallery-snap-card relative flex h-full w-full flex-col rounded-2xl border-b border-border/70 pb-3.5 transition-colors duration-200 hover:border-primary/60",
        isWideOrphan && "lg:grid lg:grid-cols-12 lg:gap-7 lg:items-stretch lg:pb-0 lg:border-b-0",
      )}
    >
      {/* Crisp framed visual viewport (aspect capped on wide orphan so photos never stretch tall) */}
      <figure
        className={cn(
          "gallery-snap-media relative w-full shrink-0 overflow-hidden rounded-2xl border border-border/70 bg-surface shadow-xs transition-[border-color,box-shadow] duration-200 group-hover/card:border-primary/45 group-hover/card:shadow-soft",
          isWideOrphan
            ? "aspect-[4/3] lg:col-span-7 lg:aspect-[16/9] lg:max-h-[300px]"
            : "aspect-[4/3]",
        )}
      >
        <GalleryMediaVisual item={item} ownerName={ownerName} priority={priority} />
        <GalleryMediaScrim item={item} />
        <figcaption className="sr-only">{resolveGallerySeoCaption(item, ownerName)}</figcaption>
      </figure>

      {/* Open Editorial Body with crisp bottom baseline alignment */}
      <div
        className={cn(
          "flex flex-1 flex-col gap-1.5 pt-3",
          isWideOrphan &&
            "lg:col-span-5 lg:justify-between lg:border-y lg:border-border/70 lg:py-4 lg:pt-4",
        )}
      >
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 font-mono text-[10.5px] text-muted-foreground">
            <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-primary truncate">
              <Tag className="size-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.category || "Moment"}</span>
            </span>
            {item.date ? (
              <span className="text-[11px] text-muted-foreground shrink-0">{item.date}</span>
            ) : null}
          </div>

          <h3 className="font-display text-base sm:text-[17px] font-semibold text-foreground leading-snug line-clamp-2 group-hover/card:text-primary transition-colors">
            <button
              type="button"
              onClick={onSelect}
              className="gallery-card-trigger text-left cursor-pointer"
            >
              {item.title}
            </button>
          </h3>

          <p
            className={cn(
              "text-xs sm:text-[13px] leading-relaxed text-muted-foreground",
              isWideOrphan ? "line-clamp-4" : "line-clamp-2",
            )}
          >
            {item.caption || "Academic milestone and university memory."}
          </p>
        </div>

        <div className="mt-auto pt-2.5 flex items-center justify-between text-xs font-medium text-primary">
          <span className="inline-flex items-center gap-1.5 group-hover/card:underline underline-offset-4">
            {item.type === "video" ? (
              <>
                <Play className="size-3.5 fill-current" aria-hidden="true" />
                <span>Watch Demo &amp; Story</span>
              </>
            ) : (
              <>
                <Maximize2 className="size-3" aria-hidden="true" />
                <span>Read Full Story</span>
              </>
            )}
          </span>
          <ArrowUpRight
            className="size-3.5 text-muted-foreground/80 transition-transform duration-200 group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5 group-hover/card:text-primary"
            aria-hidden="true"
          />
        </div>
      </div>
    </article>
  );
}

/* ─────────────── Phone-First Native CSS Scroll-Snap Carousel ─────────────── */
function MobileGalleryCarousel({
  items,
  ownerName,
  onSelectItem,
}: {
  items: AcademicMediaItem[];
  ownerName: string;
  onSelectItem: (item: AcademicMediaItem) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const rafRef = useRef<number | null>(null);
  const pendingTargetRef = useRef<number | null>(null);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userInteractedRef = useRef(false);

  const [activeIndex, setActiveIndex] = useState(0);
  const [liveStatus, setLiveStatus] = useState("");

  useEffect(() => {
    setActiveIndex(0);
    pendingTargetRef.current = null;
    if (trackRef.current) {
      trackRef.current.scrollLeft = 0;
    }
  }, [items]);

  const measureNearestIndex = useCallback(() => {
    const track = trackRef.current;
    if (!track) return 0;
    const trackCenter = track.scrollLeft + track.clientWidth / 2;
    let bestIdx = 0;
    let bestDist = Infinity;

    slideRefs.current.forEach((slide, idx) => {
      if (!slide) return;
      const slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
      const dist = Math.abs(slideCenter - trackCenter);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });

    return bestIdx;
  }, []);

  const handleSettled = useCallback(() => {
    const settledIdx = pendingTargetRef.current ?? measureNearestIndex();
    pendingTargetRef.current = null;
    setActiveIndex(settledIdx);
    if (userInteractedRef.current && items[settledIdx]) {
      setLiveStatus(`Slide ${settledIdx + 1} of ${items.length}: ${items[settledIdx].title}`);
    }
  }, [items, measureNearestIndex]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const supportsScrollEnd = "onscrollend" in window;

    const onScroll = () => {
      userInteractedRef.current = true;
      if (pendingTargetRef.current === null && rafRef.current === null) {
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = null;
          const idx = measureNearestIndex();
          setActiveIndex((prev) => (prev === idx ? prev : idx));
        });
      }

      if (!supportsScrollEnd) {
        if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
        settleTimerRef.current = setTimeout(handleSettled, 130);
      }
    };

    track.addEventListener("scroll", onScroll, { passive: true });
    if (supportsScrollEnd) {
      track.addEventListener("scrollend", handleSettled, { passive: true });
    }

    return () => {
      track.removeEventListener("scroll", onScroll);
      if (supportsScrollEnd) {
        track.removeEventListener("scrollend", handleSettled);
      }
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    };
  }, [handleSettled, measureNearestIndex]);

  const scrollToSlide = (targetIdx: number) => {
    const track = trackRef.current;
    const slide = slideRefs.current[targetIdx];
    if (!track || !slide) return;

    userInteractedRef.current = true;
    pendingTargetRef.current = targetIdx;
    setActiveIndex(targetIdx);

    const slideCenterOffset = slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2;
    track.scrollTo({ left: Math.max(0, slideCenterOffset) });
  };

  const handleStep = (delta: -1 | 1) => {
    if (items.length <= 1) return;
    const base = pendingTargetRef.current ?? activeIndex;
    const nextIdx = (base + delta + items.length) % items.length;
    scrollToSlide(nextIdx);
  };

  if (items.length <= 1) {
    return items[0] ? (
      <div className="md:hidden">
        <GalleryCardItem
          item={items[0]}
          ownerName={ownerName}
          priority
          onSelect={() => onSelectItem(items[0]!)}
        />
      </div>
    ) : null;
  }

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Campus moments and highlights"
      className="md:hidden space-y-3"
    >
      {/* Top Bar: Slide Counter & Prev/Next Touch Buttons */}
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs text-muted-foreground">
          Moment <span className="font-semibold text-foreground">{activeIndex + 1}</span> /{" "}
          {items.length}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleStep(-1)}
            aria-label="Previous slide"
            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-full border border-border bg-card text-foreground hover:border-primary/45 transition-colors cursor-pointer touch-manipulation"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => handleStep(1)}
            aria-label="Next slide"
            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-full border border-border bg-card text-foreground hover:border-primary/45 transition-colors cursor-pointer touch-manipulation"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Native CSS Scroll-Snap Track */}
      <div
        ref={trackRef}
        tabIndex={0}
        role="group"
        aria-label="Gallery slides"
        className="gallery-snap-track flex items-stretch gap-4 overflow-x-auto snap-x snap-mandatory -mx-4 px-4 pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 rounded-xl"
      >
        {items.map((item, idx) => (
          <div
            key={item.id || `${item.title}-${idx}`}
            ref={(el) => {
              slideRefs.current[idx] = el;
            }}
            role="group"
            aria-roledescription="slide"
            aria-label={`${idx + 1} of ${items.length}`}
            className="gallery-snap-slide w-[86vw] max-w-[390px] shrink-0 snap-center flex"
          >
            <GalleryCardItem
              item={item}
              ownerName={ownerName}
              priority={idx < 2}
              onSelect={() => onSelectItem(item)}
            />
          </div>
        ))}
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {liveStatus}
      </p>

      {/* Accessible Marker Dots */}
      <nav aria-label="Choose a slide" className="flex items-center justify-center gap-1 pt-1">
        {items.map((item, idx) => {
          const isCurrent = idx === activeIndex;
          return (
            <button
              key={item.id || idx}
              type="button"
              onClick={() => scrollToSlide(idx)}
              aria-label={`Go to slide ${idx + 1}: ${item.title}`}
              aria-current={isCurrent ? "true" : undefined}
              className="inline-flex min-h-6 min-w-6 items-center justify-center p-1 cursor-pointer touch-manipulation rounded-full"
            >
              <span
                className={cn(
                  "h-2 rounded-full transition-[width,background-color] duration-200",
                  isCurrent ? "w-6 bg-primary" : "w-2 bg-border-strong",
                )}
              />
            </button>
          );
        })}
      </nav>
    </div>
  );
}

/* ─────────────── Cinema Lightbox Body (Re-keyed per item for clean zoom reset) ─────────────── */
function GalleryModalContent({
  activeItem,
  ownerName,
  items,
  currentIndex,
  onClose,
  onSelect,
  onPrev,
  onNext,
}: {
  activeItem: AcademicMediaItem;
  ownerName: string;
  items: AcademicMediaItem[];
  currentIndex: number;
  onClose: () => void;
  onSelect: (item: AcademicMediaItem) => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const [isZoomed, setIsZoomed] = useState(false);
  const [failedModalSrc, setFailedModalSrc] = useState<string | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const activeThumbRef = useRef<HTMLButtonElement | null>(null);
  const seoPhotoSrc = resolveGalleryPublicImageUrl(activeItem, ownerName);
  const modalPhotoSrc =
    failedModalSrc && seoPhotoSrc === failedModalSrc && activeItem.url
      ? activeItem.url
      : seoPhotoSrc || activeItem.url;
  const resolvedAlt = resolveGalleryAltText(activeItem, ownerName);

  useEffect(() => {
    activeThumbRef.current?.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [activeItem.id]);

  return (
    <div
      className="flex max-h-[90dvh] flex-col"
      onTouchStart={(e) => {
        if (isZoomed) return;
        touchStartXRef.current = e.changedTouches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (isZoomed) return;
        const startX = touchStartXRef.current;
        const endX = e.changedTouches[0]?.clientX;
        touchStartXRef.current = null;
        if (startX == null || endX == null || items.length <= 1) return;
        const delta = endX - startX;
        if (delta > 50) onPrev();
        else if (delta < -50) onNext();
      }}
    >
      {/* Mobile sheet indicator */}
      <div className="flex justify-center pt-2.5 sm:hidden shrink-0" aria-hidden="true">
        <span className="h-1 w-10 rounded-full bg-white/25" />
      </div>

      {/* Modal Header */}
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 sm:px-5 py-3.5 bg-zinc-900/85 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-primary/20 text-primary px-2.5 py-1 text-xs font-semibold border border-primary/30 shrink-0">
            {activeItem.type === "video" ? (
              <>
                <Video className="size-3.5" aria-hidden="true" />
                <span>Video</span>
              </>
            ) : (
              <>
                <Camera className="size-3.5" aria-hidden="true" />
                <span>Photo</span>
              </>
            )}
          </span>

          {items.length > 1 && currentIndex >= 0 ? (
            <span className="font-mono text-[11px] text-zinc-400 shrink-0">
              {currentIndex + 1}/{items.length}
            </span>
          ) : null}

          <h2
            id="gallery-modal-title"
            className="font-display font-semibold text-sm sm:text-base text-zinc-100 truncate"
          >
            {activeItem.title}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {activeItem.type === "image" && activeItem.url ? (
            <button
              type="button"
              onClick={() => setIsZoomed((prev) => !prev)}
              aria-pressed={isZoomed}
              aria-label={isZoomed ? "Reset zoom to fit screen" : "Zoom in on photo"}
              title={isZoomed ? "Reset zoom (1x)" : "Zoom in (2x)"}
              className={cn(
                "inline-flex size-9 items-center justify-center rounded-lg border transition-colors cursor-pointer",
                isZoomed
                  ? "bg-primary/20 border-primary/45 text-primary"
                  : "bg-zinc-800 border-transparent hover:bg-zinc-700 text-zinc-300 hover:text-white",
              )}
            >
              {isZoomed ? (
                <ZoomOut className="size-4" aria-hidden="true" />
              ) : (
                <ZoomIn className="size-4" aria-hidden="true" />
              )}
            </button>
          ) : null}

          {activeItem.url ? (
            <a
              href={activeItem.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex size-9 items-center justify-center rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors cursor-pointer"
              aria-label="Open original media in new tab"
              title="Open original media"
            >
              <ExternalLink className="size-4" aria-hidden="true" />
            </a>
          ) : null}

          <button
            type="button"
            onClick={onClose}
            className="inline-flex size-9 items-center justify-center rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors cursor-pointer"
            aria-label="Close media viewer"
            title="Close (ESC)"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Main Media Stage */}
      <div className="relative bg-black shrink-0">
        <div
          key={activeItem.id}
          className={cn(
            "gallery-stage-fade relative flex min-h-[240px]",
            isZoomed
              ? "max-h-[52dvh] sm:max-h-[58dvh] overflow-auto items-start justify-start p-3 sm:p-4 cursor-zoom-out"
              : "max-h-[48dvh] sm:max-h-[54dvh] items-center justify-center overflow-hidden",
          )}
        >
          {activeItem.type === "video" ? (
            extractYouTubeId(activeItem.url) ? (
              <iframe
                key={activeItem.id}
                src={buildYouTubeEmbedUrl(activeItem.url)}
                title={activeItem.title}
                className="w-full aspect-video max-h-[48dvh] sm:max-h-[54dvh] border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <video
                key={activeItem.id}
                src={activeItem.url}
                poster={activeItem.thumbnailUrl || undefined}
                controls
                autoPlay
                playsInline
                className="max-h-[48dvh] sm:max-h-[54dvh] max-w-full object-contain"
              >
                Your browser does not support HTML5 video playback.
              </video>
            )
          ) : (
            <button
              type="button"
              onClick={() => setIsZoomed((prev) => !prev)}
              aria-label={isZoomed ? "Reset photo zoom" : "Zoom photo to inspect details"}
              className={cn(
                "block focus-visible:outline-2 focus-visible:outline-primary",
                isZoomed
                  ? "w-[170%] sm:w-[145%] max-w-none cursor-zoom-out mx-auto"
                  : "max-h-[48dvh] sm:max-h-[54dvh] max-w-full cursor-zoom-in",
              )}
            >
              <img
                src={modalPhotoSrc}
                alt={resolvedAlt}
                onError={() => {
                  if (
                    seoPhotoSrc &&
                    modalPhotoSrc === seoPhotoSrc &&
                    activeItem.url !== seoPhotoSrc
                  ) {
                    setFailedModalSrc(seoPhotoSrc);
                  }
                }}
                className={cn(
                  "select-none",
                  isZoomed
                    ? "w-full h-auto"
                    : "max-h-[48dvh] sm:max-h-[54dvh] w-auto object-contain",
                )}
              />
            </button>
          )}
        </div>

        {/* Prev / Next Navigation Buttons */}
        {items.length > 1 && !isZoomed ? (
          <>
            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous item"
              className="absolute left-3 top-1/2 -translate-y-1/2 hidden sm:flex size-10 items-center justify-center rounded-full bg-black/65 hover:bg-black/90 text-white border border-white/20 transition-colors cursor-pointer"
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label="Next item"
              className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:flex size-10 items-center justify-center rounded-full bg-black/65 hover:bg-black/90 text-white border border-white/20 transition-colors cursor-pointer"
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
          </>
        ) : null}

        {/* Interactive Thumbnail Filmstrip Rail */}
        {items.length > 1 ? (
          <div className="border-t border-white/10 bg-zinc-950/95 px-3 sm:px-4 py-2.5">
            <div
              role="tablist"
              aria-label="Jump to gallery moment"
              className="gallery-snap-track flex items-center gap-2 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {items.map((thumb, idx) => {
                const isCurrent = thumb.id === activeItem.id;
                const thumbSrc =
                  resolveGalleryPublicImageUrl(thumb, ownerName) ||
                  resolveRawGalleryPosterUrl(thumb);
                return (
                  <button
                    key={thumb.id || `${thumb.title}-${idx}`}
                    ref={isCurrent ? activeThumbRef : undefined}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    aria-label={`View moment ${idx + 1}: ${thumb.title}`}
                    onClick={() => onSelect(thumb)}
                    className={cn(
                      "relative h-10 w-14 sm:h-11 sm:w-16 shrink-0 overflow-hidden rounded-lg border transition-[opacity,border-color,box-shadow] duration-200 cursor-pointer",
                      isCurrent
                        ? "border-primary ring-2 ring-primary/45 opacity-100"
                        : "border-white/15 opacity-50 hover:opacity-85",
                    )}
                  >
                    {thumbSrc ? (
                      <img
                        src={thumbSrc}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover object-[50%_15%]"
                      />
                    ) : (
                      <div className="size-full flex items-center justify-center bg-zinc-900 text-zinc-400">
                        <Video className="size-4" aria-hidden="true" />
                      </div>
                    )}
                    {thumb.type === "video" ? (
                      <span
                        className="pointer-events-none absolute bottom-1 right-1 flex size-4 items-center justify-center rounded-full bg-black/75 text-white"
                        aria-hidden="true"
                      >
                        <Play className="size-2.5 fill-current translate-x-[0.5px]" />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>

      {/* Story Context Footer */}
      <div className="border-t border-white/10 p-4 sm:p-5 bg-zinc-900/95 space-y-2.5 overflow-y-auto shrink-0 max-h-[24dvh]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {activeItem.category ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-zinc-800 border border-zinc-700 px-2.5 py-0.5 text-xs font-mono text-zinc-200">
                <Tag className="size-3 text-primary" aria-hidden="true" />
                <span>{activeItem.category}</span>
              </span>
            ) : null}
            {activeItem.date ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-zinc-800 border border-zinc-700 px-2.5 py-0.5 text-xs font-mono text-zinc-200">
                <Calendar className="size-3 text-primary" aria-hidden="true" />
                <span>{activeItem.date}</span>
              </span>
            ) : null}
          </div>

          {items.length > 1 ? (
            <div className="flex sm:hidden items-center gap-2">
              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous item"
                className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-white/15 bg-zinc-800 text-white"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label="Next item"
                className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-white/15 bg-zinc-800 text-white"
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>

        <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
          {activeItem.caption || "Academic milestone and university memory."}
        </p>
      </div>
    </div>
  );
}

/* ─────────────── Native Top-Layer Gallery Lightbox & Video Dialog ─────────────── */
function GalleryMediaDialog({
  activeItem,
  ownerName,
  items,
  onClose,
  onSelect,
  onPrev,
  onNext,
}: {
  activeItem: AcademicMediaItem | null;
  ownerName: string;
  items: AcademicMediaItem[];
  onClose: () => void;
  onSelect: (item: AcademicMediaItem) => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const currentIndex = activeItem ? items.findIndex((i) => i.id === activeItem.id) : -1;

  useEffect(() => {
    if (!activeItem || items.length <= 1) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") {
        onNext();
      } else if (event.key === "ArrowLeft") {
        onPrev();
      } else if (event.key === "Home") {
        const first = items[0];
        if (first) onSelect(first);
      } else if (event.key === "End") {
        const last = items[items.length - 1];
        if (last) onSelect(last);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [activeItem, items, onNext, onPrev, onSelect]);

  return (
    <ModalDialog
      open={Boolean(activeItem)}
      onClose={onClose}
      labelledBy="gallery-modal-title"
      className="max-w-5xl bg-zinc-950 text-white border-white/15"
    >
      {activeItem ? (
        <GalleryModalContent
          key={activeItem.id}
          activeItem={activeItem}
          ownerName={ownerName}
          items={items}
          currentIndex={currentIndex}
          onClose={onClose}
          onSelect={onSelect}
          onPrev={onPrev}
          onNext={onNext}
        />
      ) : null}
    </ModalDialog>
  );
}

/* ─────────────── Main Campus Gallery Section ─────────────── */
export function AcademicGallery() {
  const { data } = usePortfolio();
  const ownerName = normalizeSeoOwnerName(data.personalInfo?.name);
  const galleryItems: AcademicMediaItem[] = useMemo<AcademicMediaItem[]>(
    () => data.academicGallery || [],
    [data.academicGallery],
  );

  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [showAllDesktop, setShowAllDesktop] = useState(false);
  const [activeItem, setActiveItem] = useState<AcademicMediaItem | null>(null);

  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          galleryItems
            .map((item) => item.category?.trim())
            .filter((cat): cat is string => Boolean(cat && cat.length > 0)),
        ),
      ),
    [galleryItems],
  );

  const filteredItems = useMemo(() => {
    return galleryItems.filter((item) => {
      if (selectedCategory === "all") return true;
      if (selectedCategory === "photos") return item.type === "image";
      if (selectedCategory === "videos") return item.type === "video";
      return item.category?.toLowerCase() === selectedCategory.toLowerCase();
    });
  }, [galleryItems, selectedCategory]);

  // Promote featured spotlight item cleanly on desktop when showing >= 2 items in All tab
  const spotlightItem = useMemo(() => {
    if (selectedCategory !== "all" || filteredItems.length < 2) return null;
    return filteredItems.find((item) => item.featured) || filteredItems[0] || null;
  }, [filteredItems, selectedCategory]);

  const desktopGridItems = useMemo(() => {
    if (!spotlightItem) return filteredItems;
    return filteredItems.filter((item) => item.id !== spotlightItem.id);
  }, [filteredItems, spotlightItem]);

  const hasDesktopOverflow = desktopGridItems.length > MAX_DESKTOP_GRID_INITIAL;
  const visibleDesktopGridItems = showAllDesktop
    ? desktopGridItems
    : desktopGridItems.slice(0, MAX_DESKTOP_GRID_INITIAL);

  // Order mobile carousel items with spotlight item first for seamless parity
  const orderedMobileItems = useMemo(() => {
    if (!spotlightItem) return filteredItems;
    return [spotlightItem, ...desktopGridItems];
  }, [desktopGridItems, filteredItems, spotlightItem]);

  const handleNext = useCallback(() => {
    if (!activeItem || filteredItems.length <= 1) return;
    const idx = filteredItems.findIndex((i) => i.id === activeItem.id);
    const next = filteredItems[(idx + 1) % filteredItems.length];
    if (next) setActiveItem(next);
  }, [activeItem, filteredItems]);

  const handlePrev = useCallback(() => {
    if (!activeItem || filteredItems.length <= 1) return;
    const idx = filteredItems.findIndex((i) => i.id === activeItem.id);
    const prev = filteredItems[(idx - 1 + filteredItems.length) % filteredItems.length];
    if (prev) setActiveItem(prev);
  }, [activeItem, filteredItems]);

  if (!galleryItems || galleryItems.length === 0) {
    return null;
  }

  const galleryHeader = {
    eyebrow: data.sectionHeaders?.gallery?.eyebrow || DEFAULT_SECTION_HEADERS.gallery.eyebrow,
    title: data.sectionHeaders?.gallery?.title || DEFAULT_SECTION_HEADERS.gallery.title,
    description:
      data.sectionHeaders?.gallery?.description || DEFAULT_SECTION_HEADERS.gallery.description,
  };

  return (
    <Section id="gallery">
      <SectionHeading
        eyebrow={galleryHeader.eyebrow}
        title={galleryHeader.title}
        description={galleryHeader.description}
      />

      <div className="mt-6 sm:mt-7 space-y-5 sm:space-y-6">
        {/* Category Filter Strip */}
        <div className="border-b border-border/80">
          <div
            role="tablist"
            aria-label="Filter gallery media"
            className="skills-edge-mask flex items-center gap-1 overflow-x-auto flex-nowrap sm:flex-wrap pb-0.5 pt-0.5 touch-pan-x [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-4 px-4 sm:mx-0 sm:px-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === "all"}
              onClick={() => {
                setSelectedCategory("all");
                setShowAllDesktop(false);
              }}
              className={cn(
                "relative inline-flex min-h-9 items-center gap-1.5 px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap",
                selectedCategory === "all"
                  ? "text-foreground font-semibold after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Layers className="size-3.5 text-primary/80" aria-hidden="true" />
              <span>All Media</span>
              <span className="text-[10px] text-muted-foreground/75">{galleryItems.length}</span>
            </button>

            {galleryItems.some((i) => i.type === "image") ? (
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === "photos"}
                onClick={() => {
                  setSelectedCategory("photos");
                  setShowAllDesktop(false);
                }}
                className={cn(
                  "relative inline-flex min-h-9 items-center gap-1.5 px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap",
                  selectedCategory === "photos"
                    ? "text-foreground font-semibold after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Camera className="size-3.5 text-primary/80" aria-hidden="true" />
                <span>Photos</span>
                <span className="text-[10px] text-muted-foreground/75">
                  {galleryItems.filter((i) => i.type === "image").length}
                </span>
              </button>
            ) : null}

            {galleryItems.some((i) => i.type === "video") ? (
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === "videos"}
                onClick={() => {
                  setSelectedCategory("videos");
                  setShowAllDesktop(false);
                }}
                className={cn(
                  "relative inline-flex min-h-9 items-center gap-1.5 px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap",
                  selectedCategory === "videos"
                    ? "text-foreground font-semibold after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Video className="size-3.5 text-primary/80" aria-hidden="true" />
                <span>Videos</span>
                <span className="text-[10px] text-muted-foreground/75">
                  {galleryItems.filter((i) => i.type === "video").length}
                </span>
              </button>
            ) : null}

            {categories.map((cat) => {
              const count = galleryItems.filter(
                (i) => i.category?.toLowerCase() === cat.toLowerCase(),
              ).length;
              const active = selectedCategory === cat.toLowerCase();
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSelectedCategory(cat.toLowerCase());
                    setShowAllDesktop(false);
                  }}
                  className={cn(
                    "relative inline-flex min-h-9 items-center gap-1.5 px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap",
                    active
                      ? "text-foreground font-semibold after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Tag className="size-3 text-primary/80" aria-hidden="true" />
                  <span>{cat}</span>
                  <span className="text-[10px] text-muted-foreground/75">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile (< 768px): Native CSS Scroll-Snap Carousel */}
        <MobileGalleryCarousel
          items={orderedMobileItems}
          ownerName={ownerName}
          onSelectItem={(item) => setActiveItem(item)}
        />

        {/* Desktop & Tablet (768px+): Curated Spotlight Hero + Open Editorial Grid */}
        <div className="hidden md:block space-y-7 lg:space-y-8">
          {spotlightItem ? (
            <GallerySpotlightCard
              item={spotlightItem}
              ownerName={ownerName}
              onSelect={() => setActiveItem(spotlightItem)}
            />
          ) : null}

          {visibleDesktopGridItems.length > 0 ? (
            <div className="grid gap-x-5 lg:gap-x-6 gap-y-6 lg:gap-y-7 md:grid-cols-2 lg:grid-cols-6 items-stretch">
              {visibleDesktopGridItems.map((item, idx) => {
                const isWideOrphan =
                  visibleDesktopGridItems.length > 1 &&
                  visibleDesktopGridItems.length % 3 === 1 &&
                  idx === visibleDesktopGridItems.length - 1;
                return (
                  <Reveal
                    key={item.id || `${item.title}-${idx}`}
                    delay={Math.min(idx, 5) * 45}
                    className={cn(
                      "h-full",
                      getGalleryBentoSpanClass(idx, visibleDesktopGridItems.length),
                    )}
                  >
                    <GalleryCardItem
                      item={item}
                      ownerName={ownerName}
                      priority={idx < 3}
                      isWideOrphan={isWideOrphan}
                      onSelect={() => setActiveItem(item)}
                    />
                  </Reveal>
                );
              })}
            </div>
          ) : null}

          {hasDesktopOverflow ? (
            <div className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={() => {
                  if (showAllDesktop) {
                    setShowAllDesktop(false);
                    scrollToId("gallery");
                  } else {
                    setShowAllDesktop(true);
                  }
                }}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border-strong bg-card px-5 py-2 text-xs sm:text-sm font-medium text-foreground shadow-2xs hover:border-primary/45 hover:bg-secondary transition-colors cursor-pointer"
              >
                {showAllDesktop ? (
                  <>
                    <ChevronUp className="size-4 text-primary" aria-hidden="true" />
                    <span>Show Fewer Moments</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="size-4 text-primary" aria-hidden="true" />
                    <span>View All {filteredItems.length} Moments</span>
                  </>
                )}
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <GalleryMediaDialog
        activeItem={activeItem}
        ownerName={ownerName}
        items={filteredItems}
        onClose={() => setActiveItem(null)}
        onSelect={(item) => setActiveItem(item)}
        onPrev={handlePrev}
        onNext={handleNext}
      />
    </Section>
  );
}
