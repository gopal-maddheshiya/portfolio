import type { AcademicMediaItem, PersonalInfo } from "@/data/profile";

const DEFAULT_OWNER_NAME = "Gopal Maddheshiya";
const DEFAULT_SITE_URL = "https://gopal-maddheshiya.vercel.app";
const DEFAULT_SUPABASE_HOST = "https://rnchpivzlmjlvctjqitr.supabase.co";
const PORTFOLIO_MEDIA_PATH = "/storage/v1/object/public/portfolio-media/";

const ALLOWED_IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "avif", "gif"]);

export interface GalleryCrawlableEntry {
  item: AcademicMediaItem;
  imageUrl: string;
  directUrl: string;
  alt: string;
  title: string;
  caption: string;
}

export interface ProfileCrawlableImage {
  slot: "og-image" | "portrait";
  imageUrl: string;
  directUrl: string;
  title: string;
  caption: string;
}

/** Normalizes owner name for consistent attribution across HTML alt tags, Schema.org & sitemap XML. */
export function normalizeSeoOwnerName(ownerName?: string | null): string {
  const trimmed = ownerName?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : DEFAULT_OWNER_NAME;
}

/** Converts arbitrary titles or file names into lowercase hyphenated URL-safe slugs. */
export function slugifySeoText(input?: string | null, maxLength = 68): string {
  const normalized = (input || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!normalized) return "highlight";
  if (normalized.length <= maxLength) return normalized;
  return normalized.slice(0, maxLength).replace(/-+$/g, "") || "highlight";
}

/** Builds a clean descriptive filename slug starting with the owner name when absent. */
export function buildGallerySeoSlug(
  item: Pick<AcademicMediaItem, "title" | "category">,
  ownerName?: string | null,
): string {
  const ownerSlug = slugifySeoText(normalizeSeoOwnerName(ownerName), 36);
  const titleSlug = slugifySeoText(item.title || item.category || "moment", 64);
  if (titleSlug.startsWith(ownerSlug) || titleSlug.includes(ownerSlug)) {
    return titleSlug;
  }
  return `${ownerSlug}-${titleSlug}`.slice(0, 88).replace(/-+$/g, "");
}

/** Extracts a YouTube video ID from standard watch, embed, shorts, or youtu.be URLs. */
export function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?.*?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/,
  );
  return match?.[1] ?? null;
}

/** Builds a clean YouTube embed URL without related-channel clutter. */
export function buildYouTubeEmbedUrl(url: string): string {
  const id = extractYouTubeId(url);
  if (id) return `https://www.youtube.com/embed/${id}?rel=0`;
  return url;
}

