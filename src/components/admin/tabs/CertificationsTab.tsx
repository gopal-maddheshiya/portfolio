import { useState } from "react";
import { Award, ChevronDown, ChevronUp, Plus, Star, Trash2, Trophy } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { FileUploader } from "@/components/admin/ui/FileUploader";
import { ReorderControls } from "@/components/admin/ui/ReorderControls";
import { SectionHeadingEditor } from "@/components/admin/ui/SectionHeadingEditor";
import { TagListInput } from "@/components/admin/ui/TagListInput";
import type { Certification } from "@/data/profile";
import type { PortfolioData } from "@/lib/supabase";

const CATEGORY_PRESETS = ["Contest Win", "Coursework", "Hackathon", "Cloud / Backend"];

interface CertificationsTabProps {
  data: PortfolioData;
  updateData: (updater: Partial<PortfolioData> | ((prev: PortfolioData) => PortfolioData)) => void;
}

export function CertificationsTab({ data, updateData }: CertificationsTabProps) {
  const certifications = data.certifications || [];
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);
  const [pendingDeleteIndex, setPendingDeleteIndex] = useState<number | null>(null);

  const handleAddCertification = () => {
    const newCert: Certification = {
      title: "New Certificate / Contest",
      org: "Issuing Organization",
      period: "2026",
      category: "Coursework",
      featured: false,
      detail: "Description of skills verified and contest performance.",
      skills: ["Problem Solving", "Java"],
      certificateUrl: "",
    };
    updateData({ certifications: [newCert, ...certifications] });
    setExpandedIndex(0);
    toast.success("New certificate added at top! Fill in its details.");
  };

  const handleDeleteCertification = (index: number) => {
    setPendingDeleteIndex(index);
  };

  const confirmDeleteCertification = () => {
    if (pendingDeleteIndex === null) return;
    const index = pendingDeleteIndex;
    updateData({ certifications: certifications.filter((_, i) => i !== index) });
    setExpandedIndex((prev) => {
      if (prev === null) return null;
      if (prev === index) return null;
      return prev > index ? prev - 1 : prev;
    });
    toast.info("Certificate removed.");
  };

  const handleMoveCertification = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= certifications.length) return;
    const itemA = certifications[index];
    const itemB = certifications[targetIndex];
    if (itemA && itemB) {
      const updated = [...certifications];
      updated[index] = itemB;
      updated[targetIndex] = itemA;
      updateData({ certifications: updated });
      if (expandedIndex === index) setExpandedIndex(targetIndex);
      else if (expandedIndex === targetIndex) setExpandedIndex(index);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <SectionHeadingEditor
        sectionKey="certifications"
        sectionLabel="Certifications"
        data={data}
        updateData={updateData}
      />

      <div className="flex items-start sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display font-bold text-lg sm:text-xl text-foreground flex items-center gap-2">
            <Award className="size-5 sm:size-6 text-primary shrink-0" />
            <span>Certifications ({certifications.length})</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Add unlimited certificates, contest awards, categories, and PDF/image credentials.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddCertification}
          className="min-h-9 inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary hover:opacity-90 px-3.5 py-2 text-xs sm:text-sm font-semibold text-primary-foreground transition-opacity cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Plus className="size-4 shrink-0" />
          <span>Add</span>
          <span className="hidden sm:inline">Certificate</span>
        </button>
      </div>

      <div className="space-y-4">
        {certifications.map((cert, idx) => {
          const isExpanded = expandedIndex === idx;

          return (
            <div
              key={`${cert.title}-${idx}`}
              className="rounded-2xl border border-border bg-card shadow-soft overflow-hidden"
            >
              {/* Collapsible Header Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:px-5 sm:py-4 bg-surface/35">
                <button
                  type="button"
                  onClick={() => setExpandedIndex(isExpanded ? null : idx)}
                  aria-expanded={isExpanded}
                  className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
                    {cert.featured ? (
                      <Trophy className="size-4" aria-hidden="true" />
                    ) : (
                      <Award className="size-4" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-bold text-primary">#{idx + 1}</span>
                      <span className="font-display font-semibold text-sm text-foreground truncate">
                        {cert.title || "Untitled Certificate"}
                      </span>
                      {cert.category ? (
                        <span className="rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                          {cert.category}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                      {cert.org} &bull; {cert.period}
                    </p>
                  </div>
                </button>

                <div className="flex items-center justify-between sm:justify-end gap-2 pt-2.5 border-t border-border/50 sm:border-none sm:pt-0 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const updated = [...certifications];
                      updated[idx] = { ...cert, featured: !cert.featured };
                      updateData({ certifications: updated });
                    }}
                    title={cert.featured ? "Unpin Featured badge" : "Mark as Featured"}
                    className={`h-9 sm:h-8 inline-flex items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap touch-manipulation ${
                      cert.featured
                        ? "border-primary/35 bg-primary/15 text-primary"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Star
                      className={
                        cert.featured ? "size-3.5 fill-current shrink-0" : "size-3.5 shrink-0"
                      }
                      aria-hidden="true"
                    />
                    <span>{cert.featured ? "Featured" : "Feature"}</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <ReorderControls
                      index={idx}
                      total={certifications.length}
                      onMove={handleMoveCertification}
                      label="certificate"
                    />

                    <button
                      type="button"
                      onClick={() => handleDeleteCertification(idx)}
                      title="Delete certificate"
                      aria-label="Delete certificate"
                      className="inline-flex size-9 sm:size-8 items-center justify-center rounded-lg border border-destructive/20 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground transition-colors cursor-pointer touch-manipulation"
                    >
                      <Trash2 className="size-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedIndex(isExpanded ? null : idx)}
                      aria-label={isExpanded ? "Collapse details" : "Expand details"}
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

              {/* Expanded Editor Body */}
              {isExpanded ? (
                <div className="border-t border-border/80 p-4 sm:p-6 grid grid-cols-1 gap-4 sm:grid-cols-2 min-w-0">
                  <div className="sm:col-span-2 min-w-0">
                    <label
                      htmlFor={`cert-title-${idx}`}
                      className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
                    >
                      Certificate / Award Title
                    </label>
                    <input
                      id={`cert-title-${idx}`}
                      name={`cert-title-${idx}`}
                      type="text"
                      value={cert.title}
                      onChange={(e) => {
                        const updated = [...certifications];
                        updated[idx] = { ...cert, title: e.target.value };
                        updateData({ certifications: updated });
                      }}
                      className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2.5 text-sm font-semibold text-foreground focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`cert-org-${idx}`}
                      className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
                    >
                      Issuing Organization
                    </label>
                    <input
                      id={`cert-org-${idx}`}
                      name={`cert-org-${idx}`}
                      type="text"
                      value={cert.org}
                      onChange={(e) => {
                        const updated = [...certifications];
                        updated[idx] = { ...cert, org: e.target.value };
                        updateData({ certifications: updated });
                      }}
                      className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`cert-period-${idx}`}
                      className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
                    >
                      Period / Date
                    </label>
                    <input
                      id={`cert-period-${idx}`}
                      name={`cert-period-${idx}`}
                      type="text"
                      value={cert.period}
                      onChange={(e) => {
                        const updated = [...certifications];
                        updated[idx] = { ...cert, period: e.target.value };
                        updateData({ certifications: updated });
                      }}
                      className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none font-mono"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor={`cert-category-${idx}`}
                      className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
                    >
                      Category Tag (Used for Live Filter Pills)
                    </label>
                    <input
                      id={`cert-category-${idx}`}
                      name={`cert-category-${idx}`}
                      type="text"
                      value={cert.category || ""}
                      placeholder="e.g. Contest Win, Coursework, Hackathon"
                      onChange={(e) => {
                        const updated = [...certifications];
                        updated[idx] = { ...cert, category: e.target.value };
                        updateData({ certifications: updated });
                      }}
                      className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {CATEGORY_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            const updated = [...certifications];
                            updated[idx] = { ...cert, category: preset };
                            updateData({ certifications: updated });
                          }}
                          className="rounded-md border border-border bg-surface hover:border-primary/40 hover:text-primary px-2 py-0.5 text-[11px] font-mono text-muted-foreground transition-colors cursor-pointer"
                        >
                          + {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor={`cert-detail-${idx}`}
                      className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
                    >
                      Description / Impact
                    </label>
                    <textarea
                      id={`cert-detail-${idx}`}
                      name={`cert-detail-${idx}`}
                      rows={2}
                      value={cert.detail}
                      onChange={(e) => {
                        const updated = [...certifications];
                        updated[idx] = { ...cert, detail: e.target.value };
                        updateData({ certifications: updated });
                      }}
                      className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none min-h-[65px]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <TagListInput
                      label="Skills Verified / Tested"
                      tags={cert.skills || []}
                      onChange={(newSkills) => {
                        const updated = [...certifications];
                        updated[idx] = { ...cert, skills: newSkills };
                        updateData({ certifications: updated });
                      }}
                      placeholder="Add verified skill (e.g. Java, OOP, Problem Solving)..."
                      badgeColorClass="bg-primary/10 text-primary border-primary/20"
                    />
                  </div>

                  <div className="sm:col-span-2 min-w-0">
                    <FileUploader
                      label="Certificate PDF / Image Document"
                      value={cert.certificateUrl || ""}
                      onChange={(url) => {
                        const updated = [...certifications];
                        updated[idx] = { ...cert, certificateUrl: url };
                        updateData({ certifications: updated });
                      }}
                      folder="certificates"
                      accept="application/pdf,image/*"
                      formatBadge="PDF or Image"
                      placeholder="/certificates/... or Cloud Storage URL"
                      helpText="Opens directly in the in-page Certificate Preview modal with Download button."
                    />
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      <ConfirmDialog
        open={pendingDeleteIndex !== null}
        title="Delete certificate?"
        description={`Remove "${pendingDeleteIndex !== null ? certifications[pendingDeleteIndex]?.title || "item" : "item"}" from your Credentials?`}
        confirmLabel="Delete"
        onConfirm={confirmDeleteCertification}
        onCancel={() => setPendingDeleteIndex(null)}
      />
    </div>
  );
}
