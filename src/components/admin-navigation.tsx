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
  LogOut,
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
  Menu,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { LogoutButton } from "@/components/logout-button";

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
      { label: "Users & Roles", href: "/admin/users", icon: UserCog, permission: "users.read" },
      { label: "Settings", href: "/admin/settings", icon: Settings, permission: "settings.read" },
    ],
  },
];

function AccountCard({
  name,
  email,
  roles,
}: {
  name: string;
  email: string;
  roles: string[];
}) {
  const initials = name.trim().slice(0, 2).toUpperCase() || "AD";

  return (
    <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-4">
      <div className="grid size-10 shrink-0 place-items-center rounded-full bg-slate-700 text-sm font-semibold text-white">
        {initials}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-white">{name || "Administrator"}</p>
        <p className="truncate text-xs text-slate-400">{email}</p>
        <p className="mt-1 truncate text-[11px] text-slate-500">{roles.join(", ") || "No role"}</p>
      </div>
    </div>
  );
}

function NavigationLinks({
  permissions,
  onNavigate,
}: {
  permissions: string[];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const granted = new Set(permissions);

  const can = (permission: string) =>
    granted.has("*") || granted.has(permission);

  return (
    <nav aria-label="Main navigation" className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-5">
      {NAVIGATION_GROUPS.map((group) => {
        const visible = group.items.filter((item) => can(item.permission));
        if (visible.length === 0) return null;

        return (
          <div key={group.label}>
            <p className="px-3 pb-2 text-[10px] font-semibold tracking-[0.14em] text-slate-500 uppercase">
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
                    className={cn(
                      "flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition",
                      active
                        ? "bg-blue-600 text-white"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white",
                    )}
                  >
                    <item.icon className="size-4 shrink-0" />
                    {item.label}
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
}: {
  userName: string;
  userEmail: string;
  roles: string[];
  permissions: string[];
}) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-800 bg-[#101828] text-slate-300 lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-slate-800 px-6">
          <div className="grid size-9 place-items-center rounded-lg bg-blue-600 text-white">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Sentinel</p>
            <p className="text-xs text-slate-500">Workforce Admin</p>
          </div>
        </div>
        <AccountCard name={userName} email={userEmail} roles={roles} />
        <NavigationLinks permissions={permissions} />
        <div className="mt-auto border-t border-slate-800 p-3">
          <LogoutButton />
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
            className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          />
          <aside className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-[#101828] text-slate-300 shadow-xl lg:hidden">
            <div className="flex h-16 items-center gap-3 border-b border-slate-800 px-5">
              <div className="grid size-9 place-items-center rounded-lg bg-blue-600 text-white">
                <ShieldCheck className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Sentinel</p>
                <p className="text-xs text-slate-500">Workforce Admin</p>
              </div>
            </div>
            <AccountCard name={userName} email={userEmail} roles={roles} />
            <NavigationLinks permissions={permissions} onNavigate={() => setMobileOpen(false)} />
            <div className="mt-auto border-t border-slate-800 p-3">
              <LogoutButton />
            </div>
          </aside>
        </>
      ) : null}
    </>
  );
}