/** Resolves the underlying direct poster or image URL for a gallery photo or video item. */
export function resolveRawGalleryPosterUrl(item: AcademicMediaItem): string | null {
  if (item.thumbnailUrl?.trim()) return item.thumbnailUrl.trim();
  if (item.type === "video") {
    const ytId = extractYouTubeId(item.url);
    if (ytId) return `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
    return null;
  }
  return item.url?.trim() || null;
}

/** Extracts a safe image extension from an asset URL, defaulting to webp. */
export function extractMediaExtension(url: string): string {
  try {
    const cleanPath = url.split(/[?#]/)[0] || "";
    const lastDot = cleanPath.lastIndexOf(".");
    if (lastDot !== -1) {
      const ext = cleanPath
        .slice(lastDot + 1)
        .trim()
        .toLowerCase();
      if (ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
        return ext === "jpeg" ? "jpg" : ext;
      }
    }
  } catch {
    // fallback safely
  }
  return "webp";
}

function getAllowedStoragePrefixes(): string[] {
  const envUrl =
    typeof import.meta !== "undefined" && import.meta.env
      ? (import.meta.env["VITE_SUPABASE_URL"] as string | undefined)
      : undefined;
  const bases = [DEFAULT_SUPABASE_HOST, envUrl]
    .filter((u): u is string => Boolean(u && u.trim().startsWith("https://")))
    .map((u) => `${u.trim().replace(/\/$/, "")}${PORTFOLIO_MEDIA_PATH}`);
  return Array.from(new Set(bases));
}

/** Strictly guards the same-origin proxy route so only approved portfolio storage assets are proxied. */
export function isAuthorizedPortfolioStorageUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return getAllowedStoragePrefixes().some((prefix) => trimmed.startsWith(prefix));
}

/** Deterministic compact hash so image replacements automatically rotate CDN-cached SEO URLs. */
export function computeShortUrlHash(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36).padStart(6, "0").slice(0, 6);
}

function toAbsoluteUrl(pathOrUrl: string, baseUrl?: string | null): string {
  if (!baseUrl || /^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalizedBase = baseUrl.trim().replace(/\/$/, "") || DEFAULT_SITE_URL;
  return `${normalizedBase}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

/**
 * Resolves the crawlable public image URL for a gallery item.
 * Supabase Storage URLs map to `/media/gallery/<id>/<owner-slug>-<hash>.<ext>` so
 * existing and newly uploaded photos gain descriptive same-domain URLs without re-uploading.
 */
export function resolveGalleryPublicImageUrl(
  item: AcademicMediaItem,
  ownerName?: string | null,
  baseUrl?: string | null,
): string | null {
  const rawUrl = resolveRawGalleryPosterUrl(item);
  if (!rawUrl) return null;

  if (isAuthorizedPortfolioStorageUrl(rawUrl) && item.id?.trim()) {
    const slug = buildGallerySeoSlug(item, ownerName);
    const hash = computeShortUrlHash(rawUrl);
    const ext = extractMediaExtension(rawUrl);
    const relativePath = `/media/gallery/${encodeURIComponent(item.id.trim())}/${slug}-${hash}.${ext}`;
    return baseUrl ? toAbsoluteUrl(relativePath, baseUrl) : relativePath;
  }

  return baseUrl ? toAbsoluteUrl(rawUrl, baseUrl) : rawUrl;
}

/** Resolves a public/SEO image URL for profile images (`og:image` or hero cutout portrait). */
export function resolveProfilePublicImageUrl(
  rawUrl: string,
  slot: "og-image" | "portrait",
  ownerName?: string | null,
  baseUrl?: string | null,
): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";

  if (isAuthorizedPortfolioStorageUrl(trimmed)) {
    const ownerSlug = slugifySeoText(normalizeSeoOwnerName(ownerName), 36);
    const hash = computeShortUrlHash(trimmed);
    const ext = extractMediaExtension(trimmed);
    const relativePath = `/media/profile/${slot}/${ownerSlug}-${slot}-${hash}.${ext}`;
    return baseUrl ? toAbsoluteUrl(relativePath, baseUrl) : relativePath;
  }

  return baseUrl ? toAbsoluteUrl(trimmed, baseUrl) : trimmed;
}

/** Resolves accessible & SEO-optimized alt text ensuring owner attribution is present. */
export function resolveGalleryAltText(item: AcademicMediaItem, ownerName?: string | null): string {
  const customAlt = item.seoAlt?.trim();
  if (customAlt) return customAlt;

  const owner = normalizeSeoOwnerName(ownerName);
  const title = item.title?.trim() || "Academic & Engineering Highlight";
  if (title.toLowerCase().includes(owner.toLowerCase())) {
    return title;
  }
  return `${owner} — ${title}`;
}

/** Formats rich Google Image & Schema.org caption combining event story, category, and date. */
export function resolveGallerySeoCaption(
  item: AcademicMediaItem,
  ownerName?: string | null,
): string {
  const owner = normalizeSeoOwnerName(ownerName);
  const altTitle = resolveGalleryAltText(item, owner);
  const baseCaption = item.caption?.trim();
  const metaParts = [item.category?.trim(), item.date?.trim()].filter((part): part is string =>
    Boolean(part && part.length > 0),
  );
  const suffix = metaParts.length > 0 ? ` (${metaParts.join(" · ")})` : "";
  if (baseCaption) {
    const ownerMentioned = baseCaption.toLowerCase().includes(owner.toLowerCase());
    return ownerMentioned ? `${baseCaption}${suffix}` : `${owner}: ${baseCaption}${suffix}`;
  }
  return `${altTitle}${suffix}`;
}

/** Builds deduplicated crawlable entries used in lockstep by JSON-LD and dynamic `/sitemap.xml`. */
export function resolveGalleryCrawlableEntries(
  items: AcademicMediaItem[] = [],
  ownerName?: string | null,
  baseUrl?: string | null,
): GalleryCrawlableEntry[] {
  const owner = normalizeSeoOwnerName(ownerName);
  const resolvedBase = baseUrl?.trim().replace(/\/$/, "") || DEFAULT_SITE_URL;
  const seenUrls = new Set<string>();
  const entries: GalleryCrawlableEntry[] = [];

  for (const item of items) {
    const directUrl = resolveRawGalleryPosterUrl(item);
    const imageUrl = resolveGalleryPublicImageUrl(item, owner, resolvedBase);
    if (!directUrl || !imageUrl || seenUrls.has(imageUrl)) continue;
    seenUrls.add(imageUrl);

    entries.push({
      item,
      imageUrl,
      directUrl,
      alt: resolveGalleryAltText(item, owner),
      title: resolveGalleryAltText(item, owner),
      caption: resolveGallerySeoCaption(item, owner),
    });
  }

  return entries;
}

/** Builds crawlable profile image records (`og:image` + hero portrait) for schema & sitemap. */
export function resolveProfileCrawlableImages(
  info: PersonalInfo,
  portraitResolvedUrl: string,
  baseUrl?: string | null,
): ProfileCrawlableImage[] {
  const owner = normalizeSeoOwnerName(info.name);
  const resolvedBase = baseUrl?.trim().replace(/\/$/, "") || DEFAULT_SITE_URL;
  const candidates: Array<{
    slot: "og-image" | "portrait";
    raw: string;
    title: string;
    caption: string;
  }> = [
    {
      slot: "portrait",
      raw: portraitResolvedUrl,
      title: `${owner} — Developer Portrait`,
      caption: `Official portrait of ${owner}, ${info.role}.`,
    },
    {
      slot: "og-image",
      raw: info.ogImage || `${resolvedBase}/og-image.jpg`,
      title: `${owner} — ${info.role}`,
      caption: `Official portfolio preview card for ${owner}, ${info.role}.`,
    },
  ];

  const seen = new Set<string>();
  const results: ProfileCrawlableImage[] = [];

  for (const c of candidates) {
    const trimmed = c.raw?.trim();
    if (!trimmed) continue;
    const publicUrl = resolveProfilePublicImageUrl(trimmed, c.slot, owner, resolvedBase);
    if (!publicUrl || seen.has(publicUrl)) continue;
    seen.add(publicUrl);
    results.push({
      slot: c.slot,
      imageUrl: publicUrl,
      directUrl: toAbsoluteUrl(trimmed, resolvedBase),
      title: c.title,
      caption: c.caption,
    });
  }

  return results;
}
