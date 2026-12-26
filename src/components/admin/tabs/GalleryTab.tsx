import { useMemo, useState, type ChangeEvent } from "react";
import {
  Camera,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Globe,
  Layers,
  Plus,
  Search,
  Star,
  Tag,
  Trash2,
  Upload,
  Video,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { FileUploader } from "@/components/admin/ui/FileUploader";
import { ImageUploader } from "@/components/admin/ui/ImageUploader";
import { ReorderControls } from "@/components/admin/ui/ReorderControls";
import { SectionHeadingEditor } from "@/components/admin/ui/SectionHeadingEditor";
import type { AcademicMediaItem } from "@/data/profile";
import {
  buildGallerySeoSlug,
  normalizeSeoOwnerName,
  resolveGalleryAltText,
  resolveGalleryCrawlableEntries,
  resolveGalleryPublicImageUrl,
  slugifySeoText,
} from "@/lib/gallery-seo";
import { uploadPortfolioImage, type PortfolioData } from "@/lib/supabase";

const CATEGORY_PRESETS = [
  "Smart India Hackathon",
  "Coding Competition",
  "Tech Fest",
  "Project Demo",
  "Workshop",
  "Campus Life",
];

interface GalleryTabProps {
  data: PortfolioData;
  updateData: (updater: Partial<PortfolioData> | ((prev: PortfolioData) => PortfolioData)) => void;
}

function formatFileTitle(filename: string): string {
  return (
    filename
      .replace(/\.[^/.]+$/, "")
      .replace(/[-_]+/g, " ")
      .replace(/\s+/g, " ")
      .trim() || "Campus Highlight"
  );
}

export function GalleryTab({ data, updateData }: GalleryTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [pendingDeleteIndex, setPendingDeleteIndex] = useState<number | null>(null);
  const [typeFilter, setTypeFilter] = useState<"all" | "image" | "video">("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isBatchUploading, setIsBatchUploading] = useState(false);

  const gallery = useMemo(() => data.academicGallery || [], [data.academicGallery]);
  const ownerName = normalizeSeoOwnerName(data.personalInfo?.name);
  const siteUrl = (data.personalInfo?.siteUrl || "https://gopal-maddheshiya.vercel.app")
    .trim()
    .replace(/\/$/, "");
  const crawlableEntries = useMemo(
    () => resolveGalleryCrawlableEntries(gallery, ownerName, siteUrl),
    [gallery, ownerName, siteUrl],
  );

  const handleAddGalleryItem = (mediaType: "image" | "video") => {
    const newItem: AcademicMediaItem = {
      id: crypto.randomUUID(),
      title: mediaType === "video" ? "New Video Demo / Highlight" : "New Photo / Event Highlight",
      caption: "Details about this milestone, event, problem solved, team members, or context.",
      seoAlt: "",
      type: mediaType,
      url: "",
      thumbnailUrl: "",
      category: mediaType === "video" ? "Project Demo" : "Campus Life",
      date: new Date().getFullYear().toString(),
      featured: false,
    };
    updateData({ academicGallery: [newItem, ...gallery] });
    setTypeFilter("all");
    setExpandedId(newItem.id);
    toast.success(
      mediaType === "video"
        ? "New video card added! Paste YouTube link or upload MP4/WebM."
        : "New photo card added! Upload image and fill context notes.",
    );
  };

  const handleBatchPhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsBatchUploading(true);
    const createdItems: AcademicMediaItem[] = [];
    const currentYear = new Date().getFullYear().toString();

    try {
      toast.info(`Optimizing & uploading ${files.length} photo(s) to Supabase...`);
      for (const file of files) {
        const derivedTitle = formatFileTitle(file.name);
        const res = await uploadPortfolioImage(file, "gallery", {
          fileNamePrefix: slugifySeoText(`${ownerName} ${derivedTitle}`, 64),
        });
        if (res.url) {
          createdItems.push({
            id: crypto.randomUUID(),
            title: derivedTitle,
            caption: "Campus highlight, hackathon milestone, or engineering showcase moment.",
            seoAlt: "",
            type: "image",
            url: res.url,
            thumbnailUrl: "",
            category: "Campus Life",
            date: currentYear,
            featured: false,
          });
        }
      }

      if (createdItems.length > 0) {
        updateData((prev) => ({
          ...prev,
          academicGallery: [...createdItems, ...(prev.academicGallery || [])],
        }));
        setTypeFilter("all");
        setExpandedId(createdItems[0]?.id ?? null);
        toast.success(`Uploaded ${createdItems.length} photo(s)! Update titles/captions anytime.`);
      } else {
        toast.error("No photos could be uploaded. Check storage permissions or connection.");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Batch upload failed";
      toast.error(msg);
    } finally {
      setIsBatchUploading(false);
      e.target.value = "";
    }
  };

  const handleDeleteGalleryItem = (originalIndex: number) => {
    setPendingDeleteIndex(originalIndex);
  };

  const confirmDeleteGalleryItem = () => {
    if (pendingDeleteIndex === null) return;
    const item = gallery[pendingDeleteIndex];
    updateData({ academicGallery: gallery.filter((_, i) => i !== pendingDeleteIndex) });
    if (item && expandedId === item.id) setExpandedId(null);
    toast.info("Media item removed.");
  };

  const handleMoveGalleryItem = (originalIndex: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? originalIndex - 1 : originalIndex + 1;
    if (targetIndex < 0 || targetIndex >= gallery.length) return;
    const itemA = gallery[originalIndex];
    const itemB = gallery[targetIndex];
    if (itemA && itemB) {
      const updated = [...gallery];
      updated[originalIndex] = itemB;
      updated[targetIndex] = itemA;
      updateData({ academicGallery: updated });
    }
  };

  const handleSetSpotlight = (originalIndex: number) => {
    const current = gallery[originalIndex];
    if (!current) return;
    const nextState = !current.featured;
    updateData({
      academicGallery: gallery.map((item, idx) => ({
        ...item,
        featured: idx === originalIndex ? nextState : false,
      })),
    });
    toast.success(nextState ? "Pinned as Gallery Spotlight!" : "Removed Featured Spotlight pin.");
  };

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return gallery
      .map((item, idx) => ({ item, originalIndex: idx }))
      .filter(({ item }) => {
        if (typeFilter !== "all" && item.type !== typeFilter) return false;
        if (!q) return true;
        return (
          item.title?.toLowerCase().includes(q) ||
          item.caption?.toLowerCase().includes(q) ||
          item.seoAlt?.toLowerCase().includes(q) ||
          item.category?.toLowerCase().includes(q) ||
          item.date?.toLowerCase().includes(q)
        );
      });
  }, [gallery, searchQuery, typeFilter]);

  const photoCount = gallery.filter((i) => i.type === "image").length;
  const videoCount = gallery.filter((i) => i.type === "video").length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <SectionHeadingEditor
        sectionKey="gallery"
        sectionLabel="Academic Gallery"
        data={data}
        updateData={updateData}
      />

      {/* Header + Multi-Upload / Quick Add Bar */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-soft space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-foreground flex items-center gap-2.5">
              <Camera className="size-6 text-primary" />
              <span>Academic Media &amp; Gallery ({gallery.length})</span>
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              Batch-upload multiple event photos or add video demos &amp; YouTube showcases. Pin one
              item as the Spotlight hero banner.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <label
              htmlFor="gallery-batch-upload"
              className="col-span-2 sm:col-span-1 min-h-10 sm:min-h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 hover:bg-primary/18 px-3.5 py-2 text-xs font-semibold text-primary transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="size-3.5 shrink-0" />
              <span>{isBatchUploading ? "Uploading Photos..." : "Upload Multiple Photos"}</span>
              <input
                id="gallery-batch-upload"
                name="gallery-batch-upload"
                type="file"
                accept="image/*"
                multiple
                disabled={isBatchUploading}
                onChange={handleBatchPhotoUpload}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={() => handleAddGalleryItem("image")}
              className="min-h-10 sm:min-h-9 inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary hover:opacity-90 px-3.5 py-2 text-xs font-semibold text-primary-foreground transition-opacity cursor-pointer whitespace-nowrap"
            >
              <Plus className="size-4 shrink-0" />
              <span>Add Photo</span>
            </button>

            <button
              type="button"
              onClick={() => handleAddGalleryItem("video")}
              className="min-h-10 sm:min-h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface hover:bg-secondary px-3.5 py-2 text-xs font-semibold text-foreground transition-colors cursor-pointer whitespace-nowrap"
            >
              <Video className="size-3.5 text-primary shrink-0" />
              <span>Add Video</span>
            </button>
          </div>
        </div>

        {/* Filter Pills + Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border/70">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {[
              { id: "all" as const, label: `All (${gallery.length})`, icon: Layers },
              { id: "image" as const, label: `Photos (${photoCount})`, icon: Camera },
              { id: "video" as const, label: `Videos (${videoCount})`, icon: Video },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer shrink-0 ${
                  typeFilter === tab.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-surface border border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                <tab.icon className="size-3.5" />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              id="gallery-search"
              name="gallery-search"
              type="text"
              aria-label="Search gallery items"
              placeholder="Search titles, events, dates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-2 rounded-xl border border-border bg-surface/60 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none w-full sm:w-60"
            />
          </div>
        </div>

        {/* Live Google Images SEO Sync Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-3.5 py-2.5 text-xs min-w-0">
          <div className="flex items-start sm:items-center gap-2 text-foreground min-w-0 flex-1">
            <Globe className="size-4 text-emerald-500 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <span className="min-w-0 break-words">
              <strong>{crawlableEntries.length}</strong> gallery image(s) auto-synced with{" "}
              <code className="font-mono text-[11px]">{ownerName}</code> alt attribution, JSON-LD{" "}
              <code className="font-mono text-[11px]">ImageGallery</code> &amp; same-domain SEO
              URLs.
            </span>
          </div>
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-mono font-medium text-primary hover:bg-secondary transition-colors shrink-0"
          >
            <span>Inspect /sitemap.xml</span>
            <ExternalLink className="size-3" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Media Accordion List */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/60 p-8 sm:p-10 text-center flex flex-col items-center justify-center space-y-3">
          <div className="size-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <Camera className="size-6" />
          </div>
          <h3 className="font-display font-semibold text-base text-foreground">
            {searchQuery || typeFilter !== "all"
              ? "No Media Matches Filter"
              : "No Academic Media Added Yet"}
          </h3>
          <p className="text-xs text-muted-foreground max-w-md">
            {searchQuery || typeFilter !== "all"
              ? "Try clearing your search or switching back to All."
              : "Upload multiple photos at once or click Add Video above to start building your gallery."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredItems.map(({ item, originalIndex }) => {
            const itemKey = item.id || String(originalIndex);
            const isExpanded = expandedId === itemKey;
            const thumbSrc = item.type === "video" ? item.thumbnailUrl : item.url;

            return (
              <div
                key={itemKey}
                className="rounded-2xl border border-border bg-card shadow-soft overflow-hidden"
              >
                {/* Summary Header Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:px-5 sm:py-3.5 bg-surface/35">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : itemKey)}
                    aria-expanded={isExpanded}
                    className="flex-1 min-w-0 flex items-center gap-3.5 text-left cursor-pointer"
                  >
                    <div className="size-14 sm:w-20 sm:h-14 rounded-lg border border-border bg-surface overflow-hidden shrink-0 flex items-center justify-center">
                      {thumbSrc ? (
                        <img
                          src={thumbSrc}
                          alt=""
                          className="size-full object-cover"
                          loading="lazy"
                        />
                      ) : item.type === "video" ? (
                        <Video className="size-5 text-primary" />
                      ) : (
                        <Camera className="size-5 text-muted-foreground" />
                      )}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono font-bold text-primary">
                          #{originalIndex + 1}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md bg-card border border-border px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                          {item.type === "video" ? (
                            <>
                              <Video className="size-3 text-rose-500" /> Video
                            </>
                          ) : (
                            <>
                              <Camera className="size-3 text-primary" /> Photo
                            </>
                          )}
                        </span>
                        {item.category ? (
                          <span className="rounded-md bg-secondary px-2 py-0.5 font-mono text-[10px] text-muted-foreground truncate max-w-[150px]">
                            {item.category}
                          </span>
                        ) : null}
                      </div>
                      <p className="font-display font-semibold text-sm text-foreground truncate">
                        {item.title || "Untitled Media"}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center justify-between sm:justify-end gap-2 pt-2.5 border-t border-border/50 sm:border-none sm:pt-0 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSetSpotlight(originalIndex)}
                      title={
                        item.featured
                          ? "Spotlight Hero Card (pinned)"
                          : "Set as Gallery Spotlight Hero"
                      }
                      className={`h-9 sm:h-8 inline-flex items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap touch-manipulation ${
                        item.featured
                          ? "border-primary/35 bg-primary/15 text-primary"
                          : "border-border bg-card text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Star
                        className={
                          item.featured ? "size-3.5 fill-current shrink-0" : "size-3.5 shrink-0"
                        }
                        aria-hidden="true"
                      />
                      <span>{item.featured ? "Spotlight" : "Pin"}</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <ReorderControls
                        index={originalIndex}
                        total={gallery.length}
                        onMove={handleMoveGalleryItem}
                        label="media item"
                      />

                      <button
                        type="button"
                        onClick={() => handleDeleteGalleryItem(originalIndex)}
                        title="Delete media"
                        aria-label="Delete media"
                        className="inline-flex size-9 sm:size-8 items-center justify-center rounded-lg border border-destructive/20 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground transition-colors cursor-pointer touch-manipulation"
                      >
                        <Trash2 className="size-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : itemKey)}
                        aria-label={isExpanded ? "Collapse media form" : "Expand media form"}
                        className="inline-flex size-9 sm:size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground cursor-pointer touch-manipulation"
                      >
                        {isExpanded ? (
                          <ChevronUp className="size-4" />
                        ) : (
                          <ChevronDown className="size-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expanded Edit Body (grid-cols-1 + min-w-0 prevents long URLs from clipping card edges on mobile) */}
                {isExpanded ? (
                  <div className="border-t border-border/80 p-4 sm:p-6 grid grid-cols-1 gap-4 sm:grid-cols-2 min-w-0">
                    <div className="min-w-0">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                        Media Type
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const updated = [...gallery];
                            updated[originalIndex] = { ...item, type: "image" };
                            updateData({ academicGallery: updated });
                          }}
                          className={`inline-flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold border transition-all cursor-pointer ${
                            item.type === "image"
                              ? "bg-primary text-primary-foreground border-primary shadow-xs"
                              : "bg-card border-border text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <Camera className="size-3.5" />
                          <span>Photo / Image</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const updated = [...gallery];
                            updated[originalIndex] = { ...item, type: "video" };
                            updateData({ academicGallery: updated });
                          }}
                          className={`inline-flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold border transition-all cursor-pointer ${
                            item.type === "video"
                              ? "bg-primary text-primary-foreground border-primary shadow-xs"
                              : "bg-card border-border text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <Video className="size-3.5" />
                          <span>Video Demo</span>
                        </button>
                      </div>
                    </div>

                    <div className="min-w-0">
                      <label
                        htmlFor={`gallery-title-${originalIndex}`}
                        className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
                      >
                        Milestone / Event Title
                      </label>
                      <input
                        id={`gallery-title-${originalIndex}`}
                        name={`gallery-title-${originalIndex}`}
                        type="text"
                        value={item.title}
                        placeholder="e.g. Smart India Hackathon internal finals presentation"
                        onChange={(e) => {
                          const updated = [...gallery];
                          updated[originalIndex] = { ...item, title: e.target.value };
                          updateData({ academicGallery: updated });
                        }}
                        className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>

                    <div className="min-w-0">
                      <label
                        htmlFor={`gallery-category-${originalIndex}`}
                        className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
                      >
                        Category Tag
                      </label>
                      <input
                        id={`gallery-category-${originalIndex}`}
                        name={`gallery-category-${originalIndex}`}
                        type="text"
                        value={item.category || ""}
                        placeholder="Smart India Hackathon, Coding Competition..."
                        onChange={(e) => {
                          const updated = [...gallery];
                          updated[originalIndex] = { ...item, category: e.target.value };
                          updateData({ academicGallery: updated });
                        }}
                        className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                      />
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {CATEGORY_PRESETS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => {
                              const updated = [...gallery];
                              updated[originalIndex] = { ...item, category: preset };
                              updateData({ academicGallery: updated });
                            }}
                            className="rounded-md border border-border bg-surface hover:border-primary/40 hover:text-primary px-2 py-0.5 text-[10px] font-mono text-muted-foreground transition-colors cursor-pointer"
                          >
                            + {preset}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="min-w-0">
                      <label
                        htmlFor={`gallery-date-${originalIndex}`}
                        className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
                      >
                        Date / Year
                      </label>
                      <input
                        id={`gallery-date-${originalIndex}`}
                        name={`gallery-date-${originalIndex}`}
                        type="text"
                        value={item.date || ""}
                        placeholder="e.g. Feb 2026 or 2026"
                        onChange={(e) => {
                          const updated = [...gallery];
                          updated[originalIndex] = { ...item, date: e.target.value };
                          updateData({ academicGallery: updated });
                        }}
                        className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2 text-sm text-foreground focus:border-primary focus:outline-none font-mono"
                      />
                    </div>

                    <div className="sm:col-span-2 min-w-0 rounded-xl border border-primary/25 bg-primary/5 p-3.5 sm:p-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <label
                          htmlFor={`gallery-caption-${originalIndex}`}
                          className="text-xs font-bold text-foreground flex items-center gap-1.5"
                        >
                          <Tag className="size-3.5 text-primary shrink-0" />
                          <span>Story &amp; Related Context Details</span>
                        </label>
                        <span className="text-[11px] font-mono text-muted-foreground">
                          Shown in card narrative &amp; modal
                        </span>
                      </div>
                      <textarea
                        id={`gallery-caption-${originalIndex}`}
                        name={`gallery-caption-${originalIndex}`}
                        rows={3}
                        value={item.caption || ""}
                        placeholder="Explain what happened here, project presented, team role, or achievement details..."
                        onChange={(e) => {
                          const updated = [...gallery];
                          updated[originalIndex] = { ...item, caption: e.target.value };
                          updateData({ academicGallery: updated });
                        }}
                        className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none min-h-[80px]"
                      />
                    </div>

                    <div className="sm:col-span-2 min-w-0 rounded-xl border border-border bg-surface/45 p-3.5 sm:p-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor={`gallery-seo-alt-${originalIndex}`}
                          className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 min-w-0"
                        >
                          <Globe className="size-3.5 text-primary shrink-0" aria-hidden="true" />
                          <span className="min-w-0 break-words">
                            SEO Alt Text / Google Images Label (Optional)
                          </span>
                        </label>
                        <span className="rounded-md bg-emerald-500/12 border border-emerald-500/25 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                          Auto-synced to User Gallery &amp; Sitemap
                        </span>
                      </div>
                      <input
                        id={`gallery-seo-alt-${originalIndex}`}
                        name={`gallery-seo-alt-${originalIndex}`}
                        type="text"
                        value={item.seoAlt || ""}
                        placeholder={`Auto: ${resolveGalleryAltText({ ...item, seoAlt: undefined }, ownerName)}`}
                        onChange={(e) => {
                          const updated = [...gallery];
                          updated[originalIndex] = { ...item, seoAlt: e.target.value };
                          updateData({ academicGallery: updated });
                        }}
                        className="w-full min-w-0 rounded-lg border border-border-strong bg-card px-3.5 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
                      />
                      <div className="min-w-0 overflow-hidden rounded-lg border border-border/70 bg-card/80 px-3 py-2 space-y-1.5 text-[11px] font-mono text-muted-foreground">
                        <div className="min-w-0 break-words">
                          <span className="text-foreground font-semibold">Live Alt: </span>
                          <span>{resolveGalleryAltText(item, ownerName)}</span>
                        </div>
                        {resolveGalleryPublicImageUrl(item, ownerName, siteUrl) ? (
                          <div className="flex items-start sm:items-center justify-between gap-2 min-w-0">
                            <span className="min-w-0 flex-1 break-all sm:truncate">
                              <span className="text-foreground font-semibold">SEO URL: </span>
                              {resolveGalleryPublicImageUrl(item, ownerName, siteUrl)}
                            </span>
                            <a
                              href={resolveGalleryPublicImageUrl(item, ownerName) || "#"}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-primary hover:underline shrink-0"
                            >
                              <span>Test</span>
                              <ExternalLink className="size-2.5" aria-hidden="true" />
                            </a>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div className="sm:col-span-2 min-w-0">
                      {item.type === "image" ? (
                        <ImageUploader
                          label="Photo Image File"
                          value={item.url || ""}
                          onChange={(url) => {
                            const updated = [...gallery];
                            updated[originalIndex] = { ...item, url };
                            updateData({ academicGallery: updated });
                          }}
                          folder="gallery"
                          fileNamePrefix={buildGallerySeoSlug(item, ownerName)}
                          aspectRatio="video"
                          aspectRatioLabel="4:3 or 16:10 Landscape Recommended"
                          helpText="Automatically compressed to fast WebP with an SEO-friendly filename before uploading to Supabase."
                        />
                      ) : (
                        <FileUploader
                          label="Video File (MP4/WebM) or YouTube / Shorts Link"
                          value={item.url || ""}
                          onChange={(url) => {
                            const updated = [...gallery];
                            updated[originalIndex] = { ...item, url };
                            updateData({ academicGallery: updated });
                          }}
                          folder="gallery-videos"
                          accept="video/*"
                          formatBadge="MP4 / WebM / YouTube"
                          placeholder="Paste YouTube URL or upload MP4/WebM video"
                          helpText="YouTube posters & MP4 preview frames auto-generate if custom poster below is left empty."
                        />
                      )}
                    </div>

                    {item.type === "video" ? (
                      <div className="sm:col-span-2 min-w-0">
                        <ImageUploader
                          label="Custom Video Poster / Thumbnail (Optional)"
                          value={item.thumbnailUrl || ""}
                          onChange={(url) => {
                            const updated = [...gallery];
                            updated[originalIndex] = { ...item, thumbnailUrl: url };
                            updateData({ academicGallery: updated });
                          }}
                          folder="gallery-thumbnails"
                          fileNamePrefix={`${buildGallerySeoSlug(item, ownerName)}-poster`}
                          aspectRatio="video"
                          aspectRatioLabel="4:3 or 16:9 Custom Poster"
                          helpText="Optional custom cover frame shown before playing the video and indexed in Google Images."
                        />
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={pendingDeleteIndex !== null}
        title="Delete gallery item?"
        description={`Remove "${pendingDeleteIndex !== null ? gallery[pendingDeleteIndex]?.title || "item" : "item"}" from your Academic Gallery?`}
        confirmLabel="Delete"
        onConfirm={confirmDeleteGalleryItem}
        onCancel={() => setPendingDeleteIndex(null)}
      />
    </div>
  );
}
