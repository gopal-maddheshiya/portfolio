import { PERSONAL_INFO, type AcademicMediaItem } from "@/data/profile";
import {
  computeShortUrlHash,
  isAuthorizedPortfolioStorageUrl,
  resolveGalleryCrawlableEntries,
  resolveProfileCrawlableImages,
  resolveRawGalleryPosterUrl,
} from "@/lib/gallery-seo";
import { resolvePortraitPhoto } from "@/lib/portrait";
import { fetchPortfolioData, type PortfolioData } from "@/lib/supabase";

const SITEMAP_CACHE_CONTROL = "public, max-age=0, s-maxage=300, stale-while-revalidate=3600";
const MEDIA_CACHE_CONTROL =
  "public, max-age=604800, s-maxage=2592000, stale-while-revalidate=2592000, immutable";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function formatIsoDate(dateInput?: string): string {
  if (dateInput) {
    const parsed = new Date(dateInput);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }
  }
  return new Date().toISOString().slice(0, 10);
}

/** Generates dynamic image-rich `/sitemap.xml` directly from live Supabase portfolio content. */
export async function handleSitemapRequest(request: Request): Promise<Response> {
  const data = await fetchPortfolioData(true);
  const info = data.personalInfo || PERSONAL_INFO;
  const baseUrl = (info.siteUrl || PERSONAL_INFO.siteUrl || "https://gopal-maddheshiya.vercel.app")
    .trim()
    .replace(/\/$/, "");
  const lastMod = formatIsoDate(data.updatedAt);

  const portraitUrl = resolvePortraitPhoto(info.profilePhoto);
  const profileImages = resolveProfileCrawlableImages(info, portraitUrl, baseUrl);
  const galleryEntries = resolveGalleryCrawlableEntries(data.academicGallery, info.name, baseUrl);

  const seenLocs = new Set<string>();
  const imageBlocks: string[] = [];

  for (const img of [...profileImages, ...galleryEntries]) {
    if (seenLocs.has(img.imageUrl)) continue;
    seenLocs.add(img.imageUrl);
    imageBlocks.push(
      [
        "    <image:image>",
        `      <image:loc>${escapeXml(img.imageUrl)}</image:loc>`,
        `      <image:title>${escapeXml(img.title)}</image:title>`,
        `      <image:caption>${escapeXml(img.caption)}</image:caption>`,
        "    </image:image>",
      ].join("\n"),
    );
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    '        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    "  <url>",
    `    <loc>${escapeXml(`${baseUrl}/`)}</loc>`,
    `    <lastmod>${lastMod}</lastmod>`,
    "    <changefreq>weekly</changefreq>",
    "    <priority>1.0</priority>",
    ...imageBlocks,
    "  </url>",
    "</urlset>",
    "",
  ].join("\n");

  const headers = {
    "content-type": "application/xml; charset=utf-8",
    "cache-control": SITEMAP_CACHE_CONTROL,
    "x-content-type-options": "nosniff",
  };

  if (request.method === "HEAD") {
    return new Response(null, { status: 200, headers });
  }
  return new Response(xml, { status: 200, headers });
}

function findGalleryMediaUrl(
  data: PortfolioData,
  itemId: string,
  expectedHash?: string,
): { url: string | null; hashMatched: boolean } {
  const item = data.academicGallery.find((entry: AcademicMediaItem) => entry.id === itemId);
  if (!item) return { url: null, hashMatched: false };
  const rawUrl = resolveRawGalleryPosterUrl(item);
  if (!rawUrl || !isAuthorizedPortfolioStorageUrl(rawUrl)) {
    return { url: null, hashMatched: false };
  }
  const actualHash = computeShortUrlHash(rawUrl);
  return { url: rawUrl, hashMatched: !expectedHash || actualHash === expectedHash };
}

function findProfileMediaUrl(
  data: PortfolioData,
  slot: "og-image" | "portrait",
  expectedHash?: string,
): { url: string | null; hashMatched: boolean } {
  const rawUrl =
    slot === "og-image"
      ? data.personalInfo.ogImage?.trim()
      : data.personalInfo.profilePhoto?.trim();
  if (!rawUrl || !isAuthorizedPortfolioStorageUrl(rawUrl)) {
    return { url: null, hashMatched: false };
  }
  const actualHash = computeShortUrlHash(rawUrl);
  return { url: rawUrl, hashMatched: !expectedHash || actualHash === expectedHash };
}

