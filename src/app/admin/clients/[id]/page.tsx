import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getUserPermissionSet, hasPermission } from "@/lib/rbac";
import { StatusBadge } from "@/components/status-badge";
import { Skeleton } from "@/components/ui/skeleton";

async function ClientDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");
  if (!hasPermission(await getUserPermissionSet(session.user.id), "clients.read")) notFound();
  const { id } = await params;
  const client = await prisma.client.findFirst({ where: { id, deletedAt: null }, include: { locations: { where: { deletedAt: null }, orderBy: { name: "asc" } }, contracts: { where: { deletedAt: null }, orderBy: { endDate: "asc" }, include: { location: { select: { name: true } } } } } });
  if (!client) notFound();
  return <div className="p-6"><Link href="/admin/clients" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"><ArrowLeft className="size-4" />Clients</Link><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-medium uppercase tracking-wide text-slate-500">{client.code} · {client.businessCategory}</p><h1 className="mt-1 text-2xl font-semibold text-slate-950">{client.companyName}</h1></div><StatusBadge status={client.status} /></div><div className="mt-6 grid gap-4 lg:grid-cols-2"><section className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="text-sm font-semibold text-slate-900">Company and contact</h2><dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2"><Detail label="Primary contact" value={client.contactPersonName} /><Detail label="Contact number" value={client.contactNumber} /><Detail label="Email" value={client.email ?? "—"} /><Detail label="GST number" value={client.gstNumber ?? "—"} /><Detail label="Business address" value={client.businessAddress ?? "—"} wide /><Detail label="Billing address" value={client.billingAddress ?? "—"} wide /><Detail label="City / State / PIN" value={[client.city, client.state, client.pinCode].filter(Boolean).join(", ") || "—"} /><Detail label="Notes" value={client.notes ?? "—"} wide /></dl></section><section className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="text-sm font-semibold text-slate-900">Locations</h2>{client.locations.length ? <div className="mt-3 divide-y divide-slate-100">{client.locations.map((location) => <div key={location.id} className="py-3"><p className="font-medium text-slate-900">{location.name} <span className="text-xs font-normal text-slate-500">{location.code}</span></p><p className="mt-1 text-sm text-slate-500">{[location.address, location.city, location.state].filter(Boolean).join(", ")} · {location.requiredGuards} guards required</p></div>)}</div> : <p className="mt-3 text-sm text-slate-500">No locations added.</p>}</section></div><section className="mt-4 rounded-xl border border-slate-200 bg-white p-5"><h2 className="text-sm font-semibold text-slate-900">Contracts</h2>{client.contracts.length ? <div className="mt-3 divide-y divide-slate-100">{client.contracts.map((contract) => <div key={contract.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-medium text-slate-900">{contract.title} <span className="text-xs font-normal text-slate-500">{contract.contractNumber}</span></p><p className="mt-1 text-sm text-slate-500">{contract.serviceType.replaceAll("_", " ")} · {contract.location?.name ?? "All locations"} · {contract.requiredGuards} guards</p></div><StatusBadge status={contract.status} /></div>)}</div> : <p className="mt-3 text-sm text-slate-500">No contracts added.</p>}</section></div>;
}

function ClientDetailFallback() { return <div className="p-6"><Skeleton className="mb-5 h-5 w-24" /><Skeleton className="h-8 w-64" /><div className="mt-6 grid gap-4 lg:grid-cols-2"><Skeleton className="h-72 rounded-xl" /><Skeleton className="h-72 rounded-xl" /></div></div>; }

export default function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<ClientDetailFallback />}><ClientDetailContent params={params} /></Suspense>;
}

function Detail({ label, value, wide }: { label: string; value: string; wide?: boolean }) { return <div className={wide ? "sm:col-span-2" : ""}><dt className="text-xs font-medium uppercase text-slate-500">{label}</dt><dd className="mt-1 break-words text-slate-900">{value}</dd></div>; }
