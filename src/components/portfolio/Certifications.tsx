import { useMemo, useRef, useState } from "react";
import {
  Award,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Eye,
  FileCheck,
  Trophy,
  X,
} from "lucide-react";

import { ModalDialog } from "@/components/common/ModalDialog";
import { usePortfolio } from "@/context/PortfolioContext";
import { useScrollEdgeFade } from "@/hooks/useScrollEdgeFade";
import { DEFAULT_SECTION_HEADERS, type Certification } from "@/data/profile";
import { scrollToId } from "@/lib/scroll";
import { cn } from "@/lib/utils";
import { Reveal } from "./Reveal";
import { Section, SectionHeading } from "./Section";

const MAX_VISIBLE_INITIAL = 6;
const MAX_ROW_SKILLS = 4;

function isPdfDocument(url: string): boolean {
  return /\.pdf($|[?#])/i.test(url);
}

function CertificationPreviewDialog({
  certification,
  onClose,
}: {
  certification: Certification | null;
  onClose: () => void;
}) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const url = certification?.certificateUrl?.trim() || "";
  const isPdf = Boolean(url && isPdfDocument(url));

  return (
    <ModalDialog
      open={Boolean(certification)}
      onClose={onClose}
      labelledBy="cert-preview-dialog-title"
      bodyScrollRef={bodyRef}
      className="max-w-3xl"
    >
      {certification ? (
        <div className="flex max-h-[90dvh] flex-col">
          {/* Mobile bottom-sheet handle */}
          <div className="flex justify-center pt-2.5 sm:hidden shrink-0" aria-hidden="true">
            <span className="h-1 w-10 rounded-full bg-border-strong" />
          </div>

          {/* Sticky Modal Header */}
          <div className="flex items-start justify-between gap-3 border-b border-border/80 bg-surface/50 px-5 py-4 shrink-0">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
                <span className="font-semibold text-primary">
                  {certification.category || "Certification"}
                </span>
                <span>&bull;</span>
                <span>{certification.period}</span>
                {certification.featured ? (
                  <>
                    <span>&bull;</span>
                    <span className="inline-flex items-center rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">
                      Featured
                    </span>
                  </>
                ) : null}
              </div>
              <h2
                id="cert-preview-dialog-title"
                className="mt-1 font-display text-base sm:text-xl font-bold tracking-tight text-foreground"
              >
                {certification.title}
              </h2>
              <p className="text-xs font-mono text-primary mt-0.5">{certification.org}</p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close certificate preview"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:border-border-strong hover:text-foreground transition-colors cursor-pointer"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          {/* Scrollable Preview Body */}
          <div ref={bodyRef} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {url ? (
              isPdf ? (
                <div className="space-y-2">
                  <div className="overflow-hidden rounded-xl border border-border bg-surface">
                    <iframe
                      src={`${url}#view=FitH`}
                      title={`${certification.title} Certificate PDF`}
                      className="h-[52dvh] sm:h-[60dvh] w-full bg-white"
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground font-mono text-center sm:text-left">
                    Mobile browsers that restrict inline PDFs can use &ldquo;Open File&rdquo; or
                    &ldquo;Download&rdquo; below.
                  </p>
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-border bg-surface p-2 flex items-center justify-center">
                  <img
                    src={url}
                    alt={`${certification.title} certificate`}
                    className="max-h-[58dvh] w-auto max-w-full rounded-lg object-contain"
                  />
                </div>
              )
            ) : null}

            <div className="pt-3 border-t border-border/65 space-y-2.5">
              <p className="text-xs sm:text-sm leading-relaxed text-muted-foreground">
                {certification.detail}
              </p>
              {certification.skills?.length > 0 ? (
                <p className="font-mono text-[11.5px] text-muted-foreground/90">
                  {certification.skills.join(" · ")}
                </p>
              ) : null}
            </div>
          </div>

          {/* Sticky Action Footer */}
          {url ? (
            <div className="border-t border-border/80 bg-surface/60 px-5 py-3.5 flex flex-col sm:flex-row gap-2.5 shrink-0">
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary-premium flex-1 inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-medium cursor-pointer"
              >
                <ExternalLink className="size-4 text-primary shrink-0" aria-hidden="true" />
                <span>Open Full File</span>
              </a>
              <a
                href={url}
                download
                className="btn-primary-premium flex-1 inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                <Download className="size-4 shrink-0" aria-hidden="true" />
                <span>Download Certificate</span>
              </a>
            </div>
          ) : null}
        </div>
      ) : null}
    </ModalDialog>
  );
}

export function Certifications() {
  const { data } = usePortfolio();
  const certifications = useMemo(() => data.certifications || [], [data.certifications]);

  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [showAll, setShowAll] = useState(false);
  const [previewCert, setPreviewCert] = useState<Certification | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tabsScrollRef = useScrollEdgeFade<HTMLDivElement>();

  const handleSelectCategory = (category: string, tabIndex: number) => {
    setSelectedCategory(category);
    setShowAll(false);
    tabRefs.current[tabIndex]?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "nearest",
    });
  };

  const certHeader = {
    eyebrow:
      data.sectionHeaders?.certifications?.eyebrow ||
      DEFAULT_SECTION_HEADERS.certifications.eyebrow,
    title:
      data.sectionHeaders?.certifications?.title || DEFAULT_SECTION_HEADERS.certifications.title,
    description:
      data.sectionHeaders?.certifications?.description ||
      DEFAULT_SECTION_HEADERS.certifications.description,
  };

  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          certifications
            .map((c) => c.category?.trim())
            .filter((cat): cat is string => Boolean(cat && cat.length > 0)),
        ),
      ),
    [certifications],
  );

  const filteredCerts = useMemo(() => {
    if (selectedCategory === "all") return certifications;
    return certifications.filter(
      (c) => (c.category?.trim() || "").toLowerCase() === selectedCategory.toLowerCase(),
    );
  }, [certifications, selectedCategory]);

  const hasOverflow = filteredCerts.length > MAX_VISIBLE_INITIAL;
  const visibleCerts = showAll ? filteredCerts : filteredCerts.slice(0, MAX_VISIBLE_INITIAL);

  return (
    <Section id="certifications">
      <SectionHeading
        eyebrow={certHeader.eyebrow}
        title={certHeader.title}
        description={certHeader.description}
      />

      {/* Underline Category Filter Strip (matches Skills & Projects) */}
      {(categories.length >= 2 || certifications.length > 3) && (
        <div className="mt-5 sm:mt-6 border-b border-border/80">
          <div
            ref={tabsScrollRef}
            className="skills-edge-mask overflow-x-auto py-0.5 touch-pan-x [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <div
              role="tablist"
              aria-label="Filter certificates by category"
              className="inline-flex min-w-max items-center gap-1 pr-6 md:pr-0"
            >
              <button
                ref={(el) => {
                  tabRefs.current[0] = el;
                }}
                type="button"
                role="tab"
                aria-selected={selectedCategory === "all"}
                onClick={() => handleSelectCategory("all", 0)}
                className={cn(
                  "relative inline-flex min-h-9 items-center gap-1.5 px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap",
                  selectedCategory === "all"
                    ? "text-foreground font-semibold after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span>All Credentials</span>
                <span className="text-[10px] text-muted-foreground/75">
                  {certifications.length}
                </span>
              </button>

              {categories.map((cat, idx) => {
                const tabIndex = idx + 1;
                const count = certifications.filter(
                  (c) => (c.category?.trim() || "").toLowerCase() === cat.toLowerCase(),
                ).length;
                const active = selectedCategory.toLowerCase() === cat.toLowerCase();
                return (
                  <button
                    key={cat}
                    ref={(el) => {
                      tabRefs.current[tabIndex] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectCategory(cat, tabIndex)}
                    className={cn(
                      "relative inline-flex min-h-9 items-center gap-1.5 px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap",
                      active
                        ? "text-foreground font-semibold after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span>{cat}</span>
                    <span className="text-[10px] text-muted-foreground/75">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Clean Single-Column Credential Ledger (Calm, Aligned, Zero Clutter) */}
      <ul className="mt-5 divide-y divide-border/70 border-y border-border/70">
        {visibleCerts.map((cert, index) => {
          const skills = cert.skills || [];
          const displayedSkills = skills.slice(0, MAX_ROW_SKILLS);
          const overflowCount = Math.max(0, skills.length - MAX_ROW_SKILLS);

          return (
            <li key={`${cert.title}-${cert.period}-${index}`}>
              <Reveal
                delay={Math.min(index, 5) * 40}
                className="group grid grid-cols-1 md:grid-cols-[120px_minmax(0,1fr)_auto] gap-2.5 md:gap-6 items-start md:items-center py-4 sm:py-5 transition-colors duration-200 hover:bg-surface/45 dark:hover:bg-surface/25 md:-mx-3 md:px-3 md:rounded-xl"
              >
                {/* Column 1: Icon + Date (compact horizontal meta row on mobile, clean fixed rail on desktop) */}
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full",
                      cert.featured
                        ? "bg-primary/14 text-primary"
                        : "bg-surface/90 dark:bg-surface/60 text-muted-foreground group-hover:text-primary transition-colors",
                    )}
                  >
                    {cert.featured ? (
                      <Trophy className="size-3.5" aria-hidden="true" />
                    ) : (
                      <Award className="size-3.5" aria-hidden="true" />
                    )}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground whitespace-nowrap">
                    {cert.period}
                  </span>
                  {cert.category ? (
                    <span className="md:hidden font-mono text-[10.5px] text-primary/90 truncate ml-auto">
                      {cert.category}
                    </span>
                  ) : null}
                </div>

                {/* Column 2: Title, Issuer + Concise Detail, Quiet Skill Metadata */}
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                    <h3 className="font-display text-base sm:text-[17px] font-semibold text-foreground leading-snug">
                      {cert.certificateUrl ? (
                        <button
                          type="button"
                          onClick={() => setPreviewCert(cert)}
                          className="text-left group-hover:text-primary transition-colors cursor-pointer"
                        >
                          {cert.title}
                        </button>
                      ) : (
                        cert.title
                      )}
                    </h3>

                    {cert.category ? (
                      <span className="hidden md:inline font-mono text-[11px] text-muted-foreground">
                        &middot; {cert.category}
                      </span>
                    ) : null}

                    {cert.featured ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[10.5px] font-medium text-primary">
                        <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
                        <span>Featured</span>
                      </span>
                    ) : null}
                  </div>

                  <p className="text-xs sm:text-[13px] leading-relaxed text-muted-foreground line-clamp-2 md:line-clamp-1">
                    <span className="font-medium text-foreground/85">{cert.org}</span>
                    {cert.detail ? (
                      <>
                        <span className="mx-1.5 opacity-40">&mdash;</span>
                        <span>{cert.detail}</span>
                      </>
                    ) : null}
                  </p>

                  {displayedSkills.length > 0 ? (
                    <p className="font-mono text-[11px] text-muted-foreground/80">
                      {displayedSkills.join(" · ")}
                      {overflowCount > 0 ? (
                        <span className="text-primary"> · +{overflowCount}</span>
                      ) : null}
                    </p>
                  ) : null}
                </div>

                {/* Column 3: Straight Right-Aligned Actions */}
                <div className="flex items-center gap-2 pt-1 md:pt-0 shrink-0">
                  {cert.certificateUrl ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setPreviewCert(cert)}
                        className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1.5 text-xs font-medium text-primary transition-[background-color,border-color,transform] duration-200 hover:border-primary/35 hover:bg-primary/18 active:scale-[0.98] cursor-pointer whitespace-nowrap"
                      >
                        <Eye className="size-3.5 shrink-0" aria-hidden="true" />
                        <span>Preview</span>
                      </button>

                      <a
                        href={cert.certificateUrl}
                        download
                        className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary/80 hover:text-foreground transition-colors active:scale-[0.98] cursor-pointer"
                        aria-label={`Download ${cert.title} certificate`}
                        title="Download Certificate"
                      >
                        <Download className="size-3.5" aria-hidden="true" />
                      </a>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
                      <FileCheck className="size-3.5 text-primary" aria-hidden="true" />
                      <span>Verified</span>
                    </span>
                  )}
                </div>
              </Reveal>
            </li>
          );
        })}
      </ul>

      {/* Expand / Collapse All Certificates */}
      {hasOverflow ? (
        <div className="mt-6 sm:mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => {
              if (showAll) {
                setShowAll(false);
                scrollToId("certifications");
              } else {
                setShowAll(true);
              }
            }}
            className="btn-secondary-premium group inline-flex min-h-10 items-center gap-2 rounded-full px-5 py-2 text-xs sm:text-sm font-medium cursor-pointer"
          >
            {showAll ? (
              <>
                <ChevronUp className="size-4 text-primary" aria-hidden="true" />
                <span>Show Fewer Certificates</span>
              </>
            ) : (
              <>
                <ChevronDown className="size-4 text-primary" aria-hidden="true" />
                <span>View All {filteredCerts.length} Certificates</span>
              </>
            )}
          </button>
        </div>
      ) : null}

      <CertificationPreviewDialog
        certification={previewCert}
        onClose={() => setPreviewCert(null)}
      />
    </Section>
  );
}
