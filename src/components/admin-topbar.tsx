"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ChevronRight, Settings, UserCircle } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { LogoutButton } from "@/components/logout-button";
import { usePreferences } from "@/components/preferences-provider";

const LABELS: Record<string, string> = {
  admin: "Dashboard",
  employees: "Security Personnel",
  recruitment: "Recruitment",
  applications: "Recruitment",
  clients: "Clients",
  locations: "Client Locations",
  contracts: "Contracts",
  assignments: "Assignments",
  shifts: "Shifts",
  rosters: "Duty Roster",
  attendance: "Attendance",
  leaves: "Leave Management",
  payroll: "Salary & Payroll",
  billing: "Client Billing",
  invoices: "Invoices",
  payments: "Payments",
  incidents: "Incidents",
  complaints: "Complaints",
  announcements: "Announcements",
  messages: "Messages",
  notifications: "Notifications",
  reports: "Reports",
  users: "Back-office Users",
  roles: "Roles",
  permissions: "Permissions",
  settings: "System Settings",
  profile: "My Profile",
};

export function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-slate-500">
      <Link href="/admin" className="transition hover:text-slate-800">
        Home
      </Link>
      {segments.slice(1).map((segment, index) => {
        const href = `/${segments.slice(0, index + 2).join("/")}`;
        const isLast = index === segments.length - 2;
        const label = LABELS[segment] ?? segment.replace(/-/g, " ");

        return (
          <React.Fragment key={href}>
            <ChevronRight className="size-3 text-slate-300" />
            {isLast ? (
              <span className="font-medium text-slate-700 capitalize">{label}</span>
            ) : (
              <Link href={href} className="transition hover:text-slate-800">
                {label}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}

export function Topbar({
  userName,
  unreadNotifications,
}: {
  userName: string;
  unreadNotifications: number;
}) {
  const { preferences } = usePreferences();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 pl-16 pr-4 backdrop-blur sm:px-6">
      <div className="hidden min-w-0 sm:block">
        <p className="truncate text-sm font-semibold text-slate-900">Security Operations</p>
        <p className="truncate text-xs text-slate-500">Workforce management console</p>
      </div>

      <div className="flex items-center gap-2">
        {preferences.showNotifications ? <Button
          asChild
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={`Notifications (${unreadNotifications} unread)`}
        >
          <Link href="/admin/notifications">
            <Bell className="size-4" />
            {preferences.showNotificationBadge && unreadNotifications > 0 ? (
              <span className="absolute -top-0.5 -right-0.5 grid min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
                {unreadNotifications > 99 ? "99+" : unreadNotifications}
              </span>
            ) : null}
          </Link>
        </Button> : null}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="gap-2 px-2">
              <span className="grid size-8 place-items-center rounded-full bg-[#101828] text-xs font-semibold text-white">
                {userName.trim().slice(0, 2).toUpperCase() || "AD"}
              </span>
              <span className="hidden max-w-32 truncate text-sm font-medium text-slate-700 md:inline">
                {userName}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-52">
            <DropdownMenuLabel>Signed in as</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/admin/profile">
                <UserCircle className="size-4" />
                My profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/admin/settings">
                <Settings className="size-4" />
                Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <LogoutButton variant="menu" />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
