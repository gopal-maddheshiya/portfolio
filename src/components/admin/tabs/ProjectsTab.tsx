import { useState, useMemo } from "react";
import {
  Briefcase,
  Plus,
  Trash2,
  Search,
  Star,
  ExternalLink,
  Github,
  ChevronDown,
  ChevronUp,
  Layers,
  RefreshCw,
} from "lucide-react";
import type { PortfolioData } from "@/lib/supabase";
import { PROJECTS, type Project } from "@/data/profile";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { TagListInput } from "@/components/admin/ui/TagListInput";
import { ImageUploader } from "@/components/admin/ui/ImageUploader";
import { ReorderControls } from "@/components/admin/ui/ReorderControls";
import { SectionHeadingEditor } from "@/components/admin/ui/SectionHeadingEditor";
import { toast } from "sonner";

interface ProjectsTabProps {
  data: PortfolioData;
  updateData: (updater: Partial<PortfolioData> | ((prev: PortfolioData) => PortfolioData)) => void;
}

const CATEGORY_PRESETS = [
  "Full-Stack & Cloud",
  "Full-Stack MERN",
  "AI & Full-Stack",
  "Backend & APIs",
  "Frontend",
];

export function ProjectsTab({ data, updateData }: ProjectsTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedCards, setExpandedCards] = useState<Set<number>>(() => new Set([0]));
  const [pendingDeleteIndex, setPendingDeleteIndex] = useState<number | null>(null);
  const [isSyncConfirmOpen, setIsSyncConfirmOpen] = useState(false);
  const projects = useMemo(() => data.projects || [], [data.projects]);

  const toggleExpanded = (index: number) => {
    setExpandedCards((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const handleAddProject = () => {
    const newProject: Project = {
      title: "New Flagship Project",
      year: new Date().getFullYear().toString(),
      category: "Full-Stack & Cloud",
      role: "Full-Stack Developer",
      summary: "Description of the project, architecture and impact.",
      problem: "Key problem solved by this project.",
      architecture: "Describe stack architecture, auth, API routes, and data modeling.",
      challenges: "Key technical challenge faced and how you resolved it.",
      impact: ["Measurable impact or key deliverable"],
      technologies: ["React.js", "Node.js", "MongoDB", "Tailwind CSS"],
      features: ["Core feature 1", "Core feature 2", "Responsive UI"],
      githubUrl: "https://github.com/gopal-maddheshiya",
      liveUrl: "",
      featured: false,
    };
    updateData({ projects: [newProject, ...projects] });
    setExpandedCards(new Set([0]));
    toast.success("New project card added at top! Fill in its details & Case Study.");
  };

  const handleDeleteProject = (originalIndex: number) => {
    setPendingDeleteIndex(originalIndex);
  };

  const confirmDeleteProject = () => {
    if (pendingDeleteIndex === null) return;
    updateData({ projects: projects.filter((_, i) => i !== pendingDeleteIndex) });
    toast.info("Project removed.");
  };

  const handleMoveProject = (originalIndex: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? originalIndex - 1 : originalIndex + 1;
    if (targetIndex < 0 || targetIndex >= projects.length) return;
    const itemA = projects[originalIndex];
    const itemB = projects[targetIndex];
    if (itemA && itemB) {
      const updated = [...projects];
      updated[originalIndex] = itemB;
      updated[targetIndex] = itemA;
      updateData({ projects: updated });
    }
  };

  // Filtered view for easy search
  const filteredProjects = useMemo(() => {
    if (!searchQuery.trim()) return projects.map((p, idx) => ({ project: p, originalIndex: idx }));
    const q = searchQuery.toLowerCase();
    return projects
      .map((p, idx) => ({ project: p, originalIndex: idx }))
      .filter(
        ({ project }) =>
          project.title.toLowerCase().includes(q) ||
          project.category?.toLowerCase().includes(q) ||
          project.technologies?.some((t) => t.toLowerCase().includes(q)) ||
          project.year.toLowerCase().includes(q),
      );
  }, [projects, searchQuery]);

  const handleSyncVerifiedCaseStudies = () => {
    setIsSyncConfirmOpen(true);
  };

  const executeSyncVerifiedCaseStudies = () => {
    const norm = (value?: string) => (value || "").trim().toLowerCase().replace(/\/+$/, "");
    let updatedCount = 0;

    const synced = projects.map((proj) => {
      const match = PROJECTS.find(
        (def) =>
          (proj.githubUrl && norm(def.githubUrl) === norm(proj.githubUrl)) ||
          norm(def.title) === norm(proj.title),
      );
      if (!match) return proj;
      updatedCount += 1;
      return {
        ...proj,
        role: match.role,
        summary: match.summary,
        problem: match.problem,
        architecture: match.architecture,
        challenges: match.challenges,
        features: [...match.features],
        impact: match.impact ? [...match.impact] : proj.impact,
        technologies: [...match.technologies],
      };
    });

    if (updatedCount === 0) {
      toast.info("No matching default projects found to sync.");
      return;
    }

    updateData({ projects: synced });
    toast.success(
      `Synced ${updatedCount} verified case ${updatedCount === 1 ? "study" : "studies"}! Click Save to publish.`,
    );
  };

  const allExpanded = projects.length > 0 && expandedCards.size >= projects.length;
  const toggleAllExpanded = () => {
    if (allExpanded) {
      setExpandedCards(new Set());
    } else {
      setExpandedCards(new Set(projects.map((_, idx) => idx)));
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <SectionHeadingEditor
        sectionKey="projects"
        sectionLabel="Projects Showcase"
        data={data}
        updateData={updateData}
      />

      {/* 1. Structured Two-Tier Header & Toolbar */}
      <div className="space-y-3.5">
        <div className="flex items-start sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-lg sm:text-xl text-foreground flex items-center gap-2">
              <Briefcase className="size-5 sm:size-6 text-primary shrink-0" />
              <span>Projects ({projects.length})</span>
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Edit project cards, Case Study architecture/impact, tech tags, and screenshots.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddProject}
            className="min-h-9 inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary hover:opacity-90 px-3.5 py-2 text-xs sm:text-sm font-semibold text-primary-foreground transition-opacity active:scale-[0.98] cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Plus className="size-4 shrink-0" />
            <span>Add</span>
            <span className="hidden sm:inline">Project</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          {/* Full-width balanced search */}
          <div className="relative flex-1 min-w-0">
            <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <input
              id="projects-search"
              name="projects-search"
              type="text"
              aria-label="Search projects"
              placeholder="Search projects by title, tech, or year..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-10 sm:min-h-9 pl-8 pr-3 py-2 rounded-lg border border-border bg-card text-sm sm:text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
          </div>

          {/* Balanced single-row utility actions */}
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 shrink-0">
            {projects.length > 1 && (
              <button
                type="button"
                onClick={toggleAllExpanded}
                className="min-h-10 sm:min-h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card hover:bg-secondary px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer whitespace-nowrap"
              >
                {allExpanded ? (
                  <ChevronUp className="size-3.5 shrink-0" />
                ) : (
                  <ChevronDown className="size-3.5 shrink-0" />
                )}
                <span>{allExpanded ? "Collapse All" : "Expand All"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSyncVerifiedCaseStudies}
              className={`${projects.length > 1 ? "" : "col-span-2 sm:col-span-1"} min-h-10 sm:min-h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border border-primary/35 bg-primary/10 hover:bg-primary/15 px-3 py-2 text-xs font-semibold text-primary transition-colors cursor-pointer whitespace-nowrap`}
            >
              <RefreshCw className="size-3.5 shrink-0" />
              <span className="sm:hidden">Sync Studies</span>
              <span className="hidden sm:inline">Sync Verified Case Studies</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Projects List */}
      {filteredProjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/60 p-8 sm:p-10 text-center flex flex-col items-center justify-center space-y-2">
          <p className="text-sm font-medium text-foreground">
            No projects match your search query.
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="text-xs text-primary underline cursor-pointer"
          >
            Clear Search Filter
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredProjects.map(({ project, originalIndex }) => {
            const isExpanded = searchQuery.trim().length > 0 || expandedCards.has(originalIndex);
            return (
              <div
                key={originalIndex}
                className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-soft space-y-5 relative"
              >
                {/* Card Header & Ordering Actions */}
                <div
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isExpanded ? "border-b border-border pb-3.5 sm:pb-4" : ""
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleExpanded(originalIndex)}
                    className="flex items-center gap-2.5 sm:gap-3 min-w-0 text-left flex-1 cursor-pointer group"
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground text-xs font-bold font-mono">
                      #{originalIndex + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display font-bold text-sm sm:text-base text-foreground group-hover:text-primary transition-colors truncate">
                          {project.title || "Untitled Project"}
                        </h3>
                        {project.featured && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 text-amber-500 text-[10px] font-semibold px-2 py-0.5 border border-amber-500/20 shrink-0">
                            <Star className="size-2.5 fill-amber-500" />
                            <span>Featured</span>
                          </span>
                        )}
                      </div>
                      {!isExpanded && (
                        <p className="text-[11px] font-mono text-muted-foreground truncate mt-0.5">
                          {project.category || "Full-Stack"} &bull; {project.year}
                          {project.role ? ` • ${project.role}` : ""}
                        </p>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center justify-between sm:justify-end gap-2 pt-2.5 border-t border-border/50 sm:border-none sm:pt-0 shrink-0">
                    <ReorderControls
                      index={originalIndex}
                      total={projects.length}
                      onMove={handleMoveProject}
                      label="project"
                    />
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleExpanded(originalIndex)}
                        aria-expanded={isExpanded}
                        title={isExpanded ? "Collapse project" : "Expand project"}
                        className="h-9 sm:h-8 inline-flex items-center gap-1 px-2.5 rounded-lg border border-border bg-surface text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer whitespace-nowrap touch-manipulation"
                      >
                        {isExpanded ? (
                          <ChevronUp className="size-3.5 shrink-0" />
                        ) : (
                          <ChevronDown className="size-3.5 shrink-0" />
                        )}
                        <span>{isExpanded ? "Hide" : "Edit"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProject(originalIndex)}
                        title="Delete Project"
                        aria-label="Delete project"
                        className="inline-flex size-9 sm:size-8 items-center justify-center rounded-lg border border-destructive/20 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground transition-colors cursor-pointer touch-manipulation"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <>
                    {/* Form Grid (grid-cols-1 + md:col-span-* prevents implicit columns at 640-767px) */}
                    <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-3 min-w-0">
                      <div className="md:col-span-2 min-w-0">
                        <label
                          htmlFor={`project-title-${originalIndex}`}
                          className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
                        >
                          Project Title
                        </label>
                        <input
                          id={`project-title-${originalIndex}`}
                          name={`project-title-${originalIndex}`}
                          type="text"
                          value={project.title}
                          onChange={(e) => {
                            const updated = [...projects];
                            updated[originalIndex] = { ...project, title: e.target.value };
                            updateData({ projects: updated });
                          }}
                          className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2.5 text-sm font-semibold text-foreground focus:border-primary focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`project-year-${originalIndex}`}
                          className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
                        >
                          Year
                        </label>
                        <input
                          id={`project-year-${originalIndex}`}
                          name={`project-year-${originalIndex}`}
                          type="text"
                          value={project.year}
                          onChange={(e) => {
                            const updated = [...projects];
                            updated[originalIndex] = { ...project, year: e.target.value };
                            updateData({ projects: updated });
                          }}
                          className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none font-mono"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`project-category-${originalIndex}`}
                          className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
                        >
                          Category Tag
                        </label>
                        <input
                          id={`project-category-${originalIndex}`}
                          name={`project-category-${originalIndex}`}
                          type="text"
                          value={project.category || ""}
                          placeholder="Full-Stack MERN, AI, Frontend"
                          onChange={(e) => {
                            const updated = [...projects];
                            updated[originalIndex] = { ...project, category: e.target.value };
                            updateData({ projects: updated });
                          }}
                          className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
                        />
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {CATEGORY_PRESETS.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => {
                                const updated = [...projects];
                                updated[originalIndex] = { ...project, category: preset };
                                updateData({ projects: updated });
                              }}
                              className={`rounded px-1.5 py-0.5 text-[10px] font-mono border transition-colors cursor-pointer ${
                                project.category === preset
                                  ? "bg-primary/15 border-primary/35 text-primary font-semibold"
                                  : "bg-surface border-border text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor={`project-role-${originalIndex}`}
                          className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
                        >
                          Your Role (Case Study)
                        </label>
                        <input
                          id={`project-role-${originalIndex}`}
                          name={`project-role-${originalIndex}`}
                          type="text"
                          value={project.role || ""}
                          placeholder="e.g. Lead Full-Stack Architect"
                          onChange={(e) => {
                            const updated = [...projects];
                            updated[originalIndex] = { ...project, role: e.target.value };
                            updateData({ projects: updated });
                          }}
                          className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
                        />
                      </div>

                      <div className="space-y-3">
                        <div>
                          <label
                            htmlFor={`project-github-${originalIndex}`}
                            className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
                          >
                            GitHub Repo URL
                          </label>
                          <div className="relative">
                            <input
                              id={`project-github-${originalIndex}`}
                              name={`project-github-${originalIndex}`}
                              type="text"
                              value={project.githubUrl}
                              onChange={(e) => {
                                const updated = [...projects];
                                updated[originalIndex] = { ...project, githubUrl: e.target.value };
                                updateData({ projects: updated });
                              }}
                              className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2 text-xs text-foreground focus:border-primary focus:outline-none font-mono pr-8"
                            />
                            {project.githubUrl && (
                              <a
                                href={project.githubUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
                              >
                                <Github className="size-3.5" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="md:col-span-3 min-w-0">
                        <label
                          htmlFor={`project-live-${originalIndex}`}
                          className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
                        >
                          Live Demo URL (Optional)
                        </label>
                        <div className="relative">
                          <input
                            id={`project-live-${originalIndex}`}
                            name={`project-live-${originalIndex}`}
                            type="text"
                            value={project.liveUrl || ""}
                            placeholder="https://..."
                            onChange={(e) => {
                              const updated = [...projects];
                              updated[originalIndex] = { ...project, liveUrl: e.target.value };
                              updateData({ projects: updated });
                            }}
                            className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2 text-xs text-foreground focus:border-primary focus:outline-none font-mono pr-8"
                          />
                          {project.liveUrl && (
                            <a
                              href={project.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
                            >
                              <ExternalLink className="size-3.5" />
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="md:col-span-3 min-w-0">
                        <label
                          htmlFor={`project-summary-${originalIndex}`}
                          className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
                        >
                          Summary / Elevator Pitch
                        </label>
                        <textarea
                          id={`project-summary-${originalIndex}`}
                          name={`project-summary-${originalIndex}`}
                          rows={2}
                          value={project.summary}
                          onChange={(e) => {
                            const updated = [...projects];
                            updated[originalIndex] = { ...project, summary: e.target.value };
                            updateData({ projects: updated });
                          }}
                          className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none min-h-[65px]"
                        />
                      </div>

                      {/* Case Study Engineering Breakdown Panel */}
                      <div className="md:col-span-3 min-w-0 rounded-xl border border-primary/20 bg-primary/[0.03] p-3.5 sm:p-4 space-y-4">
                        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                          <Layers className="size-4" />
                          <span>Case Study Deep Dive (Shown in Project Case Study Modal)</span>
                        </div>

                        <div>
                          <label
                            htmlFor={`project-problem-${originalIndex}`}
                            className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
                          >
                            Problem &amp; Goal Statement
                          </label>
                          <textarea
                            id={`project-problem-${originalIndex}`}
                            name={`project-problem-${originalIndex}`}
                            rows={2}
                            value={project.problem || ""}
                            onChange={(e) => {
                              const updated = [...projects];
                              updated[originalIndex] = { ...project, problem: e.target.value };
                              updateData({ projects: updated });
                            }}
                            className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2 text-xs sm:text-sm text-foreground focus:border-primary focus:outline-none min-h-[60px]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`project-architecture-${originalIndex}`}
                            className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
                          >
                            Architecture &amp; Technical Approach
                          </label>
                          <textarea
                            id={`project-architecture-${originalIndex}`}
                            name={`project-architecture-${originalIndex}`}
                            rows={4}
                            value={project.architecture || ""}
                            placeholder="Explain how frontend, APIs, database schema/RLS, caching, or AI pipeline connect..."
                            onChange={(e) => {
                              const updated = [...projects];
                              updated[originalIndex] = { ...project, architecture: e.target.value };
                              updateData({ projects: updated });
                            }}
                            className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2 text-xs sm:text-sm leading-relaxed text-foreground focus:border-primary focus:outline-none min-h-[100px]"
                          />
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            Separate paragraphs with a blank line for cleaner Case Study reading.
                          </p>
                        </div>

                        <div>
                          <label
                            htmlFor={`project-challenges-${originalIndex}`}
                            className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
                          >
                            Key Engineering Challenge &amp; Solution
                          </label>
                          <textarea
                            id={`project-challenges-${originalIndex}`}
                            name={`project-challenges-${originalIndex}`}
                            rows={4}
                            value={project.challenges || ""}
                            placeholder="Describe one tricky technical bottleneck or trade-off and how you solved it..."
                            onChange={(e) => {
                              const updated = [...projects];
                              updated[originalIndex] = { ...project, challenges: e.target.value };
                              updateData({ projects: updated });
                            }}
                            className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2 text-xs sm:text-sm leading-relaxed text-foreground focus:border-primary focus:outline-none min-h-[100px]"
                          />
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            Separate paragraphs with a blank line for cleaner Case Study reading.
                          </p>
                        </div>

                        <div>
                          <label
                            htmlFor={`project-impact-${originalIndex}`}
                            className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
                          >
                            Outcomes &amp; Impact Bullets (One point per line)
                          </label>
                          <textarea
                            id={`project-impact-${originalIndex}`}
                            name={`project-impact-${originalIndex}`}
                            rows={3}
                            value={(project.impact || []).join("\n")}
                            placeholder="Reduced billing errors&#10;Realtime sync across users"
                            onChange={(e) => {
                              const updated = [...projects];
                              updated[originalIndex] = {
                                ...project,
                                impact: e.target.value.split("\n"),
                              };
                              updateData({ projects: updated });
                            }}
                            className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2 text-xs sm:text-sm text-foreground focus:border-primary focus:outline-none min-h-[70px]"
                          />
                        </div>
                      </div>

                      {/* Technologies with TagListInput */}
                      <div className="md:col-span-3 min-w-0">
                        <TagListInput
                          label="Technologies &amp; Libraries"
                          tags={project.technologies || []}
                          onChange={(newTechs) => {
                            const updated = [...projects];
                            updated[originalIndex] = { ...project, technologies: newTechs };
                            updateData({ projects: updated });
                          }}
                          placeholder="Add technology (e.g. React.js, Express.js)..."
                          badgeColorClass="bg-primary/10 text-primary border-primary/20"
                          helpText="Key technology pills displayed on the project card."
                        />
                      </div>

                      {/* Key Features (One per line) */}
                      <div className="md:col-span-3 min-w-0">
                        <label
                          htmlFor={`project-features-${originalIndex}`}
                          className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
                        >
                          Key Features List (One feature per line)
                        </label>
                        <textarea
                          id={`project-features-${originalIndex}`}
                          name={`project-features-${originalIndex}`}
                          rows={3}
                          value={(project.features || []).join("\n")}
                          onChange={(e) => {
                            const updated = [...projects];
                            updated[originalIndex] = {
                              ...project,
                              features: e.target.value.split("\n"),
                            };
                            updateData({ projects: updated });
                          }}
                          placeholder="Feature 1&#10;Feature 2&#10;Feature 3"
                          className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none font-sans min-h-[85px]"
                        />
                      </div>

                      {/* Project Screenshot using ImageUploader */}
                      <div className="md:col-span-3 min-w-0">
                        <ImageUploader
                          label="Project Screenshot / Cover Image"
                          value={project.image || ""}
                          onChange={(url) => {
                            const updated = [...projects];
                            updated[originalIndex] = { ...project, image: url };
                            updateData({ projects: updated });
                          }}
                          folder="projects"
                          aspectRatio="video"
                          aspectRatioLabel="Recommended: 16:9 Landscape (1280 × 720 px)"
                          helpText="Upload a crisp screenshot of your live UI. Saves directly to Cloud Storage."
                        />
                      </div>

                      {/* Featured Flagship Checkbox */}
                      <div className="md:col-span-3 min-w-0 flex items-start sm:items-center gap-2.5 pt-1">
                        <input
                          type="checkbox"
                          id={`featured-${originalIndex}`}
                          name={`featured-${originalIndex}`}
                          checked={Boolean(project.featured)}
                          onChange={(e) => {
                            const updated = [...projects];
                            updated[originalIndex] = { ...project, featured: e.target.checked };
                            updateData({ projects: updated });
                          }}
                          className="rounded border-border text-primary focus:ring-primary size-4.5 mt-0.5 sm:mt-0 shrink-0 cursor-pointer"
                        />
                        <label
                          htmlFor={`featured-${originalIndex}`}
                          className="text-xs sm:text-sm text-foreground font-semibold cursor-pointer flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0"
                        >
                          <span>Mark as Featured Flagship Project</span>
                          <span className="text-xs text-muted-foreground font-normal">
                            (Shown with Featured badge on portfolio)
                          </span>
                        </label>
                      </div>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={pendingDeleteIndex !== null}
        title="Delete project?"
        description={`Remove "${pendingDeleteIndex !== null ? projects[pendingDeleteIndex]?.title || "this project" : "this project"}" from your Projects?`}
        confirmLabel="Delete"
        onConfirm={confirmDeleteProject}
        onCancel={() => setPendingDeleteIndex(null)}
      />

      <ConfirmDialog
        open={isSyncConfirmOpen}
        tone="primary"
        title="Sync verified case studies?"
        description="Updates matching projects with detailed case studies from GitHub. Your uploaded screenshots, featured flags, order, live URLs, and extra custom projects stay untouched."
        confirmLabel="Sync Case Studies"
        onConfirm={executeSyncVerifiedCaseStudies}
        onCancel={() => setIsSyncConfirmOpen(false)}
      />
    </div>
  );
}
