"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BellRing,
  BriefcaseBusiness,
  Building2,
  CalendarClock,
  CalendarDays,
  ClipboardCheck,
  FileWarning,
  LayoutDashboard,
  Megaphone,
  MessageSquare,
  ReceiptIndianRupee,
  ScrollText,
  Settings,
  ShieldCheck,
  Users,
  WalletCards,
  Wallet,
  MapPinned,
  UserCog,
  KeyRound,
  Shield,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { LogoutButton } from "@/components/logout-button";
import { usePreferences } from "@/components/preferences-provider";

export type NavigationItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  permission: string;
};

export type NavigationGroup = {
  label: string;
  items: NavigationItem[];
};

function readSidebarCollapsed() {
  try {
    return window.localStorage.getItem("sentinel.sidebar-collapsed") === "true";
  } catch {
    return false;
  }
}

export const NAVIGATION_GROUPS: NavigationGroup[] = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", href: "/admin", icon: LayoutDashboard, permission: "dashboard.read" },
      { label: "Reports", href: "/admin/reports", icon: BarChart3, permission: "reports.read" },
    ],
  },
  {
    label: "Clients",
    items: [
      { label: "Clients", href: "/admin/clients", icon: Building2, permission: "clients.read" },
      { label: "Locations", href: "/admin/locations", icon: MapPinned, permission: "locations.read" },
      { label: "Contracts", href: "/admin/contracts", icon: ScrollText, permission: "contracts.read" },
    ],
  },
  {
    label: "Workforce",
    items: [
      { label: "Security Personnel", href: "/admin/employees", icon: Users, permission: "employees.read" },
      { label: "Recruitment", href: "/admin/recruitment", icon: BriefcaseBusiness, permission: "applications.read" },
      { label: "Assignments", href: "/admin/assignments", icon: ClipboardCheck, permission: "assignments.read" },
      { label: "Shifts", href: "/admin/shifts", icon: CalendarClock, permission: "shifts.read" },
      { label: "Duty Roster", href: "/admin/rosters", icon: CalendarDays, permission: "rosters.read" },
      { label: "Attendance", href: "/admin/attendance", icon: ClipboardCheck, permission: "attendance.read" },
      { label: "Leave", href: "/admin/leaves", icon: CalendarClock, permission: "leaves.read" },
    ],
  },
  {
    label: "Finance",
    items: [
      { label: "Payroll", href: "/admin/payroll", icon: WalletCards, permission: "payroll.read" },
      { label: "Client Billing", href: "/admin/billing", icon: ReceiptIndianRupee, permission: "invoices.read" },
      { label: "Payments", href: "/admin/payments", icon: Wallet, permission: "payments.read" },
    ],
  },
  {
    label: "Engagement",
    items: [
      { label: "Incidents", href: "/admin/incidents", icon: FileWarning, permission: "incidents.read" },
      { label: "Announcements", href: "/admin/announcements", icon: Megaphone, permission: "announcements.read" },
      { label: "Messages", href: "/admin/messages", icon: MessageSquare, permission: "messages.read" },
      { label: "Notifications", href: "/admin/notifications", icon: BellRing, permission: "notifications.read" },
    ],
  },
  {
    label: "System",
    items: [
      { label: "Back-office Users", href: "/admin/users", icon: UserCog, permission: "users.read" },
      { label: "Roles", href: "/admin/roles", icon: Shield, permission: "roles.read" },
      { label: "Permissions", href: "/admin/permissions", icon: KeyRound, permission: "permissions.read" },
      { label: "Settings", href: "/admin/settings", icon: Settings, permission: "settings.read" },
    ],
  },
];

function AccountCard({
  name,
  email,
  roles,
  collapsed = false,
}: {
  name: string;
  email: string;
  roles: string[];
  collapsed?: boolean;
}) {
  const initials = name.trim().slice(0, 2).toUpperCase() || "AD";

  return (
    <div title={collapsed ? `${name} · ${email}` : undefined} className={cn("flex items-center gap-3 border-b border-[#1f2937] py-4", collapsed ? "justify-center px-2" : "px-5")}>
      <div className="grid size-10 shrink-0 place-items-center rounded-full bg-[#334155] text-sm font-semibold text-white">
        {initials}
      </div>
      {!collapsed && <div className="min-w-0">
        <p className="truncate text-sm font-medium text-white">{name || "Administrator"}</p>
        <p className="truncate text-xs text-[#94a3b8]">{email}</p>
        <p className="mt-1 truncate text-[11px] text-[#64748b]">{roles.join(", ") || "No role"}</p>
      </div>}
    </div>
  );
}

