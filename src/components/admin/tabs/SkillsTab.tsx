import { useMemo, useState } from "react";
import { Layers, Plus, Trash2, Star, X, RotateCcw } from "lucide-react";
import type { PortfolioData } from "@/lib/supabase";
import type { SkillGroup } from "@/data/profile";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { TagListInput } from "@/components/admin/ui/TagListInput";
import { ReorderControls } from "@/components/admin/ui/ReorderControls";
import { SectionHeadingEditor } from "@/components/admin/ui/SectionHeadingEditor";
import { toast } from "sonner";

interface SkillsTabProps {
  data: PortfolioData;
  updateData: (updater: Partial<PortfolioData> | ((prev: PortfolioData) => PortfolioData)) => void;
}

export function SkillsTab({ data, updateData }: SkillsTabProps) {
  const [pendingDeleteIndex, setPendingDeleteIndex] = useState<number | null>(null);
  const skillGroups = useMemo(() => data.skillGroups || [], [data.skillGroups]);
  const featuredSkills = useMemo(() => data.featuredSkills || [], [data.featuredSkills]);

  const allAvailableSkills = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    skillGroups.forEach((group) => {
      (group.skills || []).forEach((skill) => {
        const key = skill.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          list.push(skill);
        }
      });
    });
    return list;
  }, [skillGroups]);

  const allAvailableSkillsSet = useMemo(
    () => new Set(allAvailableSkills.map((skill) => skill.trim().toLowerCase())),
    [allAvailableSkills],
  );

  const pruneOrphanedPins = (nextGroups: SkillGroup[], currentPins: string[]) => {
    const valid = new Set<string>();
    nextGroups.forEach((g) => (g.skills || []).forEach((s) => valid.add(s.trim().toLowerCase())));
    return currentPins.filter((pin) => valid.has(pin.trim().toLowerCase()));
  };

  const toggleFeaturedSkill = (skill: string) => {
    const existsIndex = featuredSkills.findIndex((s) => s.toLowerCase() === skill.toLowerCase());
    if (existsIndex >= 0) {
      updateData({
        featuredSkills: featuredSkills.filter((_, idx) => idx !== existsIndex),
      });
      return;
    }
    if (featuredSkills.length >= 8) {
      toast.error("Core Stack holds up to 8 cards. Remove one first to swap it.");
      return;
    }
    updateData({ featuredSkills: [...featuredSkills, skill] });
  };

  const moveFeaturedSkill = (index: number, direction: "up" | "down") => {
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= featuredSkills.length) return;
    const itemA = featuredSkills[index];
    const itemB = featuredSkills[target];
    if (itemA && itemB) {
      const updated = [...featuredSkills];
      updated[index] = itemB;
      updated[target] = itemA;
      updateData({ featuredSkills: updated });
    }
  };

  const handleAddSkillGroup = () => {
    const newGroup: SkillGroup = {
      title: "New Tech Category",
      skills: ["Skill 1", "Skill 2"],
      primary: false,
    };
    updateData({ skillGroups: [...skillGroups, newGroup] });
    toast.success("New technical category added!");
  };

  const handleDeleteSkillGroup = (index: number) => {
    setPendingDeleteIndex(index);
  };

  const confirmDeleteSkillGroup = () => {
    if (pendingDeleteIndex === null) return;
    const nextGroups = skillGroups.filter((_, i) => i !== pendingDeleteIndex);
    const nextPins = pruneOrphanedPins(nextGroups, featuredSkills);
    updateData({ skillGroups: nextGroups, featuredSkills: nextPins });
    toast.info("Category removed.");
  };

  const handleMoveSkillGroup = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= skillGroups.length) return;
    const itemA = skillGroups[index];
    const itemB = skillGroups[targetIndex];
    if (itemA && itemB) {
      const updated = [...skillGroups];
      updated[index] = itemB;
      updated[targetIndex] = itemA;
      updateData({ skillGroups: updated });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <SectionHeadingEditor
        sectionKey="skills"
        sectionLabel="Skills & Tech Stack"
        data={data}
        updateData={updateData}
      />

      {/* Core Stack Showcase Picker */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-soft space-y-4">
        <div className="flex items-start sm:items-center justify-between gap-3 border-b border-border pb-3">
          <div className="min-w-0">
            <h3 className="font-display font-bold text-base sm:text-lg text-foreground flex items-center gap-2">
              <Layers className="size-5 text-primary shrink-0" aria-hidden="true" />
              <span>Core Stack ({featuredSkills.length}/8)</span>
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Choose up to 8 headline technologies displayed in the default Core Stack tab (leave
              empty for automatic priority selection).
            </p>
          </div>
          {featuredSkills.length > 0 && (
            <button
              type="button"
              onClick={() => updateData({ featuredSkills: [] })}
              className="min-h-9 inline-flex items-center justify-center gap-1 rounded-lg border border-border bg-surface hover:bg-secondary px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <RotateCcw className="size-3 shrink-0" />
              <span>Auto Top 8</span>
            </button>
          )}
        </div>

        {/* Selected Order List */}
        {featuredSkills.length > 0 ? (
          <div className="space-y-2">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Pinned Core Stack Order
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 min-w-0">
              {featuredSkills.map((skill, sIdx) => {
                const isOrphaned = !allAvailableSkillsSet.has(skill.trim().toLowerCase());
                return (
                  <div
                    key={`${skill}-${sIdx}`}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                      isOrphaned
                        ? "border-amber-500/40 bg-amber-500/10"
                        : "border-primary/25 bg-primary/5"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[11px] font-bold text-primary">
                        #{sIdx + 1}
                      </span>
                      <span className="text-xs font-semibold text-foreground truncate">
                        {skill}
                      </span>
                      {isOrphaned ? (
                        <span className="shrink-0 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                          Not in categories
                        </span>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <ReorderControls
                        index={sIdx}
                        total={featuredSkills.length}
                        onMove={moveFeaturedSkill}
                        label="core skill"
                      />
                      <button
                        type="button"
                        onClick={() => toggleFeaturedSkill(skill)}
                        title={`Remove ${skill} from Core Stack`}
                        aria-label={`Remove ${skill} from Core Stack`}
                        className="inline-flex size-9 sm:size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-destructive transition-colors cursor-pointer touch-manipulation"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-border bg-surface/40 px-3.5 py-2.5 text-xs text-muted-foreground">
            Auto mode active: automatically showcases Java, React, TypeScript, Tailwind, Node.js,
            Express, MongoDB, and Supabase. Click any skill below to customize manually.
          </p>
        )}

        {/* Quick Toggle Pool */}
        <div>
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
            Click Skills Below to Pin / Unpin
          </span>
          <div className="flex flex-wrap gap-1.5">
            {allAvailableSkills.map((skill) => {
              const isPinned = featuredSkills.some((s) => s.toLowerCase() === skill.toLowerCase());
              return (
                <button
                  key={skill}
                  type="button"
                  onClick={() => toggleFeaturedSkill(skill)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-mono transition-colors cursor-pointer ${
                    isPinned
                      ? "border-primary bg-primary text-primary-foreground font-semibold shadow-2xs"
                      : "border-border bg-surface/60 text-muted-foreground hover:text-foreground hover:border-border-strong"
                  }`}
                >
                  <span>{skill}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex items-start sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display font-bold text-lg sm:text-xl text-foreground flex items-center gap-2">
            <Layers className="size-5 sm:size-6 text-primary shrink-0" />
            <span>Skill Groups ({skillGroups.length})</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Manage skill categories, Primary category priority for Auto Core Stack, and individual
            skill tags.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddSkillGroup}
          className="min-h-9 inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary hover:opacity-90 px-3.5 py-2 text-xs sm:text-sm font-semibold text-primary-foreground transition-opacity cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Plus className="size-4 shrink-0" />
          <span>Add</span>
          <span className="hidden sm:inline">Category</span>
        </button>
      </div>

      <div className="space-y-5">
        {skillGroups.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border px-4 py-8 text-center text-xs text-muted-foreground">
            No skill categories yet. Click &ldquo;Add Category&rdquo; above to add one.
          </p>
        ) : null}
        {skillGroups.map((group, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-soft space-y-4"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-mono font-bold text-primary">
                  Category #{idx + 1}
                </span>
                {group.primary && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary text-[11px] font-semibold px-2 py-0.5 border border-primary/20">
                    <Star className="size-3 fill-primary" />
                    <span>Primary Group</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <ReorderControls
                  index={idx}
                  total={skillGroups.length}
                  onMove={handleMoveSkillGroup}
                  label="skill category"
                />
                <button
                  type="button"
                  onClick={() => handleDeleteSkillGroup(idx)}
                  title="Delete category"
                  className="inline-flex size-9 sm:size-8 items-center justify-center rounded-lg border border-destructive/20 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground transition-colors cursor-pointer touch-manipulation"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 min-w-0">
              <div>
                <label
                  htmlFor={`skill-category-title-${idx}`}
                  className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
                >
                  Category Title
                </label>
                <input
                  id={`skill-category-title-${idx}`}
                  name={`skill-category-title-${idx}`}
                  type="text"
                  value={group.title}
                  onChange={(e) => {
                    const updated = [...skillGroups];
                    updated[idx] = { ...group, title: e.target.value };
                    updateData({ skillGroups: updated });
                  }}
                  className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2.5 text-sm font-semibold text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex items-start sm:items-center gap-2.5 pt-1 sm:pt-6">
                <input
                  type="checkbox"
                  id={`primary-skill-${idx}`}
                  name={`primary-skill-${idx}`}
                  checked={group.primary}
                  onChange={(e) => {
                    const updated = [...skillGroups];
                    updated[idx] = { ...group, primary: e.target.checked };
                    updateData({ skillGroups: updated });
                  }}
                  className="rounded border-border text-primary size-4.5 cursor-pointer"
                />
                <label
                  htmlFor={`primary-skill-${idx}`}
                  className="text-xs text-foreground font-semibold cursor-pointer"
                >
                  Mark as Primary Category (Auto Core Stack picks from Primary first)
                </label>
              </div>

              <div className="sm:col-span-2">
                <TagListInput
                  label="Skills in this Category"
                  tags={group.skills || []}
                  onChange={(newSkills) => {
                    const updated = [...skillGroups];
                    updated[idx] = { ...group, skills: newSkills };
                    const nextPins = pruneOrphanedPins(updated, featuredSkills);
                    updateData({ skillGroups: updated, featuredSkills: nextPins });
                  }}
                  placeholder="Add skill (e.g. Java, Spring Boot, React) and press Enter..."
                  badgeColorClass="bg-secondary text-foreground border-border"
                  helpText="Click ✕ on any badge to remove. Add or paste comma-separated skills."
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={pendingDeleteIndex !== null}
        title="Delete skill category?"
        description={`Remove "${pendingDeleteIndex !== null ? skillGroups[pendingDeleteIndex]?.title || "skill group" : "skill group"}" and any orphaned Core Stack pins?`}
        confirmLabel="Delete"
        onConfirm={confirmDeleteSkillGroup}
        onCancel={() => setPendingDeleteIndex(null)}
      />
    </div>
  );
}
