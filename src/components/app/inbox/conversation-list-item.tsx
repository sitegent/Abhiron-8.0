import { Fragment, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { countryFromPhone, countryName, flagEmoji } from "@/lib/geo/country";
import { useTenantTimezone } from "@/hooks/use-timezone";
import { formatInTimezone } from "@/lib/datetime/timezone";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import type { LucideIcon } from "lucide-react";
import {
  Check,
  CheckCheck,
  Pin,
  Star,
  AlertCircle,
  ListTodo,
  MoreVertical,
  MailOpen,
  Archive,
  ArchiveRestore,
  CheckCircle2,
  RotateCcw,
  MessageSquare,
  Info,
  UserCheck,
  UserX,
  Tag,
  Link2,
  Download,
  Trash2,
  Plus,
  Phone,
} from "lucide-react";
import type { ConversationRow } from "@/hooks/use-conversations";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  resolveContactDisplayName,
  resolveContactInitials,
  resolveContactPhoneSubtitle,
} from "@/lib/inbox/contact-display";
import { cn } from "@/lib/utils";
import { ChannelIcon } from "./channel-icon";
import { LabelChip } from "./label-manager";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type ConversationListAction =
  "open" | "call" | "unread" | "star" | "pin" | "resolve" | "archive";

type Props = {
  conversation: ConversationRow;
  isActive?: boolean;
  /** Connected account this thread arrived on (mailbox / number / handle). */
  accountLabel?: string;
  onSelect: (id: string) => void;
  onAction?: (conversation: ConversationRow, action: ConversationListAction) => void;
  typingUserIds?: string[];
  /** Open (not completed or cancelled) tasks linked to this conversation. */
  openTaskCount?: number;
  /** Workspace members, for the per-item "Assign" submenu. */
  members?: Array<{
    user_id: string;
    display_name: string | null;
    email: string | null;
    avatar_url?: string | null;
  }>;
  /** Workspace labels, for the per-item "Label" submenu. */
  labels?: Array<{ id: string; name: string; color: string | null }>;
  /** Quick actions that used to require bulk-select — now available on a single item. */
  onAssign?: (conversationId: string, userId: string | null) => void;
  onApplyLabels?: (conversationId: string, labelIds: string[]) => void;
  /** Opens the label manager, so a new label can be made without leaving the inbox. */
  onManageLabels?: () => void;
  onLinkContact?: (conversationId: string) => void;
  onExport?: (conversationId: string) => void;
  onDelete?: (conversationId: string) => void;
};

const priorityStyles: Record<string, string> = {
  urgent: "text-red-500",
  high: "text-orange-500",
  normal: "text-transparent",
  low: "text-transparent",
};

function formatRelativeTimestamp(dateInput: Date | string | number, locale: string): string {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000);
  if (!Number.isFinite(diffSeconds)) return "";

  const absSeconds = Math.abs(diffSeconds);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });

  if (absSeconds < 60) return rtf.format(diffSeconds, "second");
  const diffMinutes = Math.round(diffSeconds / 60);
  if (Math.abs(diffMinutes) < 60) return rtf.format(diffMinutes, "minute");
  const diffHours = Math.round(diffSeconds / 3600);
  if (Math.abs(diffHours) < 24) return rtf.format(diffHours, "hour");
  const diffDays = Math.round(diffSeconds / 86400);
  if (Math.abs(diffDays) < 7) return rtf.format(diffDays, "day");
  const diffWeeks = Math.round(diffDays / 7);
  if (Math.abs(diffWeeks) < 4) return rtf.format(diffWeeks, "week");
  const diffMonths = Math.round(diffDays / 30);
  if (Math.abs(diffMonths) < 12) return rtf.format(diffMonths, "month");
  return rtf.format(Math.round(diffDays / 365), "year");
}

