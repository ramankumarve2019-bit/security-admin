"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Search, Users } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PaginationControls, usePaginatedItems } from "@/components/pagination";

type Application = {
  id: string; applicationNumber: string; fullName: string; mobileNumber: string;
  email: string | null; city: string | null; state: string | null; appliedDesignation: string;
  experienceYears: string | number | null; highestQualification: string | null; status: string;
  submittedAt: string; interviews: { scheduledAt: string; mode: string; result: string }[];
};
type RecruitmentData = {
  applications: Application[]; counts: Record<string, number>;
  interviews: { id: string; scheduledAt: string; mode: string; venue: string | null; result: string; application: Pick<Application, "id" | "fullName" | "applicationNumber" | "appliedDesignation"> }[];
};
const stages = ["SUBMITTED", "UNDER_REVIEW", "DOCUMENTS_REQUIRED", "SHORTLISTED", "INTERVIEW_SCHEDULED", "APPROVED", "JOINED", "REJECTED"];
const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" });
const dateTimeFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });

export function AdminRecruitment() {
  const [data, setData] = useState<RecruitmentData | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("ALL");
  const [error, setError] = useState("");
  useEffect(() => {
    apiRequest<RecruitmentData>("applications")
      .then(setData)
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Could not load recruitment data"));
  }, []);
  const visible = useMemo(() => (data?.applications ?? []).filter((application) => {
    const term = query.trim().toLowerCase();
    return (status === "ALL" || application.status === status) && (!term || [application.fullName, application.applicationNumber, application.mobileNumber, application.email, application.appliedDesignation, application.city].some((value) => value?.toLowerCase().includes(term)));
  }), [data, query, status]);
  const total = Object.values(data?.counts ?? {}).reduce((sum, count) => sum + count, 0);
  const paginatedApplications = usePaginatedItems(visible);
  const active = stages.filter((stage) => !["REJECTED", "JOINED"].includes(stage));
  const progressMax = Math.max(1, ...active.map((stage) => data?.counts[stage] ?? 0));

  return <div className="space-y-6 p-6">
    <div><h1 className="text-2xl font-semibold text-slate-950">Recruitment</h1><p className="mt-1 text-sm text-slate-600">Applications, interviews, and recruitment progress.</p></div>
    {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
    {!data && !error && <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-500">Loading recruitment data…</div>}
    {data && <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric title="Applications" value={total} detail="All active applications" />
        <Metric title="Need review" value={(data.counts.SUBMITTED ?? 0) + (data.counts.UNDER_REVIEW ?? 0)} detail="Submitted or under review" />
        <Metric title="Interviews scheduled" value={data.counts.INTERVIEW_SCHEDULED ?? 0} detail="In the interview stage" />
        <Metric title="Joined" value={data.counts.JOINED ?? 0} detail="Converted to employees" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.85fr)]">
        <Card><CardHeader><CardTitle>Applications</CardTitle><CardDescription>{visible.length} of {total} applications</CardDescription></CardHeader><CardContent>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row"><div className="relative flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" /><Input className="pl-9" placeholder="Search name, number, phone, role…" value={query} onChange={(event) => setQuery(event.target.value)} /></div><select aria-label="Filter applications by status" className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm" value={status} onChange={(event) => setStatus(event.target.value)}><option value="ALL">All statuses</option>{stages.map((stage) => <option key={stage} value={stage}>{stage.replaceAll("_", " ")}</option>)}</select></div>
          <Table><TableHeader><TableRow><TableHead>Applicant</TableHead><TableHead>Position</TableHead><TableHead>Submitted</TableHead><TableHead>Status</TableHead></TableRow></TableHeader><TableBody>
            {paginatedApplications.items.map((application) => <TableRow key={application.id}><TableCell><Link className="font-medium text-blue-700 hover:underline" href={`/admin/recruitment/${application.id}`}>{application.fullName}</Link><div className="mt-1 text-xs text-slate-500">{application.applicationNumber} · {application.mobileNumber}</div></TableCell><TableCell>{application.appliedDesignation}<div className="mt-1 text-xs text-slate-500">{[application.city, application.state].filter(Boolean).join(", ") || "Location not provided"}</div></TableCell><TableCell className="whitespace-nowrap">{dateFormat.format(new Date(application.submittedAt))}</TableCell><TableCell><StatusBadge status={application.status} /></TableCell></TableRow>)}
            {!visible.length && <TableRow><TableCell colSpan={4} className="py-10 text-center text-slate-500">No applications match this search.</TableCell></TableRow>}
          </TableBody></Table>
          <PaginationControls page={paginatedApplications.page} pageCount={paginatedApplications.pageCount} total={paginatedApplications.total} onPageChange={paginatedApplications.setPage} />
        </CardContent></Card>
        <div className="space-y-6">
          <Card><CardHeader><CardTitle>Recruitment progress</CardTitle><CardDescription>Applications across each stage</CardDescription></CardHeader><CardContent className="space-y-4">{active.map((stage) => { const count = data.counts[stage] ?? 0; return <div key={stage}><div className="mb-1.5 flex justify-between gap-3 text-xs"><span className="text-slate-600">{stage.replaceAll("_", " ")}</span><span className="font-semibold text-slate-900">{count}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-600" style={{ width: `${count ? Math.max(4, count / progressMax * 100) : 0}%` }} /></div></div>; })}<div className="flex justify-between border-t border-slate-200 pt-3 text-xs"><span className="text-slate-500">Rejected</span><StatusBadge status="REJECTED" label={String(data.counts.REJECTED ?? 0)} /></div></CardContent></Card>
          <Card><CardHeader><CardTitle>Interviews</CardTitle><CardDescription>Recent and upcoming schedule</CardDescription></CardHeader><CardContent className="space-y-3">{data.interviews.map((interview) => <Link key={interview.id} href={`/admin/recruitment/${interview.application.id}`} className="block rounded-lg border border-slate-200 p-3 hover:border-blue-200 hover:bg-blue-50/40"><div className="flex items-start gap-3"><CalendarDays className="mt-0.5 size-4 shrink-0 text-blue-600" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-900">{interview.application.fullName}</p><p className="mt-1 text-xs text-slate-500">{dateTimeFormat.format(new Date(interview.scheduledAt))} · {interview.mode.toLowerCase()}</p><p className="mt-1 text-xs text-slate-500">{interview.application.appliedDesignation}{interview.venue ? ` · ${interview.venue}` : ""}</p></div><StatusBadge status={interview.result} /></div></Link>)}{!data.interviews.length && <div className="py-5 text-center text-sm text-slate-500"><Users className="mx-auto mb-2 size-5 text-slate-300" />No interviews scheduled.</div>}</CardContent></Card>
        </div>
      </div>
    </>}
  </div>;
}

function Metric({ title, value, detail }: { title: string; value: number; detail: string }) {
  return <Card><CardContent className="p-5"><p className="text-sm font-medium text-slate-600">{title}</p><p className="mt-2 text-3xl font-semibold text-slate-950">{value.toLocaleString()}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></CardContent></Card>;
}
