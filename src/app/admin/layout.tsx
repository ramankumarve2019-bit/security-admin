import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  BarChart3, Bell, BriefcaseBusiness, Building2, CalendarDays, ClipboardCheck,
  Clock3, FileText, LayoutDashboard, Settings, ShieldCheck, UserCog, Users, WalletCards,
} from "lucide-react";
import { auth } from "@/lib/auth";

const navigation = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Employees", href: "/admin/employees", icon: Users },
  { label: "Recruitment", href: "/admin/recruitment", icon: BriefcaseBusiness },
  { label: "Clients", href: "/admin/clients", icon: Building2 },
  { label: "Assignments", href: "/admin/assignments", icon: ClipboardCheck },
  { label: "Attendance", href: "/admin/attendance", icon: Clock3 },
  { label: "Duty Roster", href: "/admin/rosters", icon: CalendarDays },
  { label: "Payroll", href: "/admin/payroll", icon: WalletCards },
  { label: "Reports", href: "/admin/reports", icon: BarChart3 },
  { label: "Documents", href: "/admin/documents", icon: FileText },
];

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");

  return (
    <div className="min-h-screen bg-slate-100">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-800 bg-[#101828] text-slate-300 lg:block">
        <div className="flex h-16 items-center gap-3 border-b border-slate-800 px-6">
          <div className="grid size-9 place-items-center rounded-lg bg-blue-600 text-white"><ShieldCheck className="size-5" /></div>
          <div><p className="text-sm font-semibold text-white">Sentinel</p><p className="text-xs text-slate-500">Workforce Admin</p></div>
        </div>
        <nav className="space-y-1 px-3 py-5">
          {navigation.map((item) => (
            <a key={item.label} href={item.href}
              className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition hover:bg-slate-800 hover:text-white">
              <item.icon className="size-4" />{item.label}
            </a>
          ))}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 border-t border-slate-800 p-3">
          <a href="/admin/settings" className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm hover:bg-slate-800 hover:text-white">
            <Settings className="size-4" />Settings
          </a>
        </div>
      </aside>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
          <div><p className="text-sm font-semibold text-slate-900">Operations</p><p className="text-xs text-slate-500">Security Workforce Management</p></div>
          <div className="flex items-center gap-3">
            <button aria-label="Notifications" className="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-600"><Bell className="size-4" /></button>
            <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
              <div className="grid size-9 place-items-center rounded-full bg-slate-900 text-xs font-semibold text-white">{session.user.name?.slice(0, 2).toUpperCase()}</div>
              <div className="hidden sm:block"><p className="text-sm font-medium text-slate-900">{session.user.name}</p><p className="text-xs text-slate-500">{session.user.email}</p></div>
              <UserCog className="ml-1 size-4 text-slate-400" />
            </div>
          </div>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