function formatCompactRelativeTime(
  dateInput: Date | string | number | null | undefined,
  locale: string,
): string {
  if (!dateInput) return "";
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const time = date.getTime();
  if (Number.isNaN(time)) return "";

  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "narrow" });
  const diffSec = Math.max(0, Math.floor((Date.now() - time) / 1000));
  if (diffSec < 60) return rtf.format(0, "second");

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return rtf.format(-diffMin, "minute");

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return rtf.format(-diffHours, "hour");

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return rtf.format(-diffDays, "day");

  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks < 4) return rtf.format(-diffWeeks, "week");

  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return rtf.format(-diffMonths, "month");

  return rtf.format(-Math.floor(diffDays / 365), "year");
}

export function ConversationListItem({
  conversation: c,
  isActive,
  accountLabel,
  onSelect,
  onAction,
  typingUserIds,
  openTaskCount = 0,
  members,
  labels,
  onAssign,
  onApplyLabels,
  onManageLabels,
  onLinkContact,
  onExport,
  onDelete,
}: Props) {
  const { t, i18n } = useTranslation(["inbox", "common"]);
  const locale = i18n.language || "en";
  // The labels this conversation already carries, as the source of truth for
  // the submenu's checkboxes. Keyed by the ids so a realtime update to the
  // conversation re-seeds the selection instead of leaving it stale.
  const timezone = useTenantTimezone();
  const assignedLabelIds = useMemo(() => (c.labels ?? []).map((l) => l.id), [c.labels]);
  const [pickedLabelIds, setPickedLabelIds] = useState<Set<string>>(
    () => new Set(assignedLabelIds),
  );
  useEffect(() => {
    setPickedLabelIds(new Set(assignedLabelIds));
  }, [assignedLabelIds]);
  const labelSelectionChanged =
    pickedLabelIds.size !== assignedLabelIds.length ||
    assignedLabelIds.some((id) => !pickedLabelIds.has(id));

  const resolvedName = resolveContactDisplayName(c.contact);
  const name = resolvedName === "Unknown contact" ? t("listItem.unknownContact") : resolvedName;
  const initials = resolveContactInitials(c.contact);
  const phoneSubtitle = resolveContactPhoneSubtitle(c.contact);
  const countryCode = countryFromPhone(c.contact?.phone);
  // Contact's own last-seen beats our last message; either reads "x ago".
  const lastActivityAt = c.contact?.last_seen_at ?? c.last_message_at;
  const lastActivity = lastActivityAt ? formatRelativeTimestamp(lastActivityAt, locale) : null;
  const unread = c.unread_count > 0;
  const pinnedMeta = (c.metadata ?? {}) as Record<string, unknown>;
  const starred = pinnedMeta.starred === true || pinnedMeta.starred === "true";
  const pinned = pinnedMeta.pinned === true || pinnedMeta.pinned === "true";
  // Set only by "Mark as unsolved". A thread nobody has acted on carries no
  // marker, so the default inbox stays unmarked.
  // A resolved thread is never "unsolved", even if an older flag lingers.
  const unsolved =
    (pinnedMeta.unsolved === true || pinnedMeta.unsolved === "true") && c.status !== "resolved";
  // "bot" is ours too — an automated reply gets the same receipt ticks.
  const outbound = c.last_message_from === "agent" || c.last_message_from === "bot";
  const urgent = c.priority === "urgent";
  const hasMetaRow = (c.labels?.length ?? 0) > 0 || !!c.assignee || unread;
  const online =
    c.contact?.last_seen_at &&
    Date.now() - new Date(c.contact.last_seen_at).getTime() < 5 * 60 * 1000;
  const isTyping = (typingUserIds?.length ?? 0) > 0;
  const preview = isTyping
    ? t("listItem.typing")
    : (c.last_message_preview ?? t("listItem.noMessagesYet"));
  // "5 minutes ago" reads at a glance; the exact stamp lives in the info
  // popover for when the precise moment matters.
  const lastMessageAgo = c.last_message_at
    ? formatRelativeTimestamp(c.last_message_at, locale)
    : "";
  const compactTime = c.last_message_at ? formatCompactRelativeTime(c.last_message_at, locale) : "";
  const lastMessageStamp = c.last_message_at
    ? formatInTimezone(
        c.last_message_at,
        timezone,
        {
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
        },
        locale,
      )
    : null;
  const actions: Array<{ id: ConversationListAction; label: string; icon: LucideIcon }> = [
    { id: "open", label: t("listItem.actions.open"), icon: MessageSquare },
    { id: "call", label: t("listItem.actions.call"), icon: Phone },
    ...(!unread
      ? [{ id: "unread" as const, label: t("listItem.actions.markUnread"), icon: MailOpen }]
      : []),
    {
      id: "star",
      label: starred ? t("listItem.actions.removeStar") : t("listItem.actions.star"),
      icon: Star,
    },
    {
      id: "pin",
      label: pinned ? t("listItem.actions.unpin") : t("listItem.actions.pin"),
      icon: Pin,
    },
    {
      id: "resolve",
      label: unsolved ? t("listItem.actions.markSolved") : t("listItem.actions.markUnsolved"),
      icon: unsolved ? CheckCircle2 : RotateCcw,
    },
    {
      id: "archive",
      label: c.is_archived ? t("listItem.actions.unarchive") : t("listItem.actions.archive"),
      icon: c.is_archived ? ArchiveRestore : Archive,
    },
  ];
  const runAction = (action: ConversationListAction) => {
    if (action === "open") onSelect(c.id);
    else onAction?.(c, action);
  };

  return (
    <div className="conv-row group/conv-row relative w-full min-w-0 overflow-hidden">
      <button
        type="button"
        onClick={() => onSelect(c.id)}
        aria-current={isActive ? "true" : undefined}
        className={cn(
          "w-full min-w-0 m-0 text-left flex items-start gap-3 pl-4 pr-3 py-3.5 rounded-none transition-colors relative overflow-hidden sm:gap-4 sm:pl-4 sm:pr-4 sm:py-4",
          "border-b border-border bg-transparent control-focus hover:bg-[var(--bg-row-hover)]",
          isActive && "bg-[var(--bg-row-active)]",
        )}
      >
        <div className="relative shrink-0">
          <Avatar className="h-9 w-9 sm:h-10 sm:w-10">
            <AvatarImage src={c.contact?.avatar_url ?? undefined} alt={name} />
            <AvatarFallback className="text-xs font-medium">{initials || "?"}</AvatarFallback>
          </Avatar>
          {online && (
            <span
              className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-green-500 ring-2 ring-background"
              aria-label={t("listItem.online")}
            />
          )}
          <ChannelIcon
            channel={c.channel}
            boxed
            className="conv-row-channel absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-card"
            iconClassName="h-full w-full"
          />
        </div>

        <div className="flex-1 min-w-0">
          {/* Top row, left column: name + compact [pin · seen · urgent] status group (hidden when none apply).
              The right column (time, info, actions) is the absolute button group below. */}
          <div className={cn("flex min-h-6 items-center gap-1.5", onAction && "pr-28")}>
            <span className="min-w-0 truncate font-semibold text-foreground sm:text-base">
              {name}
            </span>
            {(pinned || outbound || urgent) && (
              <span
                role="group"
                aria-label={t("listItem.statusGroupAriaLabel")}
                className="conv-row-status-group inline-flex shrink-0 items-center gap-1 rounded-full bg-background px-1.5 py-0.75 h-5"
              >
                {pinned && (
                  <Pin
                    className="h-2.5 w-2.5 shrink-0 text-primary"
                    aria-label={t("listItem.pinned")}
                  />
                )}
                {outbound && c.last_message_status !== "failed" && (
                  // Same read/delivered distinction the thread bubble makes: blue
                  // once the contact has seen it, grey until then.
                  <CheckCheck
                    className={cn(
                      "h-2.5 w-2.5 shrink-0",
                      c.last_message_status === "read" ? "text-sky-500" : "text-muted-foreground",
                    )}
                    aria-label={
                      c.last_message_status === "read" ? t("listItem.seen") : t("listItem.sent")
                    }
                  />
                )}
                {outbound && c.last_message_status === "failed" && (
                  <AlertCircle
                    className="h-2.5 w-2.5 shrink-0 text-destructive"
                    aria-label={t("listItem.failed")}
                  />
                )}
                {urgent && (
                  <AlertCircle
                    className="h-2.5 w-2.5 shrink-0 text-red-500"
                    strokeWidth={2.25}
                    aria-label={t("listItem.urgent")}
                  />
                )}
              </span>
            )}
          </div>

          <div className="flex min-w-0 items-start mt-1.5">
            <p
              className={cn(
                "conv-row-preview min-w-0 flex-1 text-[13px]",
                isTyping && "text-primary italic",
                !isTyping && unread ? "text-foreground/90 font-medium" : "text-muted-foreground",
              )}
            >
              {preview}
            </p>
          </div>

          {/* Nothing to show here on a plain thread — the row is skipped so the
           * item does not end in an empty strip. */}
          {hasMetaRow && (
            <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 mt-2">
              {c.labels?.slice(0, 3).map((label) => (
                <span
                  key={label.id}
                  className="inline-flex max-w-[90px] items-center truncate text-[8px] uppercase px-1.5 py-0.25 rounded font-medium"
                  style={{
                    backgroundColor: label.color ? `${label.color}20` : undefined,
                    color: label.color ?? undefined,
                    border: label.color ? `1px solid ${label.color}40` : undefined,
                  }}
                >
                  {label.name}
                </span>
              ))}
              {c.assignee && (
                <span className="flex shrink-0 items-center gap-1 text-[9px] uppercase text-muted-foreground">
                  <Avatar className="h-4 w-4">
                    <AvatarImage src={c.assignee.avatar_url ?? undefined} />
                    <AvatarFallback className="text-[8px]">
                      {(c.assignee.display_name ?? "?")[0]}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden sm:inline truncate max-w-[80px]">
                    {c.assignee.display_name}
                  </span>
                </span>
              )}
              {unread && (
                <span className="ml-auto shrink-0 min-w-[20px] h-5 rounded-full bg-primary px-1.5 text-xs font-semibold leading-5 text-center text-primary-foreground">
                  {c.unread_count > 99 ? "99+" : c.unread_count}
                </span>
              )}
            </div>
          )}
        </div>
      </button>
      {(onAction || starred || unsolved || openTaskCount > 0) && (
        <div
          role="group"
          aria-label={t("listItem.quickFlagsAriaLabel", { name })}
          className={cn(
            "conv-row-quick-group absolute bottom-2 left-3 z-10 inline-flex items-center gap-0.5 rounded-full bg-popover px-1 py-0.75 h-6 backdrop-blur-xs",
            "pointer-events-none -translate-x-3 opacity-0 transition-all duration-200 ease-out",
            "group-hover/conv-row:pointer-events-auto group-hover/conv-row:translate-x-0 group-hover/conv-row:opacity-100",
            "group-focus-within/conv-row:pointer-events-auto group-focus-within/conv-row:translate-x-0 group-focus-within/conv-row:opacity-100",
          )}
        >
          {(onAction || starred) &&
            (onAction ? (
              <button
                type="button"
                onClick={() => onAction(c, "star")}
                title={starred ? t("listItem.actions.removeStar") : t("listItem.actions.star")}
                aria-label={starred ? t("listItem.actions.removeStar") : t("listItem.actions.star")}
                aria-pressed={starred}
                className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground control-focus"
              >
                <Star
                  className={cn(
                    "h-3 w-3",
                    starred ? "fill-amber-400 text-amber-400" : "text-muted-foreground",
                  )}
                />
              </button>
            ) : (
              <span
                title={t("listItem.starred")}
                aria-label={t("listItem.starred")}
                className="inline-flex h-5 w-5 items-center justify-center rounded-full"
              >
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              </span>
            ))}

          {(onAction || unsolved) &&
            (onAction ? (
              <button
                type="button"
                onClick={() => onAction(c, "resolve")}
                title={
                  unsolved ? t("listItem.actions.markSolved") : t("listItem.actions.markUnsolved")
                }
                aria-label={
                  unsolved ? t("listItem.actions.markSolved") : t("listItem.actions.markUnsolved")
                }
                aria-pressed={unsolved}
                className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground control-focus"
              >
                {unsolved ? (
                  <span
                    className="h-2 w-2 rounded-full bg-amber-500 ring-2 ring-amber-500/25"
                    aria-hidden
                  />
                ) : (
                  <CheckCircle2 className="h-3 w-3" aria-hidden />
                )}
              </button>
            ) : (
              <span
                title={t("listItem.unsolved")}
                aria-label={t("listItem.unsolved")}
                className="inline-flex h-5 w-5 items-center justify-center rounded-full"
              >
                <span className="h-2 w-2 rounded-full bg-amber-500 ring-2 ring-amber-500/25" />
              </span>
            ))}

          {openTaskCount > 0 && (
            <button
              type="button"
              onClick={() => onSelect(c.id)}
              title={t("listItem.openTasks", { count: openTaskCount })}
              aria-label={t("listItem.openTasks", { count: openTaskCount })}
              className="inline-flex h-4.5 cursor-pointer items-center gap-0.5 rounded-full bg-primary/10 px-1.5 text-[11px] font-medium tabular-nums text-primary transition-colors hover:bg-primary/20 control-focus"
            >
              <ListTodo className="h-2.25 w-2.25 shrink-0" aria-hidden />
              <span>{openTaskCount}</span>
            </button>
          )}
        </div>
      )}
      {onAction && (
        // Top row, right column: one button group — status, time, info
        // (incl. mobile number), actions.
        <div
          role="group"
          aria-label={t("listItem.controlsAriaLabel", { name })}
          className="conv-row-actions absolute right-2.5 sm:right-3 z-10 flex items-center gap-0 rounded-full pl-1 pe-0.5 text-muted-foreground"
        >
          {compactTime && (
            <span
              title={lastMessageAgo || undefined}
              className="shrink-0 whitespace-nowrap px-1 text-[10px] uppercase font-medium leading-none text-muted-foreground"
            >
              {compactTime}
            </span>
          )}
          {/* Everything that used to crowd the row — which account it landed
              on, the exact timestamp — one hover away instead. */}
          <HoverCard openDelay={120} closeDelay={80}>
            <HoverCardTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="iconXS"
                aria-label={t("listItem.detailsAriaLabel", { name })}
                className="conv-row-btn conv-row-btn-info shrink-0 text-muted-foreground hover:bg-[var(--bg-row-hover)] hover:text-foreground data-[state=open]:bg-[var(--bg-row-hover)] data-[state=open]:text-foreground"
              >
                <Info strokeWidth={2.25} />
              </Button>
            </HoverCardTrigger>
            <HoverCardContent align="end" side="bottom" className="w-64 p-3 text-xs">
              <dl className="space-y-1.5">
                <div className="flex gap-2">
                  <dt className="w-20 shrink-0 text-muted-foreground">
                    {t("listItem.info.channel")}
                  </dt>
                  <dd className="min-w-0 flex-1 truncate capitalize">{c.channel}</dd>
                </div>
                {accountLabel && (
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-muted-foreground">
                      {t("listItem.info.receivedOn")}
                    </dt>
                    <dd className="min-w-0 flex-1 truncate">{accountLabel}</dd>
                  </div>
                )}
                {(phoneSubtitle || c.contact?.phone) && (
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-muted-foreground">
                      {t("listItem.info.mobile")}
                    </dt>
                    <dd className="min-w-0 flex-1 truncate">{phoneSubtitle ?? c.contact?.phone}</dd>
                  </div>
                )}
                {countryCode && (
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-muted-foreground">
                      {t("listItem.info.country")}
                    </dt>
                    <dd className="min-w-0 flex-1 truncate">
                      {flagEmoji(countryCode)} {countryName(countryCode, locale) ?? countryCode}
                    </dd>
                  </div>
                )}
                {lastActivity && (
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-muted-foreground">
                      {t("listItem.info.lastActivity")}
                    </dt>
                    <dd className="min-w-0 flex-1">{lastActivity}</dd>
                  </div>
                )}
                {lastMessageStamp && (
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-muted-foreground">
                      {t("listItem.info.lastMessage")}
                    </dt>
                    <dd className="min-w-0 flex-1">{lastMessageStamp}</dd>
                  </div>
                )}
                {c.assignee?.display_name && (
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-muted-foreground">
                      {t("listItem.info.assignedTo")}
                    </dt>
                    <dd className="min-w-0 flex-1 truncate">{c.assignee.display_name}</dd>
                  </div>
                )}
              </dl>
            </HoverCardContent>
          </HoverCard>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="iconXS"
                aria-label={t("listItem.actionsAriaLabel", { name })}
                className="conv-row-btn w-5! h-5! shrink-0 text-muted-foreground hover:bg-[var(--bg-row-hover)] hover:text-foreground data-[state=open]:bg-[var(--bg-row-hover)] data-[state=open]:text-foreground"
              >
                <MoreVertical className="w-3! h-3!" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              {actions.map(({ id, label, icon: Icon }, index) => (
                <Fragment key={id}>
                  {index === 2 && <DropdownMenuSeparator />}
                  <DropdownMenuItem onSelect={() => runAction(id)} className="gap-2">
                    <Icon className="h-4 w-4" />
                    {label}
                  </DropdownMenuItem>
                </Fragment>
              ))}
              {(onAssign || onApplyLabels || onLinkContact || onExport) && (
                <>
                  <DropdownMenuSeparator />
                  {onAssign && (
                    <DropdownMenuSub>
                      <DropdownMenuSubTrigger className="gap-2 cursor-pointer">
                        <UserCheck className="h-4 w-4 text-muted-foreground" />
                        <span>{t("listItem.assign.label")}</span>
                        <span className="ml-auto text-xs text-muted-foreground truncate max-w-[80px]">
                          {c.assignee?.display_name ?? t("listItem.assign.unassigned")}
                        </span>
                      </DropdownMenuSubTrigger>
                      <DropdownMenuSubContent
                        backLabel={t("listItem.assign.label")}
                        className="w-56 max-h-64 overflow-y-auto"
                      >
                        <DropdownMenuItem
                          onSelect={() => onAssign(c.id, null)}
                          className="flex items-center justify-between cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <UserX className="h-4 w-4 text-muted-foreground" />
                            <span>{t("listItem.assign.unassign")}</span>
                          </div>
                          {!c.assigned_to && <Check className="h-4 w-4 text-primary shrink-0" />}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        {(members ?? []).map((m) => {
                          const isAssigned = c.assigned_to === m.user_id;
                          return (
                            <DropdownMenuItem
                              key={m.user_id}
                              onSelect={() => onAssign(c.id, m.user_id)}
                              className="flex items-center justify-between cursor-pointer"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Avatar className="h-4 w-4 shrink-0">
                                  <AvatarImage src={m.avatar_url ?? undefined} />
                                  <AvatarFallback className="text-[8px]">
                                    {(m.display_name ?? m.email ?? "?")[0]?.toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="truncate">
                                  {m.display_name ?? m.email ?? t("listItem.assign.unnamed")}
                                </span>
                              </div>
                              {isAssigned && <Check className="h-4 w-4 text-primary shrink-0" />}
                            </DropdownMenuItem>
                          );
                        })}
                        {(members ?? []).length === 0 && (
                          <p className="px-2 py-3 text-xs text-muted-foreground text-center">
                            {t("listItem.assign.noMembers")}
                          </p>
                        )}
                      </DropdownMenuSubContent>
                    </DropdownMenuSub>
                  )}
                  {onApplyLabels && (
                    <DropdownMenuSub>
                      <DropdownMenuSubTrigger className="gap-2">
                        <Tag className="h-4 w-4" />
                        {t("listItem.labels.label")}
                      </DropdownMenuSubTrigger>
                      <DropdownMenuSubContent backLabel={t("listItem.labels.label")}>
                        <div className="px-3 pt-2 pb-1 flex items-center justify-between text-xs text-muted-foreground select-none">
                          <span>{t("listItem.labels.select")}</span>
                          {pickedLabelIds.size > 0 && (
                            <span className="font-medium text-foreground">
                              {t("listItem.labels.selectedCount", { count: pickedLabelIds.size })}
                            </span>
                          )}
                        </div>

                        <div className="p-3 pt-1 max-h-56 overflow-y-auto">
                          <div className="flex flex-wrap gap-1.5">
                            {(labels ?? []).map((l) => {
                              const isSelected = pickedLabelIds.has(l.id);
                              const color = l.color || "#6366f1";
                              return (
                                <button
                                  key={l.id}
                                  type="button"
                                  onPointerDown={(e) => e.stopPropagation()}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setPickedLabelIds((s) => {
                                      const n = new Set(s);
                                      if (n.has(l.id)) n.delete(l.id);
                                      else n.add(l.id);
                                      return n;
                                    });
                                  }}
                                  className={cn(
                                    "group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs transition-colors cursor-pointer select-none border active:scale-95",
                                    isSelected
                                      ? "font-semibold"
                                      : "bg-muted/30 hover:bg-muted/70 border-border/80 text-foreground hover:border-border",
                                  )}
                                  style={
                                    isSelected
                                      ? {
                                          backgroundColor: `${color}18`,
                                          borderColor: `${color}60`,
                                          color: color,
                                        }
                                      : undefined
                                  }
                                >
                                  {isSelected ? (
                                    <span
                                      className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full text-white"
                                      style={{ backgroundColor: color }}
                                    >
                                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                                    </span>
                                  ) : (
                                    <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border border-border/80 bg-background group-hover:border-muted-foreground/60 transition-colors">
                                      <span
                                        className="h-1.5 w-1.5 rounded-full"
                                        style={{ backgroundColor: color }}
                                      />
                                    </span>
                                  )}
                                  <span className="truncate max-w-[130px]">{l.name}</span>
                                </button>
                              );
                            })}
                          </div>
                          {(labels ?? []).length === 0 && (
                            <p className="px-2 py-4 text-xs text-muted-foreground text-center">
                              {t("listItem.labels.empty")}
                            </p>
                          )}
                        </div>

                        <DropdownMenuSeparator />

                        {onManageLabels && (
                          <DropdownMenuItem
                            onSelect={() => onManageLabels()}
                            className="gap-2 text-xs cursor-pointer py-1.5 px-3"
                          >
                            <Plus className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>{t("listItem.labels.newLabel")}</span>
                          </DropdownMenuItem>
                        )}

                        {(labels ?? []).length > 0 && (
                          <div className="p-2 border-t border-border/60">
                            <Button
                              size="sm"
                              className="w-full text-xs font-medium h-8"
                              disabled={!labelSelectionChanged}
                              onClick={() => onApplyLabels(c.id, Array.from(pickedLabelIds))}
                            >
                              {labelSelectionChanged ? (
                                <>
                                  <Check className="h-3.5 w-3.5 mr-1.5" />
                                  {t("listItem.labels.save")}
                                </>
                              ) : (
                                t("listItem.labels.noChanges")
                              )}
                            </Button>
                          </div>
                        )}
                      </DropdownMenuSubContent>
                    </DropdownMenuSub>
                  )}
                  {onLinkContact && (
                    <DropdownMenuItem onSelect={() => onLinkContact(c.id)} className="gap-2">
                      <Link2 className="h-4 w-4" />
                      {t("listItem.actions.linkContact")}
                    </DropdownMenuItem>
                  )}
                  {onExport && (
                    <DropdownMenuItem onSelect={() => onExport(c.id)} className="gap-2">
                      <Download className="h-4 w-4" />
                      {t("listItem.actions.export")}
                    </DropdownMenuItem>
                  )}
                  {onDelete && (
                    <DropdownMenuItem
                      onSelect={() => onDelete(c.id)}
                      className="gap-2 text-destructive focus:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                      {t("common:actions.delete")}
                    </DropdownMenuItem>
                  )}
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </div>
  );
}

export function ConversationListItemSkeleton() {
  return (
    <div className="flex items-start gap-3 mx-2 my-1.5 px-3 py-3 rounded-control bg-muted/35 animate-pulse">
      <div className="h-8 w-8 rounded-full bg-muted shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3 w-1/3 bg-muted rounded" />
        <div className="h-3 w-4/5 bg-muted rounded" />
        <div className="h-2 w-1/4 bg-muted rounded" />
      </div>
    </div>
  );
}
