import type * as React from "react";
import { cn } from "@/lib/utils";

type SidebarResizeHandleProps = {
  ariaLabel: string;
  title?: string;
  minWidth: number;
  maxWidth: number;
  currentWidth: number;
  isResizing: boolean;
  onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  onResizeBy: (deltaPx: number) => void;
  onResetWidth: () => void;
  className?: string;
};

/**
 * Shared vertical drag-to-resize handle for collapsible/resizable sidebars.
 * Renders a subtle inner double-hairline and a centered 6-dot grip pill so
 * users immediately recognize the edge can be dragged (or double-clicked to reset).
 */
export function SidebarResizeHandle({
  ariaLabel,
  title,
  minWidth,
  maxWidth,
  currentWidth,
  isResizing,
  onPointerDown,
  onResizeBy,
  onResetWidth,
  className,
}: SidebarResizeHandleProps) {
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={ariaLabel}
      aria-valuemin={minWidth}
      aria-valuemax={maxWidth}
      aria-valuenow={currentWidth}
      tabIndex={0}
      title={title}
      onPointerDown={onPointerDown}
      onDoubleClick={onResetWidth}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          onResizeBy(8);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          onResizeBy(-8);
        } else if (e.key === "Home") {
          e.preventDefault();
          onResetWidth();
        }
      }}
      className={cn(
        "group/resize absolute inset-y-0 right-0 z-30 w-2.5 cursor-col-resize touch-none select-none focus-visible:outline-none",
        className,
      )}
    >
      {/* Subtle double-border cue just inside the outer right divider */}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-y-0 right-[2px] w-px transition-colors",
          isResizing
            ? "bg-primary/75"
            : "bg-border/55 group-hover/resize:bg-primary/45 group-focus-visible/resize:bg-primary/60",
        )}
      />

      {/* Active/hover accent highlight along the outer edge */}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-y-0 right-0 w-[2px] transition-colors",
          isResizing
            ? "bg-primary/70"
            : "bg-background group-hover/resize:bg-primary/40 group-focus-visible/resize:bg-primary/55",
        )}
      />

      {/* Centered micro grip pill (6-dot 2x3 handle) */}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute right-0 top-1/2 flex h-6 w-[10px] -translate-y-1/2 items-center justify-center rounded-l-sm border border-r-0 transition-colors",
          isResizing
            ? "border-primary/55 bg-primary/15 text-primary"
            : "border-border/80 bg-background/95 text-muted-foreground/75 group-hover/resize:border-primary/45 group-hover/resize:bg-primary/10 group-hover/resize:text-primary group-focus-visible/resize:border-primary/55 group-focus-visible/resize:text-primary",
        )}
      >
        <span className="grid grid-cols-2 gap-[2px]">
          <span className="h-[1px] w-[1px] rounded-full bg-current" />
          <span className="h-[1px] w-[1px] rounded-full bg-current" />
          <span className="h-[1px] w-[1px] rounded-full bg-current" />
          <span className="h-[1px] w-[1px] rounded-full bg-current" />
          <span className="h-[1px] w-[1px] rounded-full bg-current" />
          <span className="h-[1px] w-[1px] rounded-full bg-current" />
          <span className="h-[1px] w-[1px] rounded-full bg-current" />
          <span className="h-[1px] w-[1px] rounded-full bg-current" />
        </span>
      </span>
    </div>
  );
}
