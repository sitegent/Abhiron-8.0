import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Book,
  BookOpen,
  Bot,
  Building2,
  CalendarClock,
  ChevronDown,
  GitBranch,
  GraduationCap,
  HeartPulse,
  Inbox,
  Layers,
  LifeBuoy,
  Megaphone,
  Menu,
  MessagesSquare,
  Monitor,
  Moon,
  Plane,
  Plug,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Sun,
  Tag,
  TrendingUp,
  Users,
  Workflow,
  X,
  type LucideIcon,
} from "lucide-react";
import { BrandWordmark, PlatformLogo } from "@/components/brand";
import { ThemeSwitcher } from "@/components/app/theme-switcher";
import { Button } from "@/components/ui/button";
import { ctaAttrs } from "@/lib/analytics/events";
import { docsUrl } from "@/lib/docs/links";
import { SHOW_RESOURCE_LINKS } from "@/lib/docs/visibility";
import { cn } from "@/lib/utils";
import { useTheme, type Theme } from "@/shared/providers/theme-provider";

type MegaMenuId = "features" | "product" | "solutions";

type NavFeatureItem = {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  analyticsId: string;
};

const FEATURES_CORE_ENGAGEMENT: NavFeatureItem[] = [
  {
    title: "Unified Inbox",
    description: "Shared team inbox across 16+ channels.",
    href: "#inbox-spotlight",
    icon: Inbox,
    analyticsId: "mega-features-inbox",
  },
  {
    title: "AI Chatbots & Agents",
    description: "Instant AI replies and smart routing.",
    href: "#automation-spotlight",
    icon: Bot,
    analyticsId: "mega-features-bots",
  },
  {
    title: "Visual Flow Builder",
    description: "Drag-and-drop journeys and triggers.",
    href: "#workflow",
    icon: Workflow,
    analyticsId: "mega-features-flow",
  },
  {
    title: "Marketing & Broadcasts",
    description: "Targeted campaigns and delivery tracking.",
    href: "#campaigns-spotlight",
    icon: Megaphone,
    analyticsId: "mega-features-campaigns",
  },
];

const FEATURES_BUSINESS_MODULES: NavFeatureItem[] = [
  {
    title: "CRM & Sales",
    description: "Leads, pipelines, and customer context.",
    href: "#crm-spotlight",
    icon: TrendingUp,
    analyticsId: "mega-features-crm",
  },
  {
    title: "Helpdesk & Ticketing",
    description: "SLAs, priority queues, and escalations.",
    href: "#overview",
    icon: LifeBuoy,
    analyticsId: "mega-features-helpdesk",
  },
  {
    title: "Commerce & Appointments",
    description: "Catalogs, bookings, and client scheduling.",
    href: "#overview",
    icon: CalendarClock,
    analyticsId: "mega-features-commerce",
  },
  {
    title: "Marketplace & APIs",
    description: "Apps, webhooks, and custom extensions.",
    href: "#integrations",
    icon: Plug,
    analyticsId: "mega-features-apis",
  },
];

const FEATURES_QUICK_LINKS = [
  { label: "16+ Channels", href: "#channels", analyticsId: "mega-quick-channels" },
  { label: "Platform Overview", href: "#overview", analyticsId: "mega-quick-overview" },
  { label: "Security & RLS", href: "#security", analyticsId: "mega-quick-security" },
];

const PRODUCT_TOUR_ITEMS: NavFeatureItem[] = [
  {
    title: "Omnichannel Inbox",
    description: "16+ messaging and social channels in sync.",
    href: "#channels",
    icon: MessagesSquare,
    analyticsId: "mega-product-channels",
  },
  {
    title: "Workflow Automation",
    description: "Visual bots, smart triggers, and handoffs.",
    href: "#workflow",
    icon: GitBranch,
    analyticsId: "mega-product-workflow",
  },
  {
    title: "CRM & Pipeline",
    description: "Contacts, deals, and revenue visibility.",
    href: "#crm-spotlight",
    icon: Users,
    analyticsId: "mega-product-crm",
  },
  {
    title: "Platform Ecosystem",
    description: "APIs, webhooks, and 4 AI providers.",
    href: "#ecosystem-spotlight",
    icon: Layers,
    analyticsId: "mega-product-ecosystem",
  },
  {
    title: "Multi-Tenant Workspaces",
    description: "Teams, role scopes, and white-label control.",
    href: "#workspaces-spotlight",
    icon: Building2,
    analyticsId: "mega-product-workspaces",
  },
  {
    title: "Enterprise Security",
    description: "Row-level isolation, RBAC, and audit trails.",
    href: "#security",
    icon: ShieldCheck,
    analyticsId: "mega-product-security",
  },
];

