"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2, Eye } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaginationControls, usePaginatedItems } from "@/components/pagination";

export type ManagedClient = { id: string; code: string; companyName: string; businessCategory: string; contactPersonName: string; contactNumber: string; email: string | null; gstNumber: string | null; billingAddress: string | null; businessAddress: string | null; city: string | null; state: string | null; pinCode: string | null; status: string; notes: string | null; _count: { locations: number; contracts: number; assignments: number } };
const blank = { companyName: "", businessCategory: "", contactPersonName: "", contactNumber: "", email: "", gstNumber: "", billingAddress: "", businessAddress: "", city: "", state: "", pinCode: "", status: "ACTIVE", notes: "" };
type FormData = typeof blank;

export function ClientManagement({ clients, canCreate, canUpdate }: { clients: ManagedClient[]; canCreate: boolean; canUpdate: boolean }) {
  const router = useRouter();
  const paginated = usePaginatedItems(clients);
  const [editing, setEditing] = useState<ManagedClient | null>(null);
  const [form, setForm] = useState<FormData>(blank);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  function startCreate() { setEditing(null); setForm(blank); setError(""); setOpen(true); }
  function startEdit(client: ManagedClient) {
    setEditing(client); setError("");
    setForm({ companyName: client.companyName, businessCategory: client.businessCategory, contactPersonName: client.contactPersonName, contactNumber: client.contactNumber, email: client.email ?? "", gstNumber: client.gstNumber ?? "", billingAddress: client.billingAddress ?? "", businessAddress: client.businessAddress ?? "", city: client.city ?? "", state: client.state ?? "", pinCode: client.pinCode ?? "", status: client.status, notes: client.notes ?? "" });
    setOpen(true);
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const payload = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim()])) as FormData;
      if (editing) await apiRequest(`/clients/${editing.id}`, { method: "PATCH", json: payload });
      else await apiRequest("clients", { method: "POST", json: payload });
      setOpen(false); router.refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to save client"); }
    finally { setSaving(false); }
  }
  async function remove(client: ManagedClient) {
    if (!window.confirm(`Archive ${client.companyName}? It will be removed from active client lists.`)) return;
    try { await apiRequest(`/clients/${client.id}`, { method: "DELETE" }); router.refresh(); }
    catch (reason) { window.alert(reason instanceof Error ? reason.message : "Unable to archive client"); }
  }
  function update(key: keyof FormData, value: string) { setForm((current) => ({ ...current, [key]: value })); }

  return <>
    {canCreate && <div className="mb-4 flex justify-end"><Button onClick={startCreate}><Plus />Add client</Button></div>}
    <div className="grid gap-4 xl:grid-cols-2">{paginated.items.map((client) => <article key={client.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs text-slate-500">{client.code} · {client.businessCategory}</p><h2 className="mt-1 truncate text-base font-semibold text-slate-950">{client.companyName}</h2></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">{client.status}</span></div><div className="mt-4 grid gap-2 text-sm text-slate-600 sm:grid-cols-2"><p><span className="text-slate-400">Contact:</span> {client.contactPersonName}</p><p><span className="text-slate-400">Phone:</span> {client.contactNumber}</p><p><span className="text-slate-400">Email:</span> {client.email || "—"}</p><p><span className="text-slate-400">Location:</span> {[client.city, client.state].filter(Boolean).join(", ") || "—"}</p></div><div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3 text-xs"><Link className="rounded-md bg-slate-50 px-3 py-2 font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700" href={`/admin/locations?clientId=${client.id}`}>{client._count.locations} locations</Link><Link className="rounded-md bg-slate-50 px-3 py-2 font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700" href={`/admin/contracts?clientId=${client.id}`}>{client._count.contracts} contracts</Link><span className="rounded-md bg-slate-50 px-3 py-2 text-slate-600">{client._count.assignments} assignments</span><div className="ml-auto flex gap-1"><Button asChild size="sm" variant="ghost"><Link href={`/admin/clients/${client.id}`}><Eye />View</Link></Button>{canUpdate && <><Button size="sm" variant="ghost" onClick={() => startEdit(client)}><Pencil />Edit</Button><Button size="sm" variant="ghost" className="text-red-700 hover:bg-red-50 hover:text-red-800" onClick={() => remove(client)}><Trash2 />Archive</Button></>}</div></div></article>)}{!clients.length && <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">No clients have been added yet.</div>}</div>
    <PaginationControls page={paginated.page} pageCount={paginated.pageCount} total={paginated.total} onPageChange={paginated.setPage} />
    {open && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}><form onSubmit={submit} className="my-6 max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl"><div className="mb-5"><h2 className="text-lg font-semibold text-slate-950">{editing ? "Update client" : "Add client"}</h2><p className="mt-1 text-sm text-slate-500">Enter the company and primary contact details.</p></div><div className="grid gap-4 sm:grid-cols-2">{([ ["companyName", "Company name", true], ["businessCategory", "Business category", true], ["contactPersonName", "Primary contact", true], ["contactNumber", "Contact number", true], ["email", "Email", false], ["gstNumber", "GST number", false], ["businessAddress", "Business address", false], ["billingAddress", "Billing address", false], ["city", "City", false], ["state", "State", false], ["pinCode", "PIN code", false] ] as const).map(([key, title, required]) => <label className="grid gap-1.5" key={key}><Label htmlFor={`client-${key}`}>{title}{required ? " *" : ""}</Label><Input id={`client-${key}`} required={required} type={key === "email" ? "email" : "text"} value={form[key]} onChange={(event) => update(key, event.target.value)} /></label>)}<label className="grid gap-1.5"><Label htmlFor="client-status">Status</Label><select id="client-status" className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm" value={form.status} onChange={(event) => update("status", event.target.value)}><option value="ACTIVE">Active</option><option value="PROSPECT">Prospect</option><option value="INACTIVE">Inactive</option></select></label><label className="grid gap-1.5 sm:col-span-2"><Label htmlFor="client-notes">Notes</Label><textarea id="client-notes" className="min-h-20 rounded-lg border border-slate-300 p-3 text-sm" value={form.notes} onChange={(event) => update("notes", event.target.value)} /></label></div>{error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}<div className="mt-6 flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Add client"}</Button></div></form></div>}
  </>;
}
