import { Users, UserCheck, Building2, MapPin, ShieldCheck, WalletCards, Clock3, AlertTriangle } from "lucide-react";

const cards = [
  { label: "Total Employees", value: "—", icon: Users },
  { label: "Active Employees", value: "—", icon: UserCheck },
  { label: "Active Clients", value: "—", icon: Building2 },
  { label: "Client Locations", value: "—", icon: MapPin },
  { label: "Guards on Duty", value: "—", icon: ShieldCheck },
  { label: "Monthly Revenue", value: "—", icon: WalletCards },
  { label: "Pending Leave", value: "—", icon: Clock3 },
  { label: "Open Alerts", value: "—", icon: AlertTriangle },
];

export default function AdminDashboard() {
  return (
    <div className="p-6">
      <div className="mb-6"><p className="text-sm text-slate-500">Monday, 23 December 2026</p><h1 className="mt-1 text-2xl font-semibold text-slate-950">Operations Overview</h1></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <div><p className="text-sm font-medium text-slate-500">{card.label}</p><p className="mt-2 text-3xl font-semibold text-slate-950">{card.value}</p></div>
              <div className="grid size-10 place-items-center rounded-lg bg-blue-50 text-blue-600"><card.icon className="size-5" /></div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <section className="min-h-72 rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-semibold text-slate-950">Operations activity</h2><p className="mt-2 text-sm text-slate-500">Database-backed analytics will appear in Phase 2.</p></section>
        <section className="min-h-72 rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-semibold text-slate-950">Upcoming contracts</h2><p className="mt-2 text-sm text-slate-500">Contract alerts will appear after contract management is implemented.</p></section>
      </div>
    </div>
  );
}
