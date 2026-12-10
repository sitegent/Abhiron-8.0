import { Brand, BrandWordmark, PlatformLogo } from "@/components/brand";
import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, type ReactNode } from "react";
import { openCookiePreferences } from "@/lib/compliance/cookie-consent";
import { useTranslation } from "react-i18next";

export function MarketingShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation("features");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigationLinks = [
    { to: "/", label: "Home" },
    { to: "/features", label: "Features" },
    { to: "/pricing", label: "Pricing" },
    { to: "/store", label: "Plugins" },
    { to: "/about", label: "About" },
    { to: "/contact", label: "Contact" },
  ] as const;

  return (
    <div className="min-h-dvh bg-background flex flex-col">
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="container-marketing flex h-18 items-center justify-between gap-3 py-0!">
          <Link to="/" className="flex items-center gap-2 min-w-0">
            <PlatformLogo alt="" className="size-6 shrink-0 object-contain" />
            <BrandWordmark className="brand-wordmark min-w-0 truncate text-xl" />
          </Link>
          <nav className="hidden items-center gap-7 text-base text-muted-foreground md:flex">
            <Link
              to="/"
              activeProps={{ className: "text-foreground" }}
              className="hover:text-foreground"
            >
              {t("marketingShell.home")}
            </Link>
            <Link
              to="/features"
              activeProps={{ className: "text-foreground" }}
              className="hover:text-foreground"
            >
              {t("marketingShell.features")}
            </Link>
            <Link
              to="/pricing"
              activeProps={{ className: "text-foreground" }}
              className="hover:text-foreground"
            >
              {t("marketingShell.pricing")}
            </Link>
            <Link
              to="/store"
              activeProps={{ className: "text-foreground" }}
              className="hover:text-foreground"
            >
              {t("marketingShell.plugins", { defaultValue: "Plugins" })}
            </Link>
            <Link
              to="/about"
              activeProps={{ className: "text-foreground" }}
              className="hover:text-foreground"
            >
              {t("marketingShell.about")}
            </Link>
            <Link
              to="/contact"
              activeProps={{ className: "text-foreground" }}
              className="hover:text-foreground"
            >
              {t("marketingShell.contact")}
            </Link>
          </nav>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="tactile"
              size="icon"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls="marketing-mobile-navigation"
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
            <Link
              to="/auth"
              className="hidden sm:inline-flex text-base font-medium border border-input bg-background text-foreground px-3 py-1.5 rounded-control hover:bg-muted"
            >
              {t("marketingShell.signIn")}
            </Link>
            <Link
              to="/auth"
              className="text-base font-medium bg-primary text-primary-foreground px-3 py-1.5 rounded-control hover:bg-primary/90"
            >
              {t("marketingShell.getStarted")}
            </Link>
          </div>
        </div>
        {mobileMenuOpen && (
          <nav
            id="marketing-mobile-navigation"
            aria-label={t("marketingShell.mobileNavigation")}
            className="md:hidden border-t border-border bg-background px-4 py-3"
          >
            <div className="container-marketing flex flex-col gap-1">
              {navigationLinks.map(({ to, label }) => (
                <Link
                  key={to}
                  to={to}
                  activeProps={{ className: "text-foreground bg-muted" }}
                  className="rounded-control px-3 py-2.5 text-base text-muted-foreground hover:bg-muted hover:text-foreground"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {label}
                </Link>
              ))}
              <Link
                to="/auth"
                className="rounded-control px-3 py-2.5 text-base text-muted-foreground hover:bg-muted hover:text-foreground"
                onClick={() => setMobileMenuOpen(false)}
              >
                {t("marketingShell.signIn")}
              </Link>
            </div>
          </nav>
        )}
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-primary">
        <div className="container-marketing flex flex-col items-center justify-between gap-4 py-10 border-white/5 text-base text-white/70 md:flex-row">
          <span>
            &copy; {new Date().getFullYear()} <Brand />
          </span>
          <div className="flex items-center gap-4 flex-wrap justify-center text-white/80">
            <Link to="/legal/privacy-policy" className="hover:text-white">
              {t("marketingShell.privacyPolicy")}
            </Link>
            <Link to="/legal/terms-of-service" className="hover:text-white">
              {t("marketingShell.termsOfService")}
            </Link>
            <Link to="/legal/cookie-policy" className="hover:text-white">
              {t("marketingShell.cookies")}
            </Link>
            <Link to="/legal/dpa" className="hover:text-white">
              {t("marketingShell.dpa")}
            </Link>
            <button
              type="button"
              onClick={() => openCookiePreferences()}
              className="hover:text-white"
            >
              {t("marketingShell.cookiePreferences")}
            </button>

            <Link to="/contact" className="hover:text-white">
              {t("marketingShell.contact")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
