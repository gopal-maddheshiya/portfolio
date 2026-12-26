import { Plus, Trash2, Zap } from "lucide-react";
import { toast } from "sonner";
import { IconPicker } from "@/components/admin/ui/IconPicker";
import { ReorderControls } from "@/components/admin/ui/ReorderControls";
import type { HighlightItem } from "@/data/profile";
import type { PortfolioData } from "@/lib/supabase";

const TARGET_SECTIONS = [
  { id: "about", label: "About (#about)" },
  { id: "skills", label: "Skills (#skills)" },
  { id: "projects", label: "Projects (#projects)" },
  { id: "dsa", label: "DSA (#dsa)" },
  { id: "profiles", label: "Profiles (#profiles)" },
  { id: "certifications", label: "Certificates (#certifications)" },
  { id: "gallery", label: "Gallery (#gallery)" },
  { id: "faq", label: "FAQ (#faq)" },
  { id: "contact", label: "Contact (#contact)" },
];

interface HighlightsTabProps {
  data: PortfolioData;
  updateData: (updater: Partial<PortfolioData> | ((prev: PortfolioData) => PortfolioData)) => void;
}

/** Admin editor for the credential marquee cards shown directly below Hero. */
export function HighlightsTab({ data, updateData }: HighlightsTabProps) {
  const highlights = data.highlights || [];

  const handleAddHighlight = () => {
    const newHighlight: HighlightItem = {
      label: "New Highlight",
      detail: "Key milestone detail",
      section: "about",
      icon: "star",
    };
    updateData({ highlights: [...highlights, newHighlight] });
    toast.success("New highlight card added!");
  };

  const handleDeleteHighlight = (index: number) => {
    updateData({ highlights: highlights.filter((_, i) => i !== index) });
    toast.info("Highlight removed.");
  };

  const handleMoveHighlight = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= highlights.length) return;
    const itemA = highlights[index];
    const itemB = highlights[targetIndex];
    if (itemA && itemB) {
      const updated = [...highlights];
      updated[index] = itemB;
      updated[targetIndex] = itemA;
      updateData({ highlights: updated });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-soft space-y-4">
        <div className="flex items-start sm:items-center justify-between gap-3 border-b border-border pb-3">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-base sm:text-lg text-foreground flex items-center gap-2">
              <Zap className="size-5 text-primary shrink-0" aria-hidden="true" />
              <span>Top Highlights Bar</span>
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Key credential cards featured horizontally right under the hero section.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddHighlight}
            className="min-h-9 inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary hover:opacity-90 px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-opacity cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Plus className="size-3.5 shrink-0" />
            <span>Add Highlight</span>
          </button>
        </div>

        <div className="space-y-3">
          {highlights.map((hl, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-border bg-surface/50 p-4 space-y-3 shadow-2xs"
            >
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <span className="text-xs font-mono font-bold text-primary">
                  Highlight #{idx + 1}
                </span>
                <div className="flex items-center gap-2">
                  <ReorderControls
                    index={idx}
                    total={highlights.length}
                    onMove={handleMoveHighlight}
                    label="highlight"
                  />
                  <button
                    type="button"
                    onClick={() => handleDeleteHighlight(idx)}
                    title="Delete highlight"
                    className="inline-flex size-9 sm:size-8 items-center justify-center rounded-lg border border-destructive/20 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground transition-colors cursor-pointer touch-manipulation"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 min-w-0">
                <div>
                  <label
                    htmlFor={`highlight-label-${idx}`}
                    className="block text-xs font-semibold text-muted-foreground mb-1"
                  >
                    Badge Label
                  </label>
                  <input
                    id={`highlight-label-${idx}`}
                    name={`highlight-label-${idx}`}
                    type="text"
                    value={hl.label}
                    onChange={(e) => {
                      const updated = [...highlights];
                      updated[idx] = { ...hl, label: e.target.value };
                      updateData({ highlights: updated });
                    }}
                    className="w-full rounded-md border border-border-strong bg-card px-3 py-2 text-xs font-medium text-foreground focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`highlight-detail-${idx}`}
                    className="block text-xs font-semibold text-muted-foreground mb-1"
                  >
                    Detail Text
                  </label>
                  <input
                    id={`highlight-detail-${idx}`}
                    name={`highlight-detail-${idx}`}
                    type="text"
                    value={hl.detail}
                    onChange={(e) => {
                      const updated = [...highlights];
                      updated[idx] = { ...hl, detail: e.target.value };
                      updateData({ highlights: updated });
                    }}
                    className="w-full rounded-md border border-border-strong bg-card px-3 py-2 text-xs text-foreground focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`highlight-section-${idx}`}
                    className="block text-xs font-semibold text-muted-foreground mb-1"
                  >
                    Click Scroll Target
                  </label>
                  <select
                    id={`highlight-section-${idx}`}
                    name={`highlight-section-${idx}`}
                    value={hl.section || "about"}
                    onChange={(e) => {
                      const updated = [...highlights];
                      updated[idx] = { ...hl, section: e.target.value };
                      updateData({ highlights: updated });
                    }}
                    className="w-full rounded-md border border-border-strong bg-card px-3 py-2 text-xs text-foreground focus:outline-none cursor-pointer"
                  >
                    {TARGET_SECTIONS.map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        {sec.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <IconPicker
                    label="Highlight Icon"
                    value={hl.icon || "star"}
                    onChange={(newIcon) => {
                      const updated = [...highlights];
                      updated[idx] = { ...hl, icon: newIcon };
                      updateData({ highlights: updated });
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