const SOLUTIONS_BY_ROLE: NavFeatureItem[] = [
  {
    title: "Team Roles & Access",
    description: "Admin, Manager, Agent, and Provider scopes.",
    href: "#roles",
    icon: Users,
    analyticsId: "mega-solutions-roles",
  },
  {
    title: "Sales & Revenue",
    description: "Qualify leads and close deals in chat.",
    href: "#crm-spotlight",
    icon: TrendingUp,
    analyticsId: "mega-solutions-sales",
  },
  {
    title: "Marketing & Growth",
    description: "Run segmented broadcasts and journeys.",
    href: "#campaigns-spotlight",
    icon: Megaphone,
    analyticsId: "mega-solutions-marketing",
  },
  {
    title: "Multi-Workspace Ops",
    description: "Manage multiple brands from one platform.",
    href: "#workspaces-spotlight",
    icon: Building2,
    analyticsId: "mega-solutions-workspaces",
  },
];

const SOLUTIONS_BY_INDUSTRY: NavFeatureItem[] = [
  {
    title: "E-commerce & Retail",
    description: "Order updates, catalogs, and recovery.",
    href: "#industries",
    icon: ShoppingCart,
    analyticsId: "mega-solutions-ecommerce",
  },
  {
    title: "Healthcare & Clinics",
    description: "Patient reminders and slot booking.",
    href: "#industries",
    icon: HeartPulse,
    analyticsId: "mega-solutions-healthcare",
  },
  {
    title: "Real Estate & Education",
    description: "Lead capture and enrollment workflows.",
    href: "#industries",
    icon: GraduationCap,
    analyticsId: "mega-solutions-education",
  },
  {
    title: "Travel & Hospitality",
    description: "24/7 concierge and itinerary support.",
    href: "#industries",
    icon: Plane,
    analyticsId: "mega-solutions-travel",
  },
];

const MEGA_TRIGGERS: { id: MegaMenuId; label: string }[] = [
  { id: "features", label: "Features" },
  { id: "product", label: "Product" },
  { id: "solutions", label: "Solutions" },
];

const OPEN_INTENT_MS = 90;
const CLOSE_INTENT_MS = 140;
const CLOSE_ANIMATION_MS = 220;

function MegaMenuItemLink({
  item,
  onNavigate,
  compact = false,
}: {
  item: NavFeatureItem;
  onNavigate: () => void;
  compact?: boolean;
}) {
  const Icon = item.icon;
  return (
    <a
      href={item.href}
      onClick={onNavigate}
      className={cn(
        "group flex items-start rounded-xl transition-colors duration-150",
        compact
          ? "min-h-[46px] gap-3 px-3 py-2.5 hover:bg-surface dark:hover:bg-surface-elevated"
          : "gap-3.5 px-3.5 py-3 hover:bg-surface/80 dark:hover:bg-surface-elevated/70",
      )}
      {...ctaAttrs(item.analyticsId, "nav", "nav_click", item.title)}
    >
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors duration-150 group-hover:bg-primary/15 dark:bg-primary/15 dark:text-accent-readable">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium tracking-[-0.01em] text-foreground leading-snug">
          {item.title}
        </span>
        <span className="mt-1 block text-[13px] leading-relaxed text-muted-foreground">
          {item.description}
        </span>
      </span>
    </a>
  );
}

const MOBILE_THEME_OPTIONS: { value: Theme; label: string; icon: LucideIcon }[] = [
  { value: "light", label: "Light theme", icon: Sun },
  { value: "dark", label: "Dark theme", icon: Moon },
  { value: "system", label: "System theme", icon: Monitor },
];

