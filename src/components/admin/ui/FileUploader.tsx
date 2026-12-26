import React, { useId, useState } from "react";
import { Upload, ExternalLink, FileText, X } from "lucide-react";
import { toast } from "sonner";
import { uploadPortfolioFile } from "@/lib/supabase";

interface FileUploaderProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder?: string;
  accept?: string;
  formatBadge?: string;
  placeholder?: string;
  helpText?: string;
}

export function FileUploader({
  label,
  value,
  onChange,
  folder = "resumes",
  accept = "application/pdf,.pdf",
  formatBadge = "PDF Document",
  placeholder = "File URL (/resume.pdf or Cloud Storage URL)",
  helpText,
}: FileUploaderProps) {
  const fieldId = useId();
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      toast.info(`Uploading file (${(file.size / 1024).toFixed(0)} KB)...`);
      const res = await uploadPortfolioFile(file, folder);
      if (res.url) {
        onChange(res.url);
        toast.success("Document uploaded and updated successfully!");
      } else {
        toast.error(`Upload error: ${res.error || "Failed to upload document"}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      toast.error(msg);
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="w-full min-w-0 rounded-xl border border-border/80 bg-surface/35 p-3.5 sm:p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 border-b border-border/60 pb-2.5">
        <label
          htmlFor={`${fieldId}-url`}
          className="text-xs sm:text-sm font-semibold text-foreground flex items-center gap-1.5"
        >
          <FileText className="size-4 text-primary shrink-0" />
          <span>{label}</span>
        </label>
        {formatBadge && (
          <span className="inline-flex self-start sm:self-auto items-center gap-1 rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
            {formatBadge}
          </span>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
        <div className="relative flex-1 min-w-0 w-full">
          <input
            id={`${fieldId}-url`}
            name={`${fieldId}-url`}
            type="text"
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full min-h-10 sm:min-h-9 rounded-lg border border-border-strong bg-card pl-3.5 pr-9 py-2 text-sm sm:text-xs text-foreground focus:border-primary focus:outline-none font-mono"
          />
          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              title="Clear file URL"
              aria-label="Clear file URL"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex size-7 items-center justify-center text-muted-foreground hover:text-foreground rounded cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label
            htmlFor={`${fieldId}-file`}
            className="flex-1 sm:flex-initial min-h-10 sm:min-h-9 inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary hover:opacity-90 px-3.5 py-2 text-xs font-semibold text-primary-foreground cursor-pointer transition-opacity whitespace-nowrap active:scale-[0.98]"
          >
            <Upload className="size-3.5 shrink-0" />
            <span>{isUploading ? "Uploading..." : "Upload File"}</span>
            <input
              id={`${fieldId}-file`}
              name={`${fieldId}-file`}
              type="file"
              accept={accept}
              className="hidden"
              disabled={isUploading}
              onChange={handleFileChange}
            />
          </label>

          {value && (
            <a
              href={value}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-initial min-h-10 sm:min-h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card hover:bg-secondary px-3.5 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap"
            >
              <ExternalLink className="size-3.5 text-primary shrink-0" />
              <span>Open</span>
            </a>
          )}
        </div>
      </div>

      {helpText && <p className="text-[11px] text-muted-foreground">{helpText}</p>}
    </div>
  );
}
