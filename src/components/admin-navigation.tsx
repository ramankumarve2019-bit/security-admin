"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  Menu,
  Settings,
  ShieldCheck,
  UserCog,
  Users,
  WalletCards,
  X,
} from "lucide-react";
import { LogoutButton } from "@/components/logout-button";

const navigation = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Employees", href: "/admin/employees", icon: Users },
  { label: "Recruitment", href: "/admin/recruitment", icon: BriefcaseBusiness },
  { label: "Clients", href: "/admin/clients", icon: Building2 },
  { label: "Assignments", href: "/admin/assignments", icon: ClipboardCheck },
  { label: "Attendance", href: "/admin/attendance", icon: ClipboardCheck },
  { label: "Duty Roster", href: "/admin/rosters", icon: CalendarDays },
  { label: "Payroll", href: "/admin/payroll", icon: WalletCards },
  { label: "Reports", href: "/admin/reports", icon: BarChart3 },
  { label: "Documents", href: "/admin/documents", icon: FileText },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

function AccountDetails({ name, email }: { name: string; email: string }) {
  const initials = name.trim().slice(0, 2).toUpperCase() || "AD";

  return (
    <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-4">
      <div className="grid size-10 shrink-0 place-items-center rounded-full bg-slate-700 text-sm font-semibold text-white">
        {initials}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-white">{name || "Admin"}</p>
        <p className="truncate text-xs text-slate-400">{email}</p>
        <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
          <UserCog className="size-3" />
          Administrator
        </div>
      </div>
    </div>
  );
}

export function AdminNavigation({ userName, userEmail }: { userName: string; userEmail: string }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  function links(onNavigate?: () => void) {
    return navigation.map((item) => {
      const active =
        item.href === "/admin"
          ? pathname === item.href
          : pathname.startsWith(item.href);

      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={onNavigate}
          aria-current={active ? "page" : undefined}
          className={`flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition ${
            active
              ? "bg-blue-600 text-white"
              : "text-slate-300 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <item.icon className="size-4" />
          {item.label}
        </Link>
      );
    });
  }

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
        <AccountDetails name={userName} email={userEmail} />
        <nav aria-label="Main navigation" className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {links()}
        </nav>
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

      {mobileOpen && (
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
            <AccountDetails name={userName} email={userEmail} />
            <nav aria-label="Main navigation" className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-5">
              {links(() => setMobileOpen(false))}
            </nav>
            <div className="mt-auto border-t border-slate-800 p-3">
              <LogoutButton />
            </div>
          </aside>
        </>
      )}
    </>
  );
}