function MobileThemeToggle() {
  const { theme, setTheme } = useTheme();
  return (
    <div
      role="group"
      aria-label="Theme preference"
      className="inline-flex items-center gap-0.5 rounded-full border border-border bg-surface p-0.5"
    >
      {MOBILE_THEME_OPTIONS.map(({ value, label, icon: Icon }) => {
        const active = theme === value;
        return (
          <button
            key={value}
            type="button"
            aria-label={label}
            aria-pressed={active}
            onClick={() => setTheme(value)}
            className={cn(
              "inline-flex size-9 items-center justify-center rounded-full transition-colors cursor-pointer",
              active
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}

export function LandingMegaNav() {
  const [activeMenu, setActiveMenu] = useState<MegaMenuId | null>(null);
  const [renderedMenu, setRenderedMenu] = useState<MegaMenuId | null>(null);
  const [desktopVisible, setDesktopVisible] = useState(false);
  const [contentVisible, setContentVisible] = useState(true);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileMounted, setMobileMounted] = useState(false);
  const [mobileVisible, setMobileVisible] = useState(false);
  const [mobileSection, setMobileSection] = useState<MegaMenuId | null>("features");

  const headerRef = useRef<HTMLElement>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const desktopUnmountTimerRef = useRef<number | null>(null);
  const desktopRafRef = useRef<number | null>(null);
  const contentRafRef = useRef<number | null>(null);
  const mobileUnmountTimerRef = useRef<number | null>(null);
  const mobileRafRef = useRef<number | null>(null);

  const clearOpenTimer = () => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
  };

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const clearDesktopTransition = () => {
    if (desktopUnmountTimerRef.current !== null) {
      window.clearTimeout(desktopUnmountTimerRef.current);
      desktopUnmountTimerRef.current = null;
    }
    if (desktopRafRef.current !== null) {
      window.cancelAnimationFrame(desktopRafRef.current);
      desktopRafRef.current = null;
    }
    if (contentRafRef.current !== null) {
      window.cancelAnimationFrame(contentRafRef.current);
      contentRafRef.current = null;
    }
  };

  const clearMobileTransition = () => {
    if (mobileUnmountTimerRef.current !== null) {
      window.clearTimeout(mobileUnmountTimerRef.current);
      mobileUnmountTimerRef.current = null;
    }
    if (mobileRafRef.current !== null) {
      window.cancelAnimationFrame(mobileRafRef.current);
      mobileRafRef.current = null;
    }
  };

  const openDesktopMenu = (id: MegaMenuId) => {
    clearDesktopTransition();
    const isSwitching = renderedMenu !== null && renderedMenu !== id && desktopVisible;
    setActiveMenu(id);
    setRenderedMenu(id);

    if (isSwitching) {
      setContentVisible(false);
      setDesktopVisible(true);
      contentRafRef.current = window.requestAnimationFrame(() => {
        contentRafRef.current = window.requestAnimationFrame(() => {
          setContentVisible(true);
          contentRafRef.current = null;
        });
      });
    } else {
      setContentVisible(true);
      desktopRafRef.current = window.requestAnimationFrame(() => {
        desktopRafRef.current = window.requestAnimationFrame(() => {
          setDesktopVisible(true);
          desktopRafRef.current = null;
        });
      });
    }
  };

  const closeDesktopMenu = () => {
    clearDesktopTransition();
    setActiveMenu(null);
    setDesktopVisible(false);
    if (renderedMenu !== null) {
      desktopUnmountTimerRef.current = window.setTimeout(() => {
        setRenderedMenu(null);
        desktopUnmountTimerRef.current = null;
      }, CLOSE_ANIMATION_MS);
    }
  };

  const openMobileDrawer = () => {
    clearMobileTransition();
    setMobileOpen(true);
    setMobileMounted(true);
    mobileRafRef.current = window.requestAnimationFrame(() => {
      mobileRafRef.current = window.requestAnimationFrame(() => {
        setMobileVisible(true);
        mobileRafRef.current = null;
      });
    });
  };

  const closeMobileDrawer = () => {
    clearMobileTransition();
    setMobileOpen(false);
    setMobileVisible(false);
    if (mobileMounted) {
      mobileUnmountTimerRef.current = window.setTimeout(() => {
        setMobileMounted(false);
        mobileUnmountTimerRef.current = null;
      }, CLOSE_ANIMATION_MS);
    }
  };

  const closeAll = () => {
    clearOpenTimer();
    clearCloseTimer();
    closeDesktopMenu();
    closeMobileDrawer();
  };

  useEffect(() => {
    return () => {
      clearOpenTimer();
      clearCloseTimer();
      clearDesktopTransition();
      clearMobileTransition();
    };
  }, []);

  useEffect(() => {
    if (!activeMenu && !mobileOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        clearOpenTimer();
        clearCloseTimer();
        closeDesktopMenu();
        closeMobileDrawer();
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-radix-popper-content-wrapper], [role="menu"]')) {
        return;
      }
      if (headerRef.current && !headerRef.current.contains(target)) {
        clearOpenTimer();
        clearCloseTimer();
        closeDesktopMenu();
        closeMobileDrawer();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  });

  const handleTriggerEnter = (id: MegaMenuId) => {
    clearCloseTimer();
    clearOpenTimer();
    if (activeMenu === id) return;
    openTimerRef.current = window.setTimeout(() => {
      openDesktopMenu(id);
      openTimerRef.current = null;
    }, OPEN_INTENT_MS);
  };

  const scheduleClose = () => {
    clearOpenTimer();
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      closeDesktopMenu();
      closeTimerRef.current = null;
    }, CLOSE_INTENT_MS);
  };

  const handlePanelEnter = () => {
    clearCloseTimer();
  };

  const handleTriggerClick = (id: MegaMenuId) => {
    clearOpenTimer();
    clearCloseTimer();
    if (activeMenu === id) {
      closeDesktopMenu();
    } else {
      openDesktopMenu(id);
    }
  };

  const toggleMobileDrawer = () => {
    if (mobileOpen) {
      closeMobileDrawer();
    } else {
      openMobileDrawer();
    }
  };

  const toggleMobileSection = (id: MegaMenuId) => {
    setMobileSection((prev) => (prev === id ? null : id));
  };

  const getMobileSectionItems = (id: MegaMenuId): NavFeatureItem[] => {
    if (id === "features") {
      return [...FEATURES_CORE_ENGAGEMENT, ...FEATURES_BUSINESS_MODULES];
    }
    if (id === "product") {
      return PRODUCT_TOUR_ITEMS;
    }
    return [...SOLUTIONS_BY_ROLE, ...SOLUTIONS_BY_INDUSTRY];
  };

  const renderedLabel = MEGA_TRIGGERS.find((m) => m.id === renderedMenu)?.label ?? "";

  return (
    <header
      ref={headerRef}
      className={cn(
        "sticky top-0 border-b border-border bg-background",
        mobileMounted ? "z-[55] lg:z-40" : "z-40",
      )}
    >
      <div className="container-marketing flex items-center justify-between gap-2 py-3 sm:py-3.5 lg:py-4">
        <Link
          to="/"
          onClick={closeAll}
          className="flex min-w-0 items-center gap-1.5 sm:gap-2 cursor-pointer"
        >
          <PlatformLogo alt="" className="size-6 shrink-0 object-contain" />
          <BrandWordmark className="brand-wordmark min-w-0 truncate text-[15px] sm:text-xl" />
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 lg:flex xl:gap-3"
          onMouseLeave={scheduleClose}
        >
          {MEGA_TRIGGERS.map((trigger) => {
            const isActive = activeMenu === trigger.id;
            return (
              <button
                key={trigger.id}
                type="button"
                aria-expanded={isActive}
                aria-controls={`mega-menu-${trigger.id}`}
                onClick={() => handleTriggerClick(trigger.id)}
                onMouseEnter={() => handleTriggerEnter(trigger.id)}
                className={cn(
                  "link-marketing inline-flex items-center gap-1.5 px-3 py-2 text-sm xl:text-base font-medium whitespace-nowrap cursor-pointer",
                  isActive && "bg-surface text-foreground dark:bg-surface-elevated",
                )}
              >
                <span>{trigger.label}</span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    "size-3.5 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none",
                    isActive && "rotate-180 text-foreground",
                  )}
                />
              </button>
            );
          })}
          <a
            href="#pricing"
            onClick={closeAll}
            onMouseEnter={scheduleClose}
            className="link-marketing inline-flex items-center px-3 py-2 text-sm xl:text-base font-medium whitespace-nowrap"
            {...ctaAttrs("nav-pricing", "nav", "nav_click", "Pricing")}
          >
            Pricing
          </a>
          <a
            href="#demo"
            onClick={closeAll}
            onMouseEnter={scheduleClose}
            className="link-marketing inline-flex items-center px-3 py-2 text-sm xl:text-base font-medium whitespace-nowrap"
            {...ctaAttrs("nav-demo", "nav", "nav_click", "Book a demo")}
          >
            Book a demo
          </a>
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="hidden sm:block">
            <ThemeSwitcher />
          </div>
          <Button asChild variant="outline" size="default" className="hidden sm:inline-flex">
            <Link to="/auth" onClick={closeAll} {...ctaAttrs("sign-in", "nav")}>
              Sign in
            </Link>
          </Button>
          <Button
            asChild
            variant="primary"
            size="sm"
            className="px-2.5 text-xs sm:h-10 sm:px-5 sm:text-base"
          >
            <Link
              to="/auth"
              search={{ mode: "sign-up" }}
              onClick={closeAll}
              {...ctaAttrs("get-started", "nav")}
            >
              Get started
            </Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="lg:hidden border border-border"
            aria-expanded={mobileOpen}
            aria-controls="mobile-mega-nav"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            onClick={toggleMobileDrawer}
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>
      </div>

      {/* Desktop Mega Menu Panel */}
      {renderedMenu && (
        <div
          className={cn(
            "absolute inset-x-0 top-full z-50 hidden lg:block origin-top transition-[opacity,translate,scale,transform] motion-reduce:transition-none",
            desktopVisible
              ? "opacity-100 translate-y-0 scale-100 duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
              : "opacity-0 -translate-y-3 scale-[0.985] pointer-events-none duration-[220ms] ease-[cubic-bezier(0.4,0,1,1)]",
          )}
          onMouseEnter={handlePanelEnter}
          onMouseLeave={scheduleClose}
        >
          <div className="mx-auto w-full max-w-[var(--content-max-xl)]">
            <div
              id={`mega-menu-${renderedMenu}`}
              role="region"
              aria-label={`${renderedLabel} menu`}
              className="bg-background border border-border rounded-b-2xl shadow-xl max-h-[calc(100dvh-5rem)] overflow-y-auto"
            >
              <div
                key={renderedMenu}
                className={cn(
                  "transition-opacity duration-150 motion-reduce:transition-none",
                  contentVisible ? "opacity-100" : "opacity-0",
                )}
              >
                {renderedMenu === "features" && (
                  <div>
                    <div className="grid grid-cols-[1fr_1fr_19rem] gap-8 p-7 xl:gap-10 xl:p-8">
                      <div>
                        <p className="px-3.5 pb-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                          Core Engagement
                        </p>
                        <div className="space-y-2">
                          {FEATURES_CORE_ENGAGEMENT.map((item) => (
                            <MegaMenuItemLink key={item.title} item={item} onNavigate={closeAll} />
                          ))}
                        </div>
                      </div>

                      <div>
                        <p className="px-3.5 pb-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                          Business Modules
                        </p>
                        <div className="space-y-2">
                          {FEATURES_BUSINESS_MODULES.map((item) => (
                            <MegaMenuItemLink key={item.title} item={item} onNavigate={closeAll} />
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-col justify-between rounded-xl border border-border/60 bg-surface/70 p-6">
                        <div>
                          <span className="text-marketing-eyebrow">40+ connected modules</span>
                          <h3 className="mt-4 font-display text-base font-semibold tracking-[-0.01em] text-foreground leading-snug">
                            One unified stack for every customer touchpoint
                          </h3>
                          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
                            Connect 16+ messaging channels with AI bots, CRM pipelines, broadcasts,
                            helpdesk, and bookings in one calm workspace.
                          </p>
                        </div>
                        <Link
                          to="/features"
                          onClick={closeAll}
                          className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline dark:text-accent-readable"
                          {...ctaAttrs(
                            "mega-features-all",
                            "nav",
                            "nav_click",
                            "Explore all features",
                          )}
                        >
                          Explore all features
                          <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 border-t border-border/70 bg-surface/50 px-7 py-4 xl:px-8">
                      <div className="flex items-center gap-6">
                        {FEATURES_QUICK_LINKS.map((link) => (
                          <a
                            key={link.label}
                            href={link.href}
                            onClick={closeAll}
                            className="link-marketing text-xs font-medium"
                            {...ctaAttrs(link.analyticsId, "nav", "nav_click", link.label)}
                          >
                            {link.label}
                          </a>
                        ))}
                      </div>
                      <a
                        href="#demo"
                        onClick={closeAll}
                        className="link-marketing inline-flex items-center gap-1.5 text-xs font-medium text-foreground"
                        {...ctaAttrs(
                          "mega-features-demo",
                          "nav",
                          "nav_click",
                          "Book a live walkthrough",
                        )}
                      >
                        Book a live walkthrough
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                )}

                {renderedMenu === "product" && (
                  <div className="grid grid-cols-[1fr_19.5rem] gap-8 p-7 xl:gap-10 xl:p-8">
                    <div>
                      <p className="px-3.5 pb-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                        Interactive Platform Tour
                      </p>
                      <div className="grid grid-cols-3 gap-3.5">
                        {PRODUCT_TOUR_ITEMS.map((item) => (
                          <MegaMenuItemLink key={item.title} item={item} onNavigate={closeAll} />
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-gradient-hero p-6 text-hero-foreground shadow-lg">
                      <div>
                        <span className="chip-marketing-hero text-marketing-hero-eyebrow w-fit">
                          <Sparkles className="size-3 text-hero-accent" aria-hidden="true" />
                          Platform Architecture
                        </span>
                        <h3 className="mt-4 font-display text-base font-semibold tracking-[-0.01em] leading-snug text-hero-foreground">
                          16+ Channels · 40+ Modules · 4 AI Providers
                        </h3>
                        <p className="mt-2 text-[13px] leading-relaxed text-hero-foreground-muted/85">
                          Launch your omnichannel inbox, AI Copilot, and CRM workflows without tool
                          sprawl.
                        </p>
                      </div>
                      <div className="mt-6 flex flex-col gap-2.5">
                        <Button
                          asChild
                          variant="primary"
                          size="sm"
                          className="w-full justify-center"
                        >
                          <Link
                            to="/auth"
                            search={{ mode: "sign-up" }}
                            onClick={closeAll}
                            {...ctaAttrs("mega-product-trial", "nav")}
                          >
                            Start free trial →
                          </Link>
                        </Button>
                        <Button
                          asChild
                          variant="heroGhost"
                          size="sm"
                          className="w-full justify-center"
                        >
                          <a
                            href="#pricing"
                            onClick={closeAll}
                            {...ctaAttrs(
                              "mega-product-pricing",
                              "nav",
                              "nav_click",
                              "Compare plans",
                            )}
                          >
                            Compare plans
                          </a>
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {renderedMenu === "solutions" && (
                  <div className="grid grid-cols-[1fr_1fr_18.5rem] gap-8 p-7 xl:gap-10 xl:p-8">
                    <div>
                      <p className="px-3.5 pb-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                        By Team & Role
                      </p>
                      <div className="space-y-2">
                        {SOLUTIONS_BY_ROLE.map((item) => (
                          <MegaMenuItemLink key={item.title} item={item} onNavigate={closeAll} />
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="px-3.5 pb-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                        By Industry
                      </p>
                      <div className="space-y-2">
                        {SOLUTIONS_BY_INDUSTRY.map((item) => (
                          <MegaMenuItemLink key={item.title} item={item} onNavigate={closeAll} />
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col justify-between rounded-xl border border-border/60 bg-surface/70 p-6">
                      <div>
                        <p className="px-3 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                          Quick Launch
                        </p>
                        <p className="mt-1.5 px-3 text-[13px] leading-relaxed text-muted-foreground">
                          Explore plans, book a tailored walkthrough, or review answers.
                        </p>
                        <div className="mt-4 space-y-1">
                          <a
                            href="#demo"
                            onClick={closeAll}
                            className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-background/80 dark:hover:bg-surface-elevated/80"
                            {...ctaAttrs("mega-solutions-demo", "nav", "nav_click", "Book a demo")}
                          >
                            <span className="inline-flex items-center gap-2.5">
                              <CalendarClock
                                className="size-4 text-primary dark:text-accent-readable"
                                aria-hidden="true"
                              />
                              Book a demo
                            </span>
                            <ArrowRight
                              className="size-3.5 text-muted-foreground"
                              aria-hidden="true"
                            />
                          </a>
                          <a
                            href="#pricing"
                            onClick={closeAll}
                            className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-background/80 dark:hover:bg-surface-elevated/80"
                            {...ctaAttrs("mega-solutions-pricing", "nav", "nav_click", "Pricing")}
                          >
                            <span className="inline-flex items-center gap-2.5">
                              <Tag
                                className="size-4 text-primary dark:text-accent-readable"
                                aria-hidden="true"
                              />
                              Pricing & plans
                            </span>
                            <ArrowRight
                              className="size-3.5 text-muted-foreground"
                              aria-hidden="true"
                            />
                          </a>
                          <a
                            href="#faq"
                            onClick={closeAll}
                            className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-background/80 dark:hover:bg-surface-elevated/80"
                            {...ctaAttrs("mega-solutions-faq", "nav", "nav_click", "FAQ")}
                          >
                            <span className="inline-flex items-center gap-2.5">
                              <BookOpen
                                className="size-4 text-primary dark:text-accent-readable"
                                aria-hidden="true"
                              />
                              FAQ & answers
                            </span>
                            <ArrowRight
                              className="size-3.5 text-muted-foreground"
                              aria-hidden="true"
                            />
                          </a>
                          {SHOW_RESOURCE_LINKS && (
                            <a
                              href={docsUrl()}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={closeAll}
                              className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-background/80 dark:hover:bg-surface-elevated/80"
                              {...ctaAttrs(
                                "mega-solutions-docs",
                                "nav",
                                "outbound_click",
                                "Documentation",
                              )}
                            >
                              <span className="inline-flex items-center gap-2.5">
                                <Book
                                  className="size-4 text-primary dark:text-accent-readable"
                                  aria-hidden="true"
                                />
                                Documentation
                              </span>
                              <ArrowUpRight
                                className="size-3.5 text-muted-foreground"
                                aria-hidden="true"
                              />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile & Tablet Drawer */}
      {mobileMounted && (
        <div
          id="mobile-mega-nav"
          className={cn(
            "lg:hidden max-h-[calc(100dvh-4.5rem)] overflow-y-auto overscroll-contain border-t border-border bg-background shadow-xl origin-top transition-[opacity,translate,scale,transform] motion-reduce:transition-none",
            mobileVisible
              ? "opacity-100 translate-y-0 scale-100 duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
              : "opacity-0 -translate-y-3 scale-[0.985] pointer-events-none duration-[220ms] ease-[cubic-bezier(0.4,0,1,1)]",
          )}
        >
          <div className="container-marketing py-5 lg:py-4 space-y-4">
            <div className="divide-y divide-border/70 border-y border-border/70">
              {MEGA_TRIGGERS.map((section) => {
                const isExpanded = mobileSection === section.id;
                const items = getMobileSectionItems(section.id);
                return (
                  <div key={section.id}>
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      aria-controls={`mobile-accordion-${section.id}`}
                      onClick={() => toggleMobileSection(section.id)}
                      className="flex min-h-[46px] w-full items-center justify-between gap-3 py-3 text-left text-base font-medium tracking-[-0.01em] text-foreground cursor-pointer"
                    >
                      <span>{section.label}</span>
                      <ChevronDown
                        aria-hidden="true"
                        className={cn(
                          "size-4 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none",
                          isExpanded && "rotate-180 text-foreground",
                        )}
                      />
                    </button>

                    <div
                      id={`mobile-accordion-${section.id}`}
                      aria-hidden={!isExpanded}
                      className={cn(
                        "grid transition-[grid-template-rows,opacity] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                        isExpanded
                          ? "grid-rows-[1fr] opacity-100"
                          : "grid-rows-[0fr] opacity-0 pointer-events-none",
                      )}
                    >
                      <div className="overflow-hidden">
                        <div className="pt-1 pb-4 space-y-3">
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            {items.map((item) => (
                              <MegaMenuItemLink
                                key={item.title}
                                item={item}
                                onNavigate={closeAll}
                                compact
                              />
                            ))}
                          </div>
                          {section.id === "features" && (
                            <Link
                              to="/features"
                              onClick={closeAll}
                              className="flex min-h-[46px] items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-surface dark:text-accent-readable dark:hover:bg-surface-elevated"
                              {...ctaAttrs(
                                "mobile-features-all",
                                "nav",
                                "nav_click",
                                "Explore all features",
                              )}
                            >
                              <span>Explore all features</span>
                              <ArrowRight className="size-4" aria-hidden="true" />
                            </Link>
                          )}
                          {section.id === "solutions" && SHOW_RESOURCE_LINKS && (
                            <a
                              href={docsUrl()}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={closeAll}
                              className="flex min-h-[46px] items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface dark:hover:bg-surface-elevated"
                              {...ctaAttrs(
                                "mobile-solutions-docs",
                                "nav",
                                "outbound_click",
                                "Documentation",
                              )}
                            >
                              <span className="inline-flex items-center gap-2.5">
                                <Book
                                  className="size-4 text-primary dark:text-accent-readable"
                                  aria-hidden="true"
                                />
                                Documentation
                              </span>
                              <ArrowUpRight
                                className="size-4 text-muted-foreground"
                                aria-hidden="true"
                              />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <a
                href="#pricing"
                onClick={closeAll}
                className="flex min-h-[46px] items-center justify-between rounded-xl bg-surface/60 px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface dark:hover:bg-surface-elevated"
                {...ctaAttrs("mobile-nav-pricing", "nav", "nav_click", "Pricing")}
              >
                <span>Pricing</span>
                <ArrowRight className="size-4 text-muted-foreground" aria-hidden="true" />
              </a>
              <a
                href="#demo"
                onClick={closeAll}
                className="flex min-h-[46px] items-center justify-between rounded-xl bg-surface/60 px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface dark:hover:bg-surface-elevated"
                {...ctaAttrs("mobile-nav-demo", "nav", "nav_click", "Book a demo")}
              >
                <span>Book a demo</span>
                <ArrowRight className="size-4 text-muted-foreground" aria-hidden="true" />
              </a>
              <Link
                to="/features"
                onClick={closeAll}
                className="flex min-h-[46px] items-center justify-between rounded-xl bg-surface/60 px-3 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-surface dark:text-accent-readable dark:hover:bg-surface-elevated"
                {...ctaAttrs("mobile-nav-features", "nav", "nav_click", "Explore all features")}
              >
                <span>Explore all features</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 sm:hidden">
              <MobileThemeToggle />
              <div className="flex flex-wrap items-center gap-2">
                <Button asChild variant="outline" size="sm" className="min-h-[44px]">
                  <Link to="/auth" onClick={closeAll} {...ctaAttrs("mobile-sign-in", "nav")}>
                    Sign in
                  </Link>
                </Button>
                <Button asChild variant="primary" size="sm" className="min-h-[44px]">
                  <Link
                    to="/auth"
                    search={{ mode: "sign-up" }}
                    onClick={closeAll}
                    {...ctaAttrs("mobile-get-started", "nav")}
                  >
                    Get started
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