function extractTrailingHashFromSlug(fileSegment: string): string | undefined {
  const match = fileSegment.match(/-([a-z0-9]{6})\.[a-z0-9]+$/i);
  return match?.[1];
}

async function proxyAuthorizedImage(request: Request, upstreamUrl: string): Promise<Response> {
  try {
    const upstreamResponse = await fetch(upstreamUrl, {
      method: request.method === "HEAD" ? "HEAD" : "GET",
      signal: AbortSignal.timeout(12_000),
    });

    if (!upstreamResponse.ok) {
      return new Response("Image not found", {
        status: upstreamResponse.status === 404 ? 404 : 502,
        headers: { "cache-control": "no-store" },
      });
    }

    const contentType = upstreamResponse.headers.get("content-type") || "image/webp";
    if (!contentType.toLowerCase().startsWith("image/")) {
      return new Response("Unsupported media type", {
        status: 415,
        headers: { "cache-control": "no-store" },
      });
    }

    const contentLength = upstreamResponse.headers.get("content-length");
    if (contentLength && Number(contentLength) > 4_200_000) {
      return new Response(null, {
        status: 302,
        headers: {
          location: upstreamUrl,
          "cache-control": MEDIA_CACHE_CONTROL,
        },
      });
    }

    const headers = new Headers({
      "content-type": contentType,
      "cache-control": MEDIA_CACHE_CONTROL,
      "x-content-type-options": "nosniff",
      "x-robots-tag": "index, follow",
    });

    if (contentLength) headers.set("content-length", contentLength);

    const etag = upstreamResponse.headers.get("etag");
    if (etag) headers.set("etag", etag);

    if (request.method === "HEAD") {
      return new Response(null, { status: 200, headers });
    }

    return new Response(upstreamResponse.body, { status: 200, headers });
  } catch (err) {
    console.error("Media proxy upstream fetch failed:", err);
    return new Response("Upstream media error", {
      status: 502,
      headers: { "cache-control": "no-store" },
    });
  }
}

/**
 * Serves clean same-origin image URLs (`/media/gallery/:id/:slug` & `/media/profile/:slot/:slug`)
 * backed strictly by allow-listed Supabase portfolio_media items from `portfolio_data`.
 */
export async function handleSeoMediaRequest(
  request: Request,
  pathname: string,
): Promise<Response | null> {
  const galleryMatch = pathname.match(/^\/media\/gallery\/([^/]+)\/([^/]+)$/);
  const profileMatch = pathname.match(/^\/media\/profile\/(og-image|portrait)\/([^/]+)$/);

  if (!galleryMatch && !profileMatch) {
    return null;
  }

  let data = await fetchPortfolioData(false);

  if (galleryMatch) {
    const itemId = decodeURIComponent(galleryMatch[1] || "");
    const fileSegment = decodeURIComponent(galleryMatch[2] || "");
    const expectedHash = extractTrailingHashFromSlug(fileSegment);

    let resolved = findGalleryMediaUrl(data, itemId, expectedHash);
    if (!resolved.url || !resolved.hashMatched) {
      data = await fetchPortfolioData(true);
      resolved = findGalleryMediaUrl(data, itemId, expectedHash);
    }

    if (!resolved.url) {
      return new Response("Gallery image not found", {
        status: 404,
        headers: { "cache-control": "no-store" },
      });
    }

    return await proxyAuthorizedImage(request, resolved.url);
  }

  const slot = profileMatch![1] as "og-image" | "portrait";
  const fileSegment = decodeURIComponent(profileMatch![2] || "");
  const expectedHash = extractTrailingHashFromSlug(fileSegment);

  let resolved = findProfileMediaUrl(data, slot, expectedHash);
  if (!resolved.url || !resolved.hashMatched) {
    data = await fetchPortfolioData(true);
    resolved = findProfileMediaUrl(data, slot, expectedHash);
  }

  if (!resolved.url) {
    return new Response("Profile image not found", {
      status: 404,
      headers: { "cache-control": "no-store" },
    });
  }

  return await proxyAuthorizedImage(request, resolved.url);
}