function NavigationLinks({
  permissions,
  onNavigate,
  collapsed = false,
}: {
  permissions: string[];
  onNavigate?: () => void;
  collapsed?: boolean;
}) {
  const pathname = usePathname();
  const { preferences } = usePreferences();
  const granted = new Set(permissions);

  const can = (permission: string) =>
    granted.has("*") || granted.has(permission);

  return (
    <nav aria-label="Main navigation" className={cn("min-h-0 flex-1 space-y-5 overflow-y-auto py-5", collapsed ? "px-2" : "px-3")}>
      {NAVIGATION_GROUPS.map((group) => {
        const visible = group.items.filter((item) => {
          if (!can(item.permission)) return false;
          if (item.href === "/admin/announcements") return preferences.showAnnouncements;
          if (item.href === "/admin/messages") return preferences.showMessages;
          if (item.href === "/admin/notifications") return preferences.showNotifications;
          return true;
        });
        if (visible.length === 0) return null;

        return (
          <div key={group.label}>
            <p className={cn("px-3 pb-2 text-[10px] font-semibold tracking-[0.14em] text-slate-500 uppercase", collapsed && "sr-only")}>
              {group.label}
            </p>
            <div className="space-y-0.5">
              {visible.map((item) => {
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    aria-label={collapsed ? item.label : undefined}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "flex h-10 items-center gap-3 rounded-lg text-sm font-medium transition",
                      collapsed ? "justify-center px-2" : "px-3",
                      active
                        ? "bg-blue-600 text-white"
                        : "text-[#cbd5e1] hover:bg-[#1f2937] hover:text-white",
                    )}
                  >
                    <item.icon className="size-4 shrink-0" />
                    {!collapsed && item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
}

export function AdminNavigation({
  userName,
  userEmail,
  roles,
  permissions,
  companyName,
}: {
  userName: string;
  userEmail: string;
  roles: string[];
  permissions: string[];
  companyName: string;
}) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const collapsed = React.useSyncExternalStore(
    (onChange) => {
      window.addEventListener("storage", onChange);
      window.addEventListener("sentinel-sidebar-change", onChange);
      return () => {
        window.removeEventListener("storage", onChange);
        window.removeEventListener("sentinel-sidebar-change", onChange);
      };
    },
    readSidebarCollapsed,
    () => false,
  );

  React.useEffect(() => {
    document.documentElement.dataset.sidebarCollapsed = String(collapsed);
  }, [collapsed]);

  function toggleCollapsed() {
    try {
      window.localStorage.setItem("sentinel.sidebar-collapsed", String(!collapsed));
      window.dispatchEvent(new Event("sentinel-sidebar-change"));
    } catch {
      // Browser storage may be disabled.
    }
  }

  return (
    <>
      <aside className={cn("fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-[#1f2937] bg-[#101828] text-[#cbd5e1] transition-[width] duration-200 lg:flex", collapsed ? "w-20" : "w-64")}>
        <div className={cn("flex h-16 items-center border-b border-[#1f2937]", collapsed ? "justify-center gap-1 px-2" : "gap-3 px-6")}>
          <div className="grid size-9 place-items-center rounded-lg bg-blue-600 text-white">
            <ShieldCheck className="size-5" />
          </div>
          {!collapsed && <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{companyName}</p>
            <p className="text-xs text-[#64748b]">Workforce Admin</p>
          </div>}
          <button type="button" onClick={toggleCollapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="grid size-8 shrink-0 place-items-center rounded-md text-slate-400 hover:bg-[#1f2937] hover:text-white">
            {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
          </button>
        </div>
        <AccountCard name={userName} email={userEmail} roles={roles} collapsed={collapsed} />
        <NavigationLinks permissions={permissions} collapsed={collapsed} />
        <div className={cn("mt-auto border-t border-[#1f2937] p-3", collapsed && "flex justify-center")}>
          <LogoutButton collapsed={collapsed} />
        </div>
      </aside>

      <button
        type="button"
        aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
        aria-expanded={mobileOpen}
        onClick={() => setMobileOpen((open) => !open)}
        className="fixed left-3 top-3 z-40 grid size-10 place-items-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-sm lg:hidden"
      >
        {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
      </button>

      {mobileOpen ? (
        <>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          />
          <aside className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-[#101828] text-[#cbd5e1] shadow-xl lg:hidden">
            <div className="flex h-16 items-center gap-3 border-b border-[#1f2937] px-5">
              <div className="grid size-9 place-items-center rounded-lg bg-blue-600 text-white">
                <ShieldCheck className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{companyName}</p>
                <p className="text-xs text-[#64748b]">Workforce Admin</p>
              </div>
            </div>
            <AccountCard name={userName} email={userEmail} roles={roles} />
            <NavigationLinks permissions={permissions} onNavigate={() => setMobileOpen(false)} />
            <div className="mt-auto border-t border-[#1f2937] p-3">
              <LogoutButton />
            </div>
          </aside>
        </>
      ) : null}
    </>
  );
}
