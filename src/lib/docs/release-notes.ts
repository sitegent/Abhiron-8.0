import { APP_RELEASE_CHANNEL, APP_VERSION } from "@/lib/app-version";
import type { PdfBlock } from "@/lib/docs/simple-pdf";

export interface ReleaseNotes {
  version: string;
  date: string;
  headline: string;
  sections: { title: string; items: string[] }[];
}

/** Release notes for the current version, mirroring docs/changelog.html. */
export const CURRENT_RELEASE_NOTES: ReleaseNotes = {
  version: APP_VERSION,
  date: "2026-12-04",
  headline:
    "Version 8.0.0 is a major release: the Pro UI design system with a mint-green brand, the native SwiftChat mobile app v1.0.0, a full theme editor, AI translation of the interface, granular role-based permissions, real backup and restore, and the SwiftChat name back on the product. The planned v7.6.8 was not released on its own; all of its work ships in this version.",
  sections: [
    {
      title: "Pro UI design system",
      items: [
        "A new look across the whole app: neutral floating surfaces with a light rim, border-or-shadow (never both), sliding pill and underline tabs and consistent 40px form controls. Around 470 files were audited and moved onto shared components.",
        "All 73 native browser dropdowns now use the Pro UI select menu, alongside new filter chips, Pro pagination, KPI tiles, drill-in submenus, a filters popover, a bulk-action bar and ten toast styles.",
        "Final default brand colour: mint green #4add82. Filled brand buttons keep white text; per-workspace accents are still supported and switch to dark ink #0b1f14 only when white fails WCAG AA.",
        "Dark mode rebuilt around #111114, single-row toolbars on the main list pages, a cleaner inbox, and app dialogs instead of browser confirm() popups.",
      ],
    },
    {
      title: "Brand and Themes",
      items: [
        "Brand (name, logos, support, email) is separate from Themes and no longer changes when a theme is switched; emails use the brand logo, colours, footer and sender name.",
        "Theme gallery with a locked Default theme, marketplace themes installed as editable copies, tags, and theme versions with a changelog.",
        "Full-page theme editor: Light, Dark and System values on every card, a WCAG contrast check with one-click Fix, gradient, pattern and image backgrounds, live preview before saving, and import/export as .theme.json.",
        "Sidebar width up to 480px, 20 more Google Fonts (89 in total), and no colour flash on reload.",
      ],
    },
    {
      title: "SwiftChat mobile app v1.0.0",
      items: [
        "A native Android and iOS app (Expo SDK 58, React Native 0.88) that ships alongside web v8.0.0 and uses the same backend.",
        "Inbox with replies and AI suggestions, CRM, Sales (pipeline, deals, quotes, invoices, appointments), Commerce, dashboard, notifications and workspaces, in the same Pro UI look with light and dark mode.",
        "App id com.swiftchat.app, deep-link scheme swiftchat, EAS project linked, Expo dependencies aligned to SDK 58.",
        "Sold as a separate CodeCanyon package, SwiftChat-Mobile-App-v1.0.0.zip, with placeholders instead of keys and a buyer guide in mobile/README.md.",
      ],
    },
    {
      title: "Languages and AI translation",
      items: [
        "Super Admin -> Localization can translate the whole interface into any enabled language with AI, with progress, pause/resume and delete; Bengali is the first AI-translated language.",
        "One Enabled languages list, language control from platform to workspace to member, a customer-pages language, and booking notifications in the recipient's language.",
        "Super Admin menus and 38 API Configuration menu names are translated, and English strings load per page (about 700 KB less JavaScript).",
      ],
    },
    {
      title: "AI, automation and booking",
      items: [
        "AI creates tasks and notes from conversations and translated calls; the AI Reply Assistant gains Tone and Style presets, Translate, and understanding of voice, audio and video attachments.",
        "AI Intelligence shows the latest tasks and team notes with one-click Pick into the composer; AI Automations grow to 20 types with a Run AI analysis panel.",
        "Flow Builder grows to 176 nodes (Social Studio, Marketing, Commerce and Billing, Helpdesk and CSAT, more channels, Projects) and Booking actions now run.",
        "Paid appointments with payment before or after booking, Stripe checkout, meeting links, and a redesigned public booking page; Campaigns and Broadcasts are now separate.",
      ],
    },
    {
      title: "Platform, marketplace and admin",
      items: [
        "Real backup and restore under Settings -> Data Protection: encrypted snapshots, verify, download, scheduler and restore with preview.",
        "Plugin Marketplace checkout with Stripe, PayPal, Manual or a custom payment link; ten built-in plugins with v1.0.0 releases; a public Plugin Store at /store; optional gating by plugin install or plan.",
        "Announcement banner, Release Center, Integrations Run dialog with working Google Calendar, Drive and Contacts actions, Super Admin control planes for channels, search, CRM, marketing, automation and developer gateway, and notification switches that all work.",
      ],
    },
    {
      title: "WhatsApp and channels",
      items: [
        "Messages over 4096 characters are split automatically, and Markdown bold is converted to WhatsApp formatting before sending.",
        "WhatsApp Business Profile (#200) errors say whether the number is locked by Coexistence or missing System User permissions; WhatsApp Forms explain #139000.",
        "A step-by-step guide runs the WhatsApp QR worker on Fly.io; the app sends both X-SwiftChat-* and legacy X-Abhiron-* headers.",
      ],
    },
    {
      title: "Security and permissions",
      items: [
        "Role-based access for every module: 20 new module permissions and 16 section permissions, enforced in menus and direct URLs, with nobody losing access on upgrade.",
        "Create, edit and delete permissions are enforced in the database for Contacts, Companies, Deals, Campaigns and Automations.",
        "A Trust this device switch turns off idle sign-out on your own device; theme values are sanitised against CSS injection.",
      ],
    },
    {
      title: "Fixes",
      items: [
        "A sign-in crash at the 2FA check, a hydration mismatch on branded pages, and realtime channel collisions in AI Intelligence and campaign status.",
        "Incoming calls showing Unknown contact, public booking slots, survey answers lost on an invalid token, Customer 360 AI insights, data export and theme save.",
        "Backups made before the rename can still be restored.",
      ],
    },
    {
      title: "Upgrade notes",
      items: [
        "Apply all new migrations (20261119120000 through 20261204180000_default_theme_white_foreground.sql) with: npx supabase db push --include-all --yes.",
        "Set SWIFTCHAT_VERSION=8.0.0 in .env if you pin the version for Docker builds (the variable was WACRM_VERSION), then rebuild and redeploy.",
        "Legacy identifiers stay as they are: Vault wacrm_cron_* and wacrm_ai_byok_*, the wacrm.license setting and X-Abhiron-* headers.",
        "Optional server variables: RESEND_FROM_EMAIL for platform email, STRIPE_GATEWAY_SECRET_KEY and PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET for paid plugins. Custom domains are hidden in this release.",
        "Read docs/releases/v8.0.0.md for detailed changes and verification notes.",
      ],
    },
  ],
};

export function releaseNotesToPdfBlocks(notes: ReleaseNotes, brandName: string): PdfBlock[] {
  const blocks: PdfBlock[] = [
    { type: "title", text: `${brandName} v${notes.version}` },
    { type: "subtitle", text: `Release notes \u00b7 ${APP_RELEASE_CHANNEL} \u00b7 ${notes.date}` },
    { type: "rule" },
    { type: "text", text: notes.headline },
  ];
  for (const section of notes.sections) {
    blocks.push({ type: "heading", text: section.title });
    for (const item of section.items) blocks.push({ type: "bullet", text: item });
  }
  blocks.push({ type: "space", size: 14 });
  blocks.push({ type: "rule" });
  blocks.push({
    type: "subtitle",
    text: `Full history: /docs/changelog.html \u00b7 (c) 2026 ${brandName}`,
  });
  return blocks;
}
