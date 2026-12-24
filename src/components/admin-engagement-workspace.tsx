"use client";

import type { FormEvent, ReactNode } from "react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/status-badge";
import { usePreferences } from "@/components/preferences-provider";
import { PaginationControls, usePaginatedItems } from "@/components/pagination";

function date(value: Date | null) {
  return value ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(value) : "—";
}

export function AdminEngagementWorkspace({ section, records, complaints = [], canCreate = {} }: { section: string; records: any[]; complaints?: any[]; canCreate?: Record<string, boolean> }) {
  const [createOpen, setCreateOpen] = useState(false);
  const [viewingDetails, setViewingDetails] = useState<{ kind: string; record: any } | null>(null);
  const { preferences } = usePreferences();
  const title = section === "incidents" ? "Incidents & complaints" : section === "announcements" ? "Announcements" : section === "messages" ? "Messages" : "Notifications";
  const notifications = section === "notifications" && !preferences.showReadNotifications
    ? records.filter((record) => !record.readAt)
    : records;
  const recordsPage = usePaginatedItems(records);
  const complaintsPage = usePaginatedItems(complaints);
  const notificationsPage = usePaginatedItems(notifications);
  return <div className="space-y-6 p-6">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div><h1 className="text-2xl font-semibold text-slate-950">{title}</h1><p className="mt-1 text-sm text-slate-600">Live records from the operations database.</p></div>
      {Object.values(canCreate).some(Boolean) && <Dialog open={createOpen} onOpenChange={setCreateOpen}><DialogTrigger asChild><Button className="shrink-0">Add {section === "incidents" ? "incident / complaint" : section.slice(0, -1)}</Button></DialogTrigger><DialogContent className="max-w-2xl"><DialogHeader><DialogTitle>Add {section === "incidents" ? "incident or complaint" : section.slice(0, -1)}</DialogTitle><DialogDescription>Enter the details below to save this record.</DialogDescription></DialogHeader><ManualCreatePanel section={section} canCreate={canCreate} onCreated={() => setCreateOpen(false)} /></DialogContent></Dialog>}
    </header>
    {section === "incidents" && <><Records title="Incidents" count={records.length} footer={<PaginationControls page={recordsPage.page} pageCount={recordsPage.pageCount} total={recordsPage.total} onPageChange={recordsPage.setPage} />}><thead><tr><H>Reference</H><H>Incident</H><H>Client / location</H><H>Severity</H><H>Status</H><H>Occurred</H><H>Details</H></tr></thead><tbody>{recordsPage.items.map(x => <tr key={x.id}><D><strong>{x.referenceNumber}</strong></D><D><strong>{x.title}</strong><div className="max-w-sm truncate text-xs text-slate-500">{x.description}</div></D><D>{x.client?.companyName ?? "—"}<div className="text-xs text-slate-500">{x.location?.name ?? "—"}</div></D><D><StatusBadge status={x.severity} /></D><D><StatusBadge status={x.status} /></D><D>{date(x.occurredAt)}</D><D><ViewDetailsButton label="View incident details" onClick={() => setViewingDetails({ kind: "incidents", record: x })} /></D></tr>)}</tbody></Records><Records title="Complaints" count={complaints.length} footer={<PaginationControls page={complaintsPage.page} pageCount={complaintsPage.pageCount} total={complaintsPage.total} onPageChange={complaintsPage.setPage} />}><thead><tr><H>Reference</H><H>Complainant</H><H>Category</H><H>Client</H><H>Status</H><H>Received</H><H>Details</H></tr></thead><tbody>{complaintsPage.items.map((x: any) => <tr key={x.id}><D><strong>{x.referenceNumber}</strong></D><D>{x.complainantName}<div className="text-xs text-slate-500">{x.complainantContact ?? ""}</div></D><D>{x.category.replaceAll("_", " ")}</D><D>{x.client?.companyName ?? "—"}</D><D><StatusBadge status={x.status} /></D><D>{date(x.receivedAt)}</D><D><ViewDetailsButton label="View complaint details" onClick={() => setViewingDetails({ kind: "complaints", record: x })} /></D></tr>)}</tbody></Records></>}
    {section === "announcements" && <Card><CardHeader><CardTitle>Announcements <span className="text-sm font-normal text-slate-500">({records.length})</span></CardTitle></CardHeader><CardContent className="divide-y p-0">{recordsPage.items.map(x => <article key={x.id} className="px-5 py-4"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold text-slate-900">{x.title}</h2><div className="flex gap-2"><StatusBadge status={x.priority} /><StatusBadge status={x.status} /><ViewDetailsButton label="View announcement details" onClick={() => setViewingDetails({ kind: "announcements", record: x })} /></div></div><p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{x.body}</p><p className="mt-3 text-xs text-slate-500">{x.audience.replaceAll("_", " ")} · Published {date(x.publishedAt)}{x.expiresAt ? ` · Expires ${date(x.expiresAt)}` : ""}</p></article> )}<PaginationControls page={recordsPage.page} pageCount={recordsPage.pageCount} total={recordsPage.total} onPageChange={recordsPage.setPage} />{!records.length && <Empty />}</CardContent></Card>}
    {section === "messages" && <Records title="Messages" count={records.length} footer={<PaginationControls page={recordsPage.page} pageCount={recordsPage.pageCount} total={recordsPage.total} onPageChange={recordsPage.setPage} />}><thead><tr><H>Subject</H><H>From</H><H>To</H><H>Channel</H><H>Status</H><H>Sent</H><H>Details</H></tr></thead><tbody>{recordsPage.items.map(x => <tr key={x.id}><D><strong>{x.subject}</strong><div className="max-w-sm truncate text-xs text-slate-500">{x.body}</div></D><D>{x.sender?.name ?? "System"}</D><D>{x.recipient?.name ?? x.recipientEmployee?.fullName ?? x.location?.name ?? x.client?.companyName ?? "—"}</D><D>{x.channel.replaceAll("_", " ")}</D><D><StatusBadge status={x.status} /></D><D>{date(x.sentAt)}</D><D><ViewDetailsButton label="View message details" onClick={() => setViewingDetails({ kind: "messages", record: x })} /></D></tr>)}</tbody></Records>}
    {section === "notifications" && <Records title="Notifications" count={notifications.length} footer={<PaginationControls page={notificationsPage.page} pageCount={notificationsPage.pageCount} total={notificationsPage.total} onPageChange={notificationsPage.setPage} />}><thead><tr><H>Notification</H><H>Recipient</H><H>Priority</H><H>Read</H><H>Created</H><H>Details</H></tr></thead><tbody>{notificationsPage.items.map(x => <tr key={x.id}><D><strong>{x.title}</strong><div className="max-w-lg whitespace-pre-wrap text-xs text-slate-500">{x.body}</div></D><D>{x.user?.name ?? x.employee?.fullName ?? "Everyone"}</D><D><StatusBadge status={x.priority} /></D><D>{x.readAt ? date(x.readAt) : <span className="font-medium text-blue-700">Unread</span>}</D><D>{date(x.createdAt)}</D><D><ViewDetailsButton label="View notification details" onClick={() => setViewingDetails({ kind: "notifications", record: x })} /></D></tr>)}</tbody></Records>}
    <EngagementDetailsDialog details={viewingDetails} onClose={() => setViewingDetails(null)} />
  </div>;
}

function ViewDetailsButton({ label, onClick }: { label: string; onClick: () => void }) {
  return <Button type="button" size="icon-sm" variant="ghost" aria-label={label} title="View details" onClick={onClick}><Eye className="size-4" /></Button>;
}

function EngagementDetailsDialog({ details, onClose }: { details: { kind: string; record: any } | null; onClose: () => void }) {
  if (!details) return null;
  const { kind, record } = details;
  const recipient = record.user?.name ?? record.employee?.fullName ?? record.recipient?.name ?? record.recipientEmployee?.fullName ?? record.location?.name ?? record.client?.companyName ?? "Everyone";
  const heading = kind === "incidents" ? "Incident details" : kind === "complaints" ? "Complaint details" : kind === "announcements" ? "Announcement details" : kind === "messages" ? "Message details" : "Notification details";
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}><DialogContent className="max-w-xl"><DialogHeader><DialogTitle>{heading}</DialogTitle><DialogDescription>Full record details.</DialogDescription></DialogHeader><div className="grid gap-4 sm:grid-cols-2">
    {kind === "incidents" && <><DetailItem label="Reference" value={record.referenceNumber} /><DetailItem label="Severity" value={record.severity} /><DetailItem label="Status" value={record.status} /><DetailItem label="Occurred" value={date(record.occurredAt)} /><DetailItem label="Client" value={record.client?.companyName ?? "—"} /><DetailItem label="Location" value={record.location?.name ?? "—"} /><div className="sm:col-span-2"><DetailItem label="Title" value={record.title} /></div><div className="sm:col-span-2"><DetailItem label="Description" value={record.description} /></div></>}
    {kind === "complaints" && <><DetailItem label="Reference" value={record.referenceNumber} /><DetailItem label="Category" value={record.category?.replaceAll("_", " ") ?? "—"} /><DetailItem label="Complainant" value={record.complainantName} /><DetailItem label="Contact" value={record.complainantContact ?? "—"} /><DetailItem label="Client" value={record.client?.companyName ?? "—"} /><DetailItem label="Status" value={record.status} /><DetailItem label="Received" value={date(record.receivedAt)} /><div className="sm:col-span-2"><DetailItem label="Complaint" value={record.description} /></div></>}\n    {kind === "announcements" && <><DetailItem label="Priority" value={record.priority} /><DetailItem label="Status" value={record.status} /><DetailItem label="Audience" value={record.audience?.replaceAll("_", " ") ?? "—"} /><DetailItem label="Published" value={date(record.publishedAt)} /><DetailItem label="Expires" value={record.expiresAt ? date(record.expiresAt) : "No expiry"} /><div className="sm:col-span-2"><DetailItem label="Title" value={record.title} /></div><div className="sm:col-span-2"><DetailItem label="Announcement" value={record.body} /></div></>}
    {kind === "messages" && <><DetailItem label="From" value={record.sender?.name ?? "System"} /><DetailItem label="To" value={recipient} /><DetailItem label="Channel" value={record.channel?.replaceAll("_", " ") ?? "—"} /><DetailItem label="Status" value={record.status} /><DetailItem label="Sent" value={date(record.sentAt)} /><div className="sm:col-span-2"><DetailItem label="Subject" value={record.subject} /></div><div className="sm:col-span-2"><DetailItem label="Message" value={record.body} /></div></>}
    {kind === "notifications" && <><DetailItem label="Recipient" value={recipient} /><DetailItem label="Type" value={record.type?.replaceAll("_", " ") ?? "—"} /><DetailItem label="Priority" value={record.priority} /><DetailItem label="Read" value={record.readAt ? date(record.readAt) : "Unread"} /><DetailItem label="Created" value={date(record.createdAt)} /><div className="sm:col-span-2"><DetailItem label="Title" value={record.title} /></div><div className="sm:col-span-2"><DetailItem label="Notification" value={record.body} /></div></>}
  </div></DialogContent></Dialog>;
}

function DetailItem({ label, value }: { label: string; value: string | null | undefined }) {
  return <div className="min-w-0"><p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-900">{value || "—"}</p></div>;
}

function ManualCreatePanel({ section, canCreate, onCreated }: { section: string; canCreate: Record<string, boolean>; onCreated: () => void }) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>({ severity: "MEDIUM", category: "OTHER", priority: "NORMAL", type: "MESSAGE", channel: "IN_APP" });
  const [employees, setEmployees] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (section === "incidents" || section === "messages" || section === "notifications") {
      apiRequest<any>("employees?pageSize=100").then(data => setEmployees(Array.isArray(data) ? data : data.items ?? [])).catch(() => {});
    }
    if (section === "incidents") {
      Promise.all([apiRequest<any[]>("clients"), apiRequest<any[]>("locations")]).then(([c, l]) => { setClients(c); setLocations(l); }).catch(() => {});
    }
  }, [section]);
  const set = (key: string, value: string) => setValues(current => ({ ...current, [key]: value }));
  const field = (key: string, label: string, type = "text", required = true) => <label className="space-y-1 text-xs font-medium text-slate-600" key={key}>{label}<Input required={required} type={type} value={values[key] ?? ""} onChange={event => set(key, event.target.value)} /></label>;
  const select = (key: string, label: string, options: [string, string][], required = true) => <label className="space-y-1 text-xs font-medium text-slate-600" key={key}>{label}<select required={required} className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm" value={values[key] ?? ""} onChange={event => set(key, event.target.value)}><option value="">Select {label.toLowerCase()}</option>{options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>;
  const area = (key: string, label: string, required = true) => <label className="space-y-1 text-xs font-medium text-slate-600 md:col-span-2" key={key}>{label}<textarea required={required} rows={3} className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm" value={values[key] ?? ""} onChange={event => set(key, event.target.value)} /></label>;
  async function submit(event: FormEvent<HTMLFormElement>, kind = section) {
    event.preventDefault(); setError(""); setSaving(true);
    try {
      const endpoint = kind === "incidents" ? "/api/v1/incidents" : kind === "complaints" ? "/api/v1/complaints" : kind === "announcements" ? "/api/v1/announcements" : kind === "messages" ? "/api/v1/messages" : "/api/v1/notifications";
      const body = kind === "incidents" ? { title: values.title, description: values.description, severity: values.severity, occurredAt: new Date(values.occurredAt).toISOString(), clientId: values.clientId || undefined, locationId: values.locationId || undefined }
        : kind === "complaints" ? { complainantName: values.complainantName, complainantContact: values.complainantContact, category: values.category, description: values.description, clientId: values.clientId || undefined, locationId: values.locationId || undefined }
        : kind === "announcements" ? { title: values.title, body: values.body, audience: "ALL", priority: values.priority }
        : kind === "messages" ? { subject: values.subject, body: values.body, channel: values.channel, recipientEmployeeId: values.employeeId || undefined }
        : { title: values.title, body: values.body, type: values.type, priority: values.priority, employeeId: values.employeeId && values.employeeId !== "ALL" ? values.employeeId : undefined };
      await apiRequest(endpoint, { method: "POST", json: body });
      setValues({ severity: "MEDIUM", category: "OTHER", priority: "NORMAL", type: "MESSAGE", channel: "IN_APP" });
      router.refresh();
      onCreated();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not save this record"); }
    finally { setSaving(false); }
  }
  const showIncident = section === "incidents" && canCreate.incidents;
  const showComplaint = section === "incidents" && canCreate.complaints;
  if (!showIncident && !showComplaint && !canCreate[section]) return null;
  return <div className="space-y-5">
    {error && <p role="alert" className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {showIncident && <form onSubmit={event => void submit(event, "incidents")} className="grid gap-3 md:grid-cols-2"><h2 className="md:col-span-2 text-sm font-semibold text-slate-800">New incident</h2>{field("title", "Incident title")}{field("occurredAt", "Occurred at", "datetime-local")} {select("severity", "Severity", ["LOW", "MEDIUM", "HIGH", "CRITICAL"].map(x => [x, x]))}{select("clientId", "Client (optional)", clients.map(x => [x.id, x.companyName]), false)}{select("locationId", "Location (optional)", locations.filter(x => !values.clientId || x.clientId === values.clientId).map(x => [x.id, `${x.client?.companyName ? `${x.client.companyName} · ` : ""}${x.name}`]), false)}{area("description", "Description")}<Button disabled={saving} className="md:col-span-2">{saving ? "Saving…" : "Add incident"}</Button></form>}
    {showComplaint && <form onSubmit={event => void submit(event, "complaints")} className="grid gap-3 md:grid-cols-2"><h2 className="md:col-span-2 text-sm font-semibold text-slate-800">New complaint</h2>{field("complainantName", "Complainant name")}{field("complainantContact", "Contact", "text", false)}{select("category", "Category", ["SERVICE_QUALITY", "MISCONDUCT", "BILLING", "SAFETY", "ATTENDANCE", "OTHER"].map(x => [x, x.replaceAll("_", " ")]))}{select("clientId", "Client (optional)", clients.map(x => [x.id, x.companyName]), false)}{select("locationId", "Location (optional)", locations.filter(x => !values.clientId || x.clientId === values.clientId).map(x => [x.id, x.name]), false)}{area("description", "Complaint details")}<Button disabled={saving} className="md:col-span-2">{saving ? "Saving…" : "Add complaint"}</Button></form>}
    {section === "announcements" && canCreate.announcements && <form onSubmit={submit} className="grid gap-3 md:grid-cols-2">{field("title", "Title")}{select("priority", "Priority", ["LOW", "NORMAL", "HIGH", "URGENT"].map(x => [x, x]))}{area("body", "Announcement") }<Button disabled={saving} className="md:col-span-2">{saving ? "Saving…" : "Publish announcement"}</Button></form>}
    {section === "messages" && canCreate.messages && <form onSubmit={submit} className="grid gap-3 md:grid-cols-2">{field("subject", "Subject")}{select("channel", "Channel", ["IN_APP", "EMAIL", "PUSH", "SMS"].map(x => [x, x.replaceAll("_", " ")]))}{select("employeeId", "Employee recipient (optional)", employees.map(x => [x.id, `${x.fullName} · ${x.employeeCode}`]), false)}{area("body", "Message") }<Button disabled={saving} className="md:col-span-2">{saving ? "Sending…" : "Send message"}</Button></form>}
    {section === "notifications" && canCreate.notifications && <form onSubmit={submit} className="grid gap-3 md:grid-cols-2">{field("title", "Title")}{select("type", "Notification type", ["APPLICATION_STATUS", "ASSIGNMENT", "DUTY_NOTIFICATION", "SHIFT_CHANGE", "ATTENDANCE_REMINDER", "LEAVE_STATUS", "INCIDENT", "ANNOUNCEMENT", "MESSAGE", "PAYROLL", "INVOICE", "CONTRACT", "EMERGENCY"].map(x => [x, x.replaceAll("_", " ")]))}{select("priority", "Priority", ["LOW", "NORMAL", "HIGH", "URGENT"].map(x => [x, x]))}{select("employeeId", "Recipient", [["ALL", "Everyone"], ...employees.map(x => [x.id, `${x.fullName} · ${x.employeeCode}`] as [string, string])], false)}{area("body", "Notification") }<Button disabled={saving} className="md:col-span-2">{saving ? "Sending…" : "Create notification"}</Button></form>}
  </div>;
}

function Records({ title, count, children, footer }: { title: string; count: number; children: ReactNode; footer?: ReactNode }) {
  return <Card><CardHeader><CardTitle>{title} <span className="text-sm font-normal text-slate-500">({count})</span></CardTitle></CardHeader><CardContent className="overflow-x-auto p-0"><table className="w-full text-left text-sm"><>{children}</></table>{count === 0 && <Empty />}</CardContent>{footer}</Card>;
}
function H({ children }: { children: ReactNode }) { return <th className="whitespace-nowrap px-4 py-[var(--table-cell-y)] text-xs font-semibold uppercase tracking-wide text-slate-500">{children}</th>; }
function D({ children }: { children: ReactNode }) { return <td className="border-t border-slate-200 px-4 py-[var(--table-cell-y)] align-top text-slate-700">{children}</td>; }
function Empty() { return <p className="px-5 py-10 text-center text-sm text-slate-500">No records found.</p>; }
