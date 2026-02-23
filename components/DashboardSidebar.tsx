"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  FileText,
  Clock,
  LogOut,
  FileStack,
} from "lucide-react";

export type DashboardView = "dashboard" | "documents" | "timeline";

const navItems: { href: string; view: DashboardView; label: string; icon: typeof LayoutDashboard }[] = [
  { href: "/dashboard", view: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard#documents", view: "documents", label: "Documents", icon: FileText },
  { href: "/dashboard#timeline", view: "timeline", label: "Timeline", icon: Clock },
];

interface DashboardSidebarProps {
  activeView: DashboardView;
  onSignOut: () => void;
  onNavigate?: (view: DashboardView) => void;
  className?: string;
}

export function DashboardSidebar({
  activeView,
  onSignOut,
  onNavigate,
  className,
}: DashboardSidebarProps) {
  return (
    <aside
      className={cn(
        "flex h-screen min-h-0 w-56 shrink-0 flex-col border-r border-border bg-card",
        className
      )}
    >
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-border px-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted">
          <FileStack className="h-5 w-5 text-muted-foreground" />
        </div>
        <span className="truncate font-semibold tracking-tight text-foreground">
          DOCUMENT OS
        </span>
      </div>

      <nav className="flex flex-1 flex-col gap-0.5 overflow-auto p-3">
        {navItems.map(({ href, view, label, icon: Icon }) => {
          const active = activeView === view;
          return (
            <Link
              key={href}
              href={href}
              onClick={() => onNavigate?.(view)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
              )}
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden />
              <span className="truncate">{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="shrink-0 border-t border-border p-3">
        <button
          type="button"
          onClick={onSignOut}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground"
        >
          <LogOut className="h-5 w-5 shrink-0" aria-hidden />
          <span className="truncate">Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
