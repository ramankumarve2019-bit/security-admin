"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";

type Row = Record<string, any>;
const date = (value?: string | Date | null) => value ? new Date(value).toLocaleDateString("en-IN", { dateStyle: "medium" }) : "—";
const time = (value?: string | Date | null) => value ? new Date(value).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "—";

export function AdminWorkforce({ section, title, description, canCreate, canUpdate, canApprove }: { section: string; title: string; description: string; canCreate: boolean; canUpdate: boolean; canApprove: boolean }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [start, setStart] = useState("08:00");
  const [end, setEnd] = useState("16:00");
  const [leaveTypes, setLeaveTypes] = useState<Row[]>([]);
  const [employees, setEmployees] = useState<Row[]>([]);
  const [leaveForm, setLeaveForm] = useState({ employeeId: "", leaveTypeId: "", fromDate: "", toDate: "", reason: "" });

  const load = useCallback(async () => {
    setError("");
    try {
      const endpoint = section === "assignments" ? "assignments" : section === "shifts" ? "shifts" : section === "rosters" ? "rosters" : section === "attendance" ? "attendance?pageSize=100" : "leaves";
      const result = await apiRequest<any>(endpoint);
      setRows(Array.isArray(result) ? result : result.items ?? []);
      if (section === "leaves" && canCreate) {
        const [types, people] = await Promise.all([apiRequest<Row[]>("leaves/types"), apiRequest<any>("employees?pageSize=100")]);
        setLeaveTypes(types); setEmployees(Array.isArray(people) ? people : people.items ?? []);
      }
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load records"); }
  }, [section, canCreate]);

  useEffect(() => { void load(); }, [load]);
  async function act(key: string, action: () => Promise<unknown>) {
    setBusy(key); setError("");
    try { await action(); await load(); } catch (reason) { setError(reason instanceof Error ? reason.message : "The request could not be completed"); }
    finally { setBusy(""); }
  }

  async function createShift(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await act("create", () => apiRequest("shifts", { method: "POST", json: { code, name, startTime: start, endTime: end, shiftType: "CUSTOM" } }));
    setName(""); setCode("");
  }
  async function createLeave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await act("create", () => apiRequest("leaves", { method: "POST", json: leaveForm }));
    setLeaveForm({ employeeId: "", leaveTypeId: "", fromDate: "", toDate: "", reason: "" });
  }
  async function review(id: string, status: "APPROVED" | "REJECTED") {
    await act(id, () => apiRequest(`leaves/${id}`, { method: "PATCH", json: { status } }));
  }
  async function updateAssignment(id: string, status: string) {
    await act(id, () => apiRequest(`assignments/${id}`, { method: "PATCH", json: { status } }));
  }

  const columns = section === "assignments" ? ["Personnel", "Client / location", "Role / shift", "Period", "Status"] : section === "shifts" ? ["Shift", "Hours", "Duration", "Locations"] : section === "rosters" ? ["Roster", "Location", "Period", "Entries", "Status"] : section === "attendance" ? ["Personnel", "Date / location", "Shift", "Check in / out", "Status"] : ["Personnel", "Leave type", "Dates", "Days", "Reason", "Status"];
  return <div className="space-y-6 p-6">
    <header><h1 className="text-2xl font-semibold text-slate-950">{title}</h1><p className="mt-1 text-sm text-slate-600">{description}</p></header>
    {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    {section === "shifts" && canCreate && <Card><CardHeader><CardTitle>Create shift</CardTitle></CardHeader><CardContent><form onSubmit={createShift} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"><Input required placeholder="Shift code" value={code} onChange={e => setCode(e.target.value)} /><Input required placeholder="Shift name" value={name} onChange={e => setName(e.target.value)} /><label className="text-xs text-slate-500">Starts<Input aria-label="Start time" type="time" value={start} onChange={e => setStart(e.target.value)} /></label><label className="text-xs text-slate-500">Ends<Input aria-label="End time" type="time" value={end} onChange={e => setEnd(e.target.value)} /></label><Button disabled={busy === "create"}>Add shift</Button></form></CardContent></Card>}
    {section === "leaves" && canCreate && <Card><CardHeader><CardTitle>Record leave request</CardTitle></CardHeader><CardContent><form onSubmit={createLeave} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><select required aria-label="Employee" className="h-10 rounded-md border px-3 text-sm" value={leaveForm.employeeId} onChange={e => setLeaveForm({ ...leaveForm, employeeId: e.target.value })}><option value="">Select employee</option>{employees.map(x => <option key={x.id} value={x.id}>{x.fullName} · {x.employeeCode}</option>)}</select><select required aria-label="Leave type" className="h-10 rounded-md border px-3 text-sm" value={leaveForm.leaveTypeId} onChange={e => setLeaveForm({ ...leaveForm, leaveTypeId: e.target.value })}><option value="">Select leave type</option>{leaveTypes.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select><Input required type="date" aria-label="From date" value={leaveForm.fromDate} onChange={e => setLeaveForm({ ...leaveForm, fromDate: e.target.value })} /><Input required type="date" aria-label="To date" value={leaveForm.toDate} onChange={e => setLeaveForm({ ...leaveForm, toDate: e.target.value })} /><Input required placeholder="Reason" value={leaveForm.reason} onChange={e => setLeaveForm({ ...leaveForm, reason: e.target.value })} /><Button disabled={busy === "create"}>Submit request</Button></form></CardContent></Card>}
    <Card><CardHeader><CardTitle>{title} <span className="text-sm font-normal text-slate-500">({rows.length})</span></CardTitle></CardHeader><CardContent className="overflow-x-auto p-0"><Table><TableHeader><TableRow>{columns.map(c => <TableHead key={c}>{c}</TableHead>)}{section === "leaves" && canApprove && <TableHead>Review</TableHead>}</TableRow></TableHeader><TableBody>
      {rows.map(row => <TableRow key={row.id}>
        {section === "assignments" && <><TableCell className="font-medium">{row.employee?.fullName}<div className="text-xs text-slate-500">{row.employee?.employeeCode}</div></TableCell><TableCell>{row.client?.companyName}<div className="text-xs text-slate-500">{row.location?.name}</div></TableCell><TableCell>{row.designation}<div className="text-xs text-slate-500">{row.shift?.name ?? "No shift"}</div></TableCell><TableCell>{date(row.startDate)} – {date(row.endDate)}</TableCell><TableCell>{canUpdate && ["ACTIVE", "SCHEDULED"].includes(row.status) ? <select aria-label={`Update assignment for ${row.employee?.fullName}`} disabled={busy === row.id} className="h-9 rounded-md border border-slate-200 bg-white px-2 text-sm" value={row.status} onChange={e => void updateAssignment(row.id, e.target.value)}><option value="ACTIVE">Active</option><option value="SCHEDULED">Scheduled</option><option value="RELIEVED">Relieved</option><option value="TRANSFERRED">Transferred</option></select> : <StatusBadge status={row.status} />}</TableCell></>}
        {section === "shifts" && <><TableCell className="font-medium">{row.name}<div className="text-xs text-slate-500">{row.code} · {row.shiftType}</div></TableCell><TableCell>{row.startTime}–{row.endTime}</TableCell><TableCell>{Number(row.durationHours).toFixed(1)} hours</TableCell><TableCell>{row.locationShifts?.map((x: Row) => x.location?.name).join(", ") || "No locations linked"}</TableCell></>}
        {section === "rosters" && <><TableCell className="font-medium">{row.name}<div className="text-xs text-slate-500">{row.rosterType}</div></TableCell><TableCell>{row.location?.client?.companyName}<div className="text-xs text-slate-500">{row.location?.name}</div></TableCell><TableCell>{date(row.startDate)} – {date(row.endDate)}</TableCell><TableCell>{row.entries?.length ?? 0}</TableCell><TableCell><StatusBadge status={row.status} /></TableCell></>}
        {section === "attendance" && <><TableCell className="font-medium">{row.employee?.fullName}<div className="text-xs text-slate-500">{row.employee?.employeeCode}</div></TableCell><TableCell>{date(row.date)}<div className="text-xs text-slate-500">{row.location?.name ?? "—"}</div></TableCell><TableCell>{row.shift?.name ?? "—"}</TableCell><TableCell>{time(row.checkIn)} / {time(row.checkOut)}</TableCell><TableCell><StatusBadge status={row.status} /></TableCell></>}
        {section === "leaves" && <><TableCell className="font-medium">{row.employee?.fullName}<div className="text-xs text-slate-500">{row.employee?.employeeCode}</div></TableCell><TableCell>{row.leaveType?.name}</TableCell><TableCell>{date(row.fromDate)} – {date(row.toDate)}</TableCell><TableCell>{Number(row.days)}</TableCell><TableCell className="max-w-52 truncate">{row.reason}</TableCell><TableCell><StatusBadge status={row.status} /></TableCell>{canApprove && <TableCell>{row.status === "PENDING" ? <div className="flex gap-2"><Button size="sm" disabled={busy === row.id} onClick={() => void review(row.id, "APPROVED")}>Approve</Button><Button size="sm" variant="outline" disabled={busy === row.id} onClick={() => void review(row.id, "REJECTED")}>Reject</Button></div> : "—"}</TableCell>}</>}
      </TableRow>)}
      {!rows.length && <TableRow><TableCell colSpan={columns.length + (section === "leaves" && canApprove ? 1 : 0)} className="py-10 text-center text-slate-500">No records found.</TableCell></TableRow>}
    </TableBody></Table></CardContent></Card>
  </div>;
}
