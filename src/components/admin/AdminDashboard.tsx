import { useState, useEffect, type ComponentType } from "react";
import {
  Save,
  ExternalLink,
  LogOut,
  User,
  BookOpen,
  Briefcase,
  Layers,
  Code2,
  Award,
  Zap,
  Mail,
  Camera,
  HelpCircle,
  Bot,
  Settings,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Search,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import { ThemeToggleButton } from "@/components/common/ThemeToggleButton";
import { usePortfolio } from "@/context/PortfolioContext";

// Tabs
import { HeroTab } from "@/components/admin/tabs/HeroTab";
import { AboutTab } from "@/components/admin/tabs/AboutTab";
import { ProjectsTab } from "@/components/admin/tabs/ProjectsTab";
import { SkillsTab } from "@/components/admin/tabs/SkillsTab";
import { DsaTab } from "@/components/admin/tabs/DsaTab";
import { CertificationsTab } from "@/components/admin/tabs/CertificationsTab";
import { GalleryTab } from "@/components/admin/tabs/GalleryTab";
import { HighlightsTab } from "@/components/admin/tabs/HighlightsTab";
import { FaqTab } from "@/components/admin/tabs/FaqTab";
import { ContactTab } from "@/components/admin/tabs/ContactTab";
import { ChatbotTab } from "@/components/admin/tabs/ChatbotTab";
import { SettingsTab } from "@/components/admin/tabs/SettingsTab";

interface AdminDashboardProps {
  onSignOut: () => void;
  userEmail: string;
}

export type TabType =
  | "hero"
  | "about"
  | "projects"
  | "skills"
  | "dsa"
  | "certifications"
  | "gallery"
  | "highlights"
  | "faq"
  | "contact"
  | "chatbot"
  | "settings";

interface NavGroup {
  groupTitle: string;
  items: Array<{
    id: TabType;
    label: string;
    icon: ComponentType<{ className?: string }>;
    count?: number | undefined;
    sectionHash?: string | undefined;
    description: string;
  }>;
}

export function AdminDashboard({ onSignOut, userEmail }: AdminDashboardProps) {
  const {
    data,
    updateData,
    saveData,
    resetToDefaults,
    discardChanges,
    isSaving,
    isDirty,
    isAutoSavePaused,
  } = usePortfolio();
  const [activeTab, setActiveTab] = useState<TabType>("hero");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Debounced auto-save: persist user edits 2.5s after typing stops, but never auto-publish a factory reset.
  useEffect(() => {
    if (!isDirty || isSaving || isAutoSavePaused) return;

    const timer = setTimeout(() => {
      saveData();
    }, 2500);

    return () => clearTimeout(timer);
  }, [data, isDirty, isSaving, isAutoSavePaused, saveData]);

  // Global Ctrl+S / Cmd+S Save Shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveData();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [saveData]);

  // Warn before unloading browser tab while edits are pending
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  // Close mobile drawer on resize to desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Lock body scroll and allow Escape key dismissal while mobile drawer is open
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isMobileMenuOpen]);

  const handleDiscardReset = async () => {
    setIsRestoring(true);
    try {
      await discardChanges();
    } finally {
      setIsRestoring(false);
    }
  };

  const navGroups: NavGroup[] = [
    {
      groupTitle: "Profile & Identity",
      items: [
        {
          id: "hero",
          label: "Hero & Identity",
          icon: User,
          sectionHash: "#top",
          description: "Hero headline, rotating roles, monogram, photo & links",
        },
        {
          id: "about",
          label: "About & Education",
          icon: BookOpen,
          sectionHash: "#about",
          description: "Bio story, Core Pillars, snapshot stats & university",
        },
      ],
    },
    {
      groupTitle: "Portfolio Content",
      items: [
        {
          id: "projects",
          label: "Projects & Case Studies",
          icon: Briefcase,
          count: data.projects?.length,
          sectionHash: "#projects",
          description: "Projects, Case Study architecture/impact, tech & links",
        },
        {
          id: "skills",
          label: "Skills & Core Stack",
          icon: Layers,
          count: data.skillGroups?.length,
          sectionHash: "#skills",
          description: "Core Stack pinned showcase cards & category skill tabs",
        },
        {
          id: "dsa",
          label: "DSA & Coding Profiles",
          icon: Code2,
          sectionHash: "#dsa",
          description: "Problem metrics, difficulty, topics & coding platforms",
        },
      ],
    },
    {
      groupTitle: "Credentials & Media",
      items: [
        {
          id: "certifications",
          label: "Certifications",
          icon: Award,
          count: data.certifications?.length,
          sectionHash: "#certifications",
          description: "Verified certificates, contest wins & PDF files",
        },
        {
          id: "gallery",
          label: "Academic Gallery",
          icon: Camera,
          count: (data.academicGallery || []).length,
          sectionHash: "#gallery",
          description: "Hackathon photos, demo videos & context notes",
        },
        {
          id: "highlights",
          label: "Top Highlights",
          icon: Zap,
          count: (data.highlights || []).length,
          sectionHash: "#main",
          description: "Credential & focus marquee strip below Hero",
        },
        {
          id: "faq",
          label: "FAQ & Knowledge Base",
          icon: HelpCircle,
          count: (data.faqs || []).length,
          sectionHash: "#faq",
          description: "Interactive Q&As & Schema.org FAQPage structured data",
        },
      ],
    },
    {
      groupTitle: "Configuration & SEO",
      items: [
        {
          id: "contact",
          label: "Contact, Resume & Footer",
          icon: Mail,
          sectionHash: "#contact",
          description: "Contact availability, Resume CTA & Footer tagline",
        },
        {
          id: "chatbot",
          label: "AI Assistant",
          icon: Bot,
          description: "Enable/disable Ask Gopal, welcome text & starter prompts",
        },
        {
          id: "settings",
          label: "SEO & Backups",
          icon: Settings,
          description: "Meta tags, 1-click JSON backup & restore",
        },
      ],
    },
  ];

  // Filter navigation items by live search
  const filteredNavGroups = navGroups
    .map((group) => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return group;
      const filteredItems = group.items.filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          group.groupTitle.toLowerCase().includes(q),
      );
      return { ...group, items: filteredItems };
    })
    .filter((group) => group.items.length > 0);

  const defaultGroup = navGroups[0]!;
  const defaultItem = defaultGroup.items[0]!;

  const allNavItems = navGroups.flatMap((g) => g.items);
  const currentTabIndex = Math.max(
    0,
    allNavItems.findIndex((item) => item.id === activeTab),
  );
  const prevTabItem = currentTabIndex > 0 ? allNavItems[currentTabIndex - 1] : null;
  const nextTabItem =
    currentTabIndex < allNavItems.length - 1 ? allNavItems[currentTabIndex + 1] : null;

  const currentTabGroup =
    navGroups.find((g) => g.items.some((item) => item.id === activeTab)) ?? defaultGroup;

  const currentTabItem = allNavItems[currentTabIndex] ?? defaultItem;

  const CurrentTabIcon = currentTabItem.icon;

  const handleSelectTab = (tabId: TabType) => {
    setActiveTab(tabId);
    setIsMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row overflow-x-clip">
      {/* ─── 1. FIXED LEFT SIDEBAR (DESKTOP) ─── */}
      <aside className="hidden md:flex flex-col w-64 lg:w-68 border-r border-border/80 bg-card h-screen fixed inset-y-0 left-0 z-40 select-none">
        {/* Brand / Studio Header */}
        <div className="px-4 py-4 border-b border-border/70">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-display font-bold text-base shrink-0">
              G
            </div>
            <div className="min-w-0">
              <h1 className="font-display font-bold text-sm tracking-tight text-foreground truncate">
                Portfolio Studio
              </h1>
              <p
                className="text-[11px] text-muted-foreground font-mono truncate mt-0.5"
                title={userEmail}
              >
                {userEmail || "Admin"}
              </p>
            </div>
          </div>
        </div>

        {/* Live Filter / Search Input */}
        <div className="px-3.5 pt-3 pb-2">
          <div className="relative">
            <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <input
              id="admin-sidebar-search"
              name="admin-sidebar-search"
              type="text"
              aria-label="Search sections"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search sections..."
              className="w-full min-h-9 pl-8 pr-7 py-1.5 rounded-lg border border-border/80 bg-surface/60 text-xs text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary/60 transition-colors font-sans"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                aria-label="Clear filter"
              >
                <X className="size-3" />
              </button>
            )}
          </div>
        </div>

        {/* Navigation List (Scrollable, Independent from page) */}
        <nav className="flex-1 min-h-0 overflow-y-auto px-3 py-1.5 space-y-3 [scrollbar-width:thin] [scrollbar-color:var(--color-border)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border/60 hover:[&::-webkit-scrollbar-thumb]:bg-border">
          {filteredNavGroups.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-muted-foreground">
              No section matching &ldquo;{searchQuery}&rdquo;
            </div>
          ) : (
            filteredNavGroups.map((group) => (
              <div key={group.groupTitle} className="space-y-0.5">
                <div className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/75 mb-1">
                  {group.groupTitle}
                </div>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-current={isActive ? "page" : undefined}
                        onClick={() => handleSelectTab(item.id)}
                        className={`w-full group relative flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors duration-150 cursor-pointer text-left ${
                          isActive
                            ? "bg-primary text-primary-foreground font-semibold"
                            : "text-muted-foreground hover:text-foreground hover:bg-secondary/75"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`size-4 shrink-0 transition-colors ${
                              isActive
                                ? "text-primary-foreground"
                                : "text-muted-foreground group-hover:text-foreground"
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </div>

                        {item.count !== undefined ? (
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-semibold shrink-0 leading-none ${
                              isActive
                                ? "bg-black/15 text-primary-foreground"
                                : "bg-secondary text-muted-foreground"
                            }`}
                          >
                            {item.count}
                          </span>
                        ) : isActive ? (
                          <ChevronRight className="size-3.5 opacity-75 shrink-0" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </nav>

        {/* Sidebar Footer Controls */}
        <div className="p-3 border-t border-border/70">
          <button
            type="button"
            onClick={onSignOut}
            className="w-full min-h-9 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
          >
            <LogOut className="size-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ─── 2. MOBILE DRAWER OVERLAY ─── */}
      {isMobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          />

          {/* Drawer Menu */}
          <div className="relative w-[84%] max-w-xs bg-card border-r border-border h-full flex flex-col z-10 shadow-2xl animate-in slide-in-from-left duration-200">
            <div className="p-4 border-b border-border flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="size-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm shrink-0">
                  G
                </div>
                <div className="min-w-0">
                  <span className="font-display font-bold text-sm block truncate">
                    Portfolio Studio
                  </span>
                  <span className="text-[10px] font-mono text-muted-foreground block truncate">
                    {userEmail || "Admin"}
                  </span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setIsMobileMenuOpen(false)}
                className="inline-flex size-9 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Mobile Filter Input */}
            <div className="p-3 border-b border-border/60">
              <div className="relative">
                <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                <input
                  id="admin-mobile-search"
                  name="admin-mobile-search"
                  type="text"
                  aria-label="Filter sections"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter sections..."
                  className="w-full min-h-10 pl-8 pr-8 py-2 rounded-lg border border-border/80 bg-surface/60 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear filter"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
            </div>

            <nav className="flex-1 min-h-0 overflow-y-auto p-3 space-y-4 overscroll-contain">
              {filteredNavGroups.length === 0 ? (
                <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                  No section matching &ldquo;{searchQuery}&rdquo;
                </div>
              ) : (
                filteredNavGroups.map((group) => (
                  <div key={group.groupTitle} className="space-y-1">
                    <div className="px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                      {group.groupTitle}
                    </div>
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-current={isActive ? "page" : undefined}
                          onClick={() => handleSelectTab(item.id)}
                          className={`w-full min-h-11 flex items-center justify-between rounded-lg px-3 py-2.5 text-xs font-medium cursor-pointer text-left ${
                            isActive
                              ? "bg-primary text-primary-foreground font-semibold"
                              : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Icon className="size-4 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </div>
                          {item.count !== undefined && (
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-semibold leading-none shrink-0 ${
                                isActive
                                  ? "bg-black/15 text-primary-foreground"
                                  : "bg-secondary text-muted-foreground"
                              }`}
                            >
                              {item.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </nav>

            <div className="p-3 border-t border-border space-y-1.5">
              <a
                href={`/${currentTabItem.sectionHash || ""}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  if (isDirty && !isAutoSavePaused) saveData();
                  setIsMobileMenuOpen(false);
                }}
                className="w-full min-h-11 flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:text-primary hover:bg-primary/10 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <ExternalLink className="size-4 text-primary" />
                  <span>Preview Live Site</span>
                </div>
                <span className="text-[10px] font-mono text-muted-foreground">↗</span>
              </a>
              <button
                type="button"
                onClick={onSignOut}
                className="w-full min-h-11 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-destructive hover:bg-destructive/10 cursor-pointer"
              >
                <LogOut className="size-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── 3. MAIN WORKSPACE AREA ─── */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen md:pl-64 lg:pl-68">
        {/* Sticky Workspace Top Header — clean single row on both mobile and desktop */}
        <header className="sticky top-0 z-30 border-b border-border/75 bg-card/98 lg:bg-card/92 lg:backdrop-blur-md px-3.5 sm:px-6 lg:px-8 py-2.5 sm:py-3">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-2.5 sm:gap-4">
            {/* Left: Mobile hamburger + Active Section Title */}
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(true)}
                className="md:hidden inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface/60 text-foreground hover:bg-secondary cursor-pointer touch-manipulation"
                aria-label="Open navigation menu"
              >
                <Menu className="size-4.5" />
              </button>

              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="hidden sm:flex size-9 rounded-lg bg-primary/10 border border-primary/20 text-primary items-center justify-center shrink-0">
                  <CurrentTabIcon className="size-4" />
                </div>
                <div className="min-w-0">
                  <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-muted-foreground font-mono truncate">
                    <span>{currentTabGroup.groupTitle}</span>
                  </div>
                  <h2 className="font-display font-bold text-sm sm:text-base text-foreground tracking-tight truncate">
                    {currentTabItem.label}
                  </h2>
                </div>
              </div>
            </div>

            {/* Right: Minimal Quick Actions (No dangerous Reset button here!) */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Desktop Sync Status (shown only during active changes) */}
              {(isSaving || isDirty) && (
                <div className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono border border-border/80 bg-surface/60">
                  <span
                    className={`size-1.5 rounded-full bg-amber-500 ${isSaving ? "animate-pulse" : ""}`}
                  />
                  <span className="text-amber-600 dark:text-amber-400">
                    {isSaving ? "Saving..." : isAutoSavePaused ? "Reset preview" : "Auto-saving"}
                  </span>
                </div>
              )}

              <ThemeToggleButton className="size-9 sm:size-8 rounded-lg border border-border bg-surface/60 hover:bg-secondary text-foreground transition-colors" />

              {/* Preview button on tablet/desktop (lives inside drawer on mobile) */}
              <a
                href={`/${currentTabItem.sectionHash || ""}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  if (isDirty && !isAutoSavePaused) {
                    saveData();
                  }
                }}
                title={
                  currentTabItem.sectionHash
                    ? `Preview ${currentTabItem.label} on live site`
                    : "Preview portfolio live"
                }
                aria-label="Preview live site"
                className="hidden md:inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-strong bg-card hover:bg-secondary px-3 text-xs font-medium text-foreground transition-colors cursor-pointer"
              >
                <ExternalLink className="size-3.5 text-primary" />
                <span>Preview</span>
              </a>

              <button
                type="button"
                onClick={() => saveData()}
                disabled={isSaving}
                title="Save live changes (Shortcut: Ctrl+S)"
                className="inline-flex h-9 sm:h-8 items-center gap-1.5 rounded-lg bg-primary hover:opacity-90 px-3 sm:px-3.5 text-xs sm:text-sm font-semibold text-primary-foreground transition-[opacity,transform] active:scale-[0.98] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {isSaving ? (
                  <span className="size-3.5 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                ) : (
                  <Save className="size-3.5 shrink-0" />
                )}
                <span>
                  {isSaving ? "Saving" : "Save"}
                  <span className="hidden sm:inline">{isSaving ? "..." : " Live"}</span>
                </span>
                <kbd className="hidden xl:inline-flex items-center ml-0.5 px-1.5 py-0.5 rounded bg-black/15 text-[10px] font-mono font-medium text-primary-foreground/90">
                  Ctrl+S
                </kbd>
              </button>
            </div>
          </div>
        </header>

        {/* Recovery Strip for Reset Preview (prevents accidental loss without page refresh) */}
        {isDirty && isAutoSavePaused && (
          <div className="border-b border-amber-500/30 bg-amber-500/10 px-3.5 sm:px-6 lg:px-8 py-2.5">
            <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-start sm:items-center gap-2 text-xs text-foreground">
                <AlertTriangle
                  className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0"
                  aria-hidden="true"
                />
                <span>
                  <strong>Reset preview active:</strong> showing hardcoded defaults. Auto-save is
                  paused so your live site is untouched.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleDiscardReset}
                  disabled={isRestoring || isSaving}
                  className="flex-1 sm:flex-initial min-h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-card hover:bg-secondary px-3 py-1.5 text-xs font-semibold text-foreground transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className={`size-3.5 shrink-0 ${isRestoring ? "animate-spin" : ""}`} />
                  <span>{isRestoring ? "Restoring..." : "Cancel & Restore"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => saveData()}
                  disabled={isSaving || isRestoring}
                  className="flex-1 sm:flex-initial min-h-9 inline-flex items-center justify-center gap-1.5 rounded-lg bg-destructive hover:opacity-90 px-3 py-1.5 text-xs font-semibold text-destructive-foreground transition-opacity disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <span>Publish Reset</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab Forms Body Container */}
        <main className="flex-1 max-w-5xl w-full min-w-0 overflow-x-clip mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8 pb-16">
          {/* Compact Inline Save Status on Mobile/Tablet (only when saving or dirty) */}
          {(isSaving || isDirty) && (
            <div className="lg:hidden mb-3 flex items-center justify-end text-[11px] font-mono text-amber-600 dark:text-amber-400">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`size-1.5 rounded-full bg-amber-500 ${isSaving ? "animate-pulse" : ""}`}
                />
                {isSaving ? "Saving..." : isAutoSavePaused ? "Reset preview" : "Auto-saving..."}
              </span>
            </div>
          )}
          {activeTab === "hero" && (
            <HeroTab data={data} updateData={updateData} saveData={saveData} />
          )}
          {activeTab === "about" && <AboutTab data={data} updateData={updateData} />}
          {activeTab === "projects" && <ProjectsTab data={data} updateData={updateData} />}
          {activeTab === "skills" && <SkillsTab data={data} updateData={updateData} />}
          {activeTab === "dsa" && <DsaTab data={data} updateData={updateData} />}
          {activeTab === "certifications" && (
            <CertificationsTab data={data} updateData={updateData} />
          )}
          {activeTab === "gallery" && <GalleryTab data={data} updateData={updateData} />}
          {activeTab === "highlights" && <HighlightsTab data={data} updateData={updateData} />}
          {activeTab === "faq" && <FaqTab data={data} updateData={updateData} />}
          {activeTab === "contact" && <ContactTab data={data} updateData={updateData} />}
          {activeTab === "chatbot" && <ChatbotTab data={data} updateData={updateData} />}
          {activeTab === "settings" && (
            <SettingsTab data={data} updateData={updateData} resetToDefaults={resetToDefaults} />
          )}

          {/* Bottom Prev / Next Section Stepper (seamless mobile & desktop navigation) */}
          {(prevTabItem || nextTabItem) && (
            <nav
              aria-label="Section navigation"
              className="mt-8 pt-5 border-t border-border/70 flex items-stretch justify-between gap-3"
            >
              {prevTabItem ? (
                <button
                  type="button"
                  onClick={() => handleSelectTab(prevTabItem.id)}
                  className="group flex-1 sm:flex-initial min-h-11 inline-flex items-center gap-2 rounded-xl border border-border bg-card hover:bg-secondary hover:border-border-strong px-3.5 py-2.5 text-left transition-colors cursor-pointer min-w-0"
                >
                  <ChevronLeft
                    className="size-4 text-muted-foreground group-hover:text-primary shrink-0 transition-transform group-hover:-translate-x-0.5"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <span className="block text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                      Previous
                    </span>
                    <span className="block text-xs font-semibold text-foreground truncate">
                      {prevTabItem.label}
                    </span>
                  </div>
                </button>
              ) : (
                <div className="hidden sm:block" />
              )}

              {nextTabItem ? (
                <button
                  type="button"
                  onClick={() => handleSelectTab(nextTabItem.id)}
                  className="group flex-1 sm:flex-initial min-h-11 inline-flex items-center justify-end gap-2 rounded-xl border border-border bg-card hover:bg-secondary hover:border-border-strong px-3.5 py-2.5 text-right transition-colors cursor-pointer min-w-0 ml-auto"
                >
                  <div className="min-w-0">
                    <span className="block text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                      Next
                    </span>
                    <span className="block text-xs font-semibold text-foreground truncate">
                      {nextTabItem.label}
                    </span>
                  </div>
                  <ChevronRight
                    className="size-4 text-muted-foreground group-hover:text-primary shrink-0 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </button>
              ) : null}
            </nav>
          )}
        </main>
      </div>
    </div>
  );
}
