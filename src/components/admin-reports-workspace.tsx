"use client";

import { useMemo, useState } from "react";
import { Download, FileBarChart2 } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";

export type ReportOption = { type: string; title: string; description: string; supportsDates: boolean; supportsClient: boolean; supportsLocation: boolean };
type ClientOption = { id: string; companyName: string };
type LocationOption = { id: string; name: string; clientId: string };

export function AdminReportsWorkspace({ reports, clients, locations }: { reports: ReportOption[]; clients: ClientOption[]; locations: LocationOption[] }) {
  const [selectedType, setSelectedType] = useState(reports[0]?.type ?? "");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [clientId, setClientId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [error, setError] = useState("");
  const report = reports.find(item => item.type === selectedType);
  const visibleLocations = useMemo(() => locations.filter(location => !clientId || location.clientId === clientId), [locations, clientId]);

  function exportReport() {
    if (!report) return;
    if (report.supportsDates && from && to && to < from) {
      setError("The end date must be on or after the start date.");
      return;
    }
    setError("");
    const query = new URLSearchParams({ type: report.type });
    if (report.supportsDates && from) query.set("from", from);
    if (report.supportsDates && to) query.set("to", to);
    if (report.supportsClient && clientId) query.set("clientId", clientId);
    if (report.supportsLocation && locationId) query.set("locationId", locationId);
    window.location.assign(`/api/v1/reports/export?${query.toString()}`);
  }

  return <div className="space-y-6 p-6">
    <PageHeader title="Reports" description="Build and download operational reports from current database records." />
    {!reports.length ? <section className="rounded-xl border border-slate-200 bg-white p-8 text-center"><FileBarChart2 className="mx-auto size-8 text-slate-400" /><h2 className="mt-3 font-semibold text-slate-900">Report export access required</h2><p className="mt-1 text-sm text-slate-500">Your account can view this area but does not have permission to export reports.</p></section> : <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.8fr)]">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-4"><h2 className="font-semibold text-slate-900">Choose a report</h2><p className="mt-1 text-sm text-slate-500">Select the data set you want to export.</p></div><div className="grid gap-3 sm:grid-cols-2">{reports.map(item => <button key={item.type} type="button" aria-pressed={selectedType === item.type} onClick={() => { setSelectedType(item.type); setError(""); }} className={`rounded-lg border p-4 text-left transition ${selectedType === item.type ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100" : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"}`}><span className="flex items-center gap-2 text-sm font-semibold text-slate-900"><FileBarChart2 className="size-4 text-blue-600" />{item.title}</span><span className="mt-2 block text-xs leading-5 text-slate-500">{item.description}</span></button>)}</div></section>
      <section className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-semibold text-slate-900">Export options</h2><p className="mt-1 text-sm text-slate-500">{report?.title ?? "Choose a report"}</p>
        {report && <div className="mt-4 space-y-4">{report.supportsDates && <div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-1.5 text-xs font-medium text-slate-600">From date<input type="date" value={from} onChange={event => setFrom(event.target.value)} className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm" /></label><label className="grid gap-1.5 text-xs font-medium text-slate-600">To date<input type="date" value={to} onChange={event => setTo(event.target.value)} className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm" /></label></div>}
          {report.supportsClient && clients.length > 0 && <label className="grid gap-1.5 text-xs font-medium text-slate-600">Client<select value={clientId} onChange={event => { setClientId(event.target.value); setLocationId(""); }} className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm"><option value="">All clients</option>{clients.map(client => <option key={client.id} value={client.id}>{client.companyName}</option>)}</select></label>}
          {report.supportsLocation && locations.length > 0 && <label className="grid gap-1.5 text-xs font-medium text-slate-600">Location<select value={locationId} onChange={event => setLocationId(event.target.value)} className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm"><option value="">All locations</option>{visibleLocations.map(location => <option key={location.id} value={location.id}>{location.name}</option>)}</select></label>}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <Button type="button" className="w-full" onClick={exportReport}><Download className="size-4" />Download CSV</Button>
          <p className="text-xs leading-5 text-slate-500">The export uses the current filters and downloads a CSV file you can open in spreadsheet software.</p>
        </div>}
      </section>
    </div>}
  </div>;
}
