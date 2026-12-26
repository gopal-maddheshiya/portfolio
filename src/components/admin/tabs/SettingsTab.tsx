import { useRef, useState, type ChangeEvent } from "react";
import {
  AlertTriangle,
  Download,
  ExternalLink,
  Globe,
  Upload,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Share2,
  X,
} from "lucide-react";
import { ModalDialog } from "@/components/common/ModalDialog";
import {
  resolveGalleryCrawlableEntries,
  resolveProfileCrawlableImages,
  slugifySeoText,
} from "@/lib/gallery-seo";
import { resolvePortraitPhoto } from "@/lib/portrait";
import { extractGoogleVerificationToken } from "@/lib/seo-schema";
import {
  parsePortfolioContent,
  syncPortfolioLayoutDefaults,
  type PortfolioData,
} from "@/lib/supabase";
import { ImageUploader } from "@/components/admin/ui/ImageUploader";
import { toast } from "sonner";

interface SettingsTabProps {
  data: PortfolioData;
  updateData: (updater: Partial<PortfolioData> | ((prev: PortfolioData) => PortfolioData)) => void;
  resetToDefaults: () => void;
}

export function SettingsTab({ data, updateData, resetToDefaults }: SettingsTabProps) {
  const info = data.personalInfo;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState("");
  const baseUrl = (info.siteUrl || "https://gopal-maddheshiya.vercel.app")
    .trim()
    .replace(/\/$/, "");
  const profileSeoCount = resolveProfileCrawlableImages(
    info,
    resolvePortraitPhoto(info.profilePhoto),
    baseUrl,
  ).length;
  const gallerySeoCount = resolveGalleryCrawlableEntries(
    data.academicGallery,
    info.name,
    baseUrl,
  ).length;

  // Export JSON Backup
  const handleExportJson = () => {
    try {
      const dataStr =
        "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2));
      const downloadAnchor = document.createElement("a");
      const dateStr = new Date().toISOString().split("T")[0];
      const safeName = (info.name || "portfolio")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_");
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `${safeName}_backup_${dateStr}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      toast.success("Portfolio backup JSON downloaded successfully!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to export JSON";
      toast.error(msg);
    }
  };

  // Import JSON Backup
  const handleImportJson = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text) as PortfolioData;

        // Basic verification & normalize through parsePortfolioContent so older backups hydrate cleanly
        if (!parsed.personalInfo || !parsed.projects) {
          throw new Error("Invalid portfolio backup file structure.");
        }

        updateData(parsePortfolioContent(parsed));
        toast.success("Portfolio data loaded from backup! Click 'Save Live' to publish.");
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Invalid JSON file";
        toast.error(`Import failed: ${msg}`);
      } finally {
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }
    };
    reader.readAsText(file);
  };

  const closeResetModal = () => {
    setIsResetModalOpen(false);
    setResetConfirmText("");
  };

  const handleConfirmReset = () => {
    if (resetConfirmText.trim().toUpperCase() !== "RESET") return;
    resetToDefaults();
    closeResetModal();
  };

  return (
    <div className="space-y-5 sm:space-y-6 animate-in fade-in duration-200">
      {/* 1. SEO & Social Meta */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-soft space-y-5">
        <div className="border-b border-border pb-3">
          <h2 className="font-display font-bold text-lg text-foreground flex items-center gap-2">
            <Share2 className="size-5 text-primary" />
            <span>SEO &amp; Open Graph Social Share Settings</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Configure metadata displayed when your portfolio URL is shared on LinkedIn, Twitter, and
            WhatsApp.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 min-w-0">
          <div className="sm:col-span-2">
            <label
              htmlFor="settings-site-url"
              className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
            >
              Production Portfolio Site URL
            </label>
            <input
              id="settings-site-url"
              name="settings-site-url"
              type="text"
              value={info.siteUrl || ""}
              placeholder="https://gopal-maddheshiya.vercel.app"
              onChange={(e) => updateData({ personalInfo: { ...info, siteUrl: e.target.value } })}
              className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2.5 text-xs text-foreground focus:border-primary focus:outline-none font-mono"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="settings-site-description"
              className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
            >
              Global Meta &amp; Hero Intro Description
            </label>
            <textarea
              id="settings-site-description"
              name="settings-site-description"
              rows={2}
              value={info.siteDescription || ""}
              onChange={(e) =>
                updateData({ personalInfo: { ...info, siteDescription: e.target.value } })
              }
              className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none min-h-[65px]"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="settings-gsc-token"
              className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
            >
              Google Search Console Verification Code (meta content)
            </label>
            <input
              id="settings-gsc-token"
              name="settings-gsc-token"
              type="text"
              value={info.googleSiteVerification || ""}
              placeholder='Paste content token or full <meta name="google-site-verification" content="..." /> tag'
              onChange={(e) =>
                updateData({
                  personalInfo: {
                    ...info,
                    googleSiteVerification: extractGoogleVerificationToken(e.target.value),
                  },
                })
              }
              className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2.5 text-xs font-mono text-foreground focus:border-primary focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-muted-foreground">
              Rendered automatically in SSR &lt;head&gt; for Google Search Console HTML tag
              verification — no code edit needed after saving live.
            </p>
          </div>

          {/* Social Share Preview Image */}
          <div className="sm:col-span-2 min-w-0">
            <ImageUploader
              label="Open Graph Social Share Preview Image (og:image)"
              value={info.ogImage || ""}
              onChange={(url) => updateData({ personalInfo: { ...info, ogImage: url } })}
              folder="seo"
              fileNamePrefix={slugifySeoText(`${info.name || "gopal-maddheshiya"} og image`, 48)}
              aspectRatio="wide"
              aspectRatioLabel="Recommended: 1200 × 630 px (1.91:1 Banner)"
              helpText="This image is displayed automatically in Twitter/X cards, LinkedIn link previews, and WhatsApp messages."
            />
          </div>

          {/* Live Dynamic Sitemap & Google Images Indexing Status */}
          <div className="sm:col-span-2 min-w-0 rounded-xl border border-border bg-surface/50 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Globe className="size-4 text-primary" aria-hidden="true" />
                <span>Live Search Indexing &amp; Image Sitemap Status</span>
              </div>
              <span className="rounded-md bg-emerald-500/12 border border-emerald-500/25 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                {profileSeoCount} Profile + {gallerySeoCount} Gallery Images Active
              </span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Every gallery upload or title/alt edit you publish via <strong>Save Live</strong>{" "}
              automatically updates your live <code className="font-mono">/sitemap.xml</code>,
              same-origin <code className="font-mono">/media/...</code> URLs, and{" "}
              <code className="font-mono">ImageGallery</code> JSON-LD structured data — no code
              changes or photo re-uploads required.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href="/sitemap.xml"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-card px-3 py-1.5 text-xs font-mono font-medium text-foreground hover:border-primary/45 hover:text-primary transition-colors"
              >
                <span>Open /sitemap.xml</span>
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
              <a
                href="/robots.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-card px-3 py-1.5 text-xs font-mono font-medium text-foreground hover:border-primary/45 hover:text-primary transition-colors"
              >
                <span>Open /robots.txt</span>
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
              <a
                href="https://search.google.com/search-console"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary/12 border border-primary/30 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors"
              >
                <span>Google Search Console</span>
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Backup, Restore & Reset Operations */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-soft space-y-5">
        <div className="border-b border-border pb-3">
          <h2 className="font-display font-bold text-lg text-foreground flex items-center gap-2">
            <ShieldCheck className="size-5 text-primary" />
            <span>Data Safeguards, Backup &amp; Restore</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Download an offline JSON snapshot of your entire portfolio or restore previous settings.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 min-w-0">
          {/* Download JSON Backup Card */}
          <div className="rounded-xl border border-border bg-surface/50 p-5 space-y-3">
            <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
              <Download className="size-4 text-primary" />
              <span>Export Offline Backup</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Downloads a complete JSON snapshot of all your projects, DSA stats, certificates, and
              profile configurations to your computer.
            </p>
            <button
              type="button"
              onClick={handleExportJson}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-card border border-border-strong hover:bg-secondary px-4 py-2.5 text-xs font-semibold text-foreground transition-all shadow-2xs cursor-pointer"
            >
              <Download className="size-3.5" />
              <span>Download JSON Backup</span>
            </button>
          </div>

          {/* Restore JSON Backup Card */}
          <div className="rounded-xl border border-border bg-surface/50 p-5 space-y-3">
            <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
              <Upload className="size-4 text-primary" />
              <span>Restore from Backup</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Upload a previously downloaded `.json` backup file to instantly restore all portfolio
              sections.
            </p>
            <label
              htmlFor="settings-import-json"
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-card border border-border-strong hover:bg-secondary px-4 py-2.5 text-xs font-semibold text-foreground transition-all shadow-2xs cursor-pointer"
            >
              <Upload className="size-3.5" />
              <span>Select Backup File</span>
              <input
                id="settings-import-json"
                name="settings-import-json"
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleImportJson}
              />
            </label>
          </div>

          {/* Reset to Factory Defaults Card */}
          <div className="sm:col-span-2 rounded-xl border border-primary/25 bg-primary/5 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-primary font-semibold text-sm min-w-0">
                <RefreshCw className="size-4 shrink-0" aria-hidden="true" />
                <span>Sync Latest Layout Defaults</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  updateData((prev) => syncPortfolioLayoutDefaults(prev));
                  toast.success(
                    "Synced studio cutout portrait, 8-card Core Stack, SIH spotlight, and Open to Work status! Click 'Save Live' to publish.",
                  );
                }}
                className="min-h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border border-primary/35 bg-primary/15 text-primary hover:bg-primary hover:text-primary-foreground px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              >
                <span>Sync Defaults</span>
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              Updates Hero portrait to the latest studio cutout (`gopal-cutout.webp`), restores all
              8 symmetric Core Stack cards, and refreshes availability/roles — without touching your
              Projects, Certificates, Gallery photos/videos, Resume PDF, or About text.
            </p>
          </div>

          <div className="sm:col-span-2 rounded-xl border border-destructive/25 bg-destructive/5 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-destructive font-semibold text-sm min-w-0">
                <RotateCcw className="size-4 shrink-0" />
                <span>Danger Zone: Factory Reset</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setResetConfirmText("");
                  setIsResetModalOpen(true);
                }}
                className="min-h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border border-destructive/35 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              >
                <RotateCcw className="size-3.5 shrink-0" />
                <span>Reset All Fields...</span>
              </button>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Reverts draft fields in all sections back to hardcoded{" "}
              <code className="font-mono">profile.ts</code> defaults. Your live site is never
              overwritten automatically — you can preview or cancel reset before publishing.
            </p>
          </div>
        </div>
      </div>

      {/* Safe Typed RESET Confirmation Dialog */}
      <ModalDialog
        open={isResetModalOpen}
        onClose={closeResetModal}
        labelledBy="reset-confirm-dialog-title"
        className="max-w-md"
      >
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 text-destructive">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-destructive/10 border border-destructive/20">
                <AlertTriangle className="size-4.5" aria-hidden="true" />
              </span>
              <h3
                id="reset-confirm-dialog-title"
                className="font-display font-bold text-base text-foreground"
              >
                Reset all studio fields?
              </h3>
            </div>
            <button
              type="button"
              onClick={closeResetModal}
              aria-label="Close reset dialog"
              className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>

          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            This loads the hardcoded <code className="font-mono">profile.ts</code> constants into
            your editor preview. Auto-save pauses immediately so your{" "}
            <strong className="text-foreground">live site stays safe</strong> until you explicitly
            publish.
          </p>

          <button
            type="button"
            onClick={handleExportJson}
            className="w-full min-h-9 inline-flex items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface hover:bg-secondary px-3.5 py-2 text-xs font-semibold text-foreground transition-colors cursor-pointer"
          >
            <Download className="size-3.5 text-primary" />
            <span>Download JSON Backup First</span>
          </button>

          <div className="space-y-1.5">
            <label
              htmlFor="reset-confirm-input"
              className="block text-xs font-medium text-foreground"
            >
              Type <span className="font-mono font-bold text-destructive">RESET</span> to confirm
            </label>
            <input
              id="reset-confirm-input"
              type="text"
              autoComplete="off"
              placeholder="RESET"
              value={resetConfirmText}
              onChange={(e) => setResetConfirmText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleConfirmReset();
              }}
              className="w-full min-h-10 rounded-lg border border-border-strong bg-card px-3.5 py-2 text-sm font-mono text-foreground focus:border-destructive focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center sm:justify-end pt-1">
            <button
              type="button"
              onClick={closeResetModal}
              className="min-h-10 sm:min-h-9 inline-flex items-center justify-center rounded-lg border border-border-strong bg-card hover:bg-secondary px-4 py-2 text-xs font-semibold text-foreground transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmReset}
              disabled={resetConfirmText.trim().toUpperCase() !== "RESET"}
              className="min-h-10 sm:min-h-9 inline-flex items-center justify-center rounded-lg bg-destructive hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed px-4 py-2 text-xs font-semibold text-destructive-foreground transition-opacity cursor-pointer whitespace-nowrap"
            >
              Load Reset Preview
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
