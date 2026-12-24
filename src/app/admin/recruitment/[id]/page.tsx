import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { getUserPermissionSet, hasPermission } from "@/lib/rbac";
import { StatusBadge } from "@/components/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/dates";

async function ApplicationDetail({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");
  if (!hasPermission(await getUserPermissionSet(session.user.id), "applications.read")) notFound();
  const { id } = await params;
  const application = await prisma.application.findFirst({
    where: { id, deletedAt: null },
    include: {
      preferredShift: { select: { name: true } },
      interviews: { orderBy: { scheduledAt: "desc" }, include: { interviewer: { select: { name: true, email: true } } } },
      documents: { include: { file: { select: { id: true, originalName: true } } }, orderBy: { createdAt: "desc" } },
      convertedTo: { select: { id: true, employeeCode: true, fullName: true, designation: true, status: true, joiningDate: true, employmentType: true } },
    },
  });
  if (!application) notFound();

  return <div className="p-6">
    <Link href="/admin/recruitment" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"><ArrowLeft className="size-4" />Recruitment</Link>
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><p className="text-xs font-medium uppercase tracking-wide text-slate-500">{application.applicationNumber}</p><h1 className="mt-1 text-2xl font-semibold text-slate-950">{application.fullName}</h1><p className="mt-1 text-sm text-slate-600">Applied for {application.appliedDesignation}</p></div><StatusBadge status={application.status} /></div>
    <div className="mt-6 grid gap-4 lg:grid-cols-2">
      <section className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="text-sm font-semibold text-slate-900">Application details</h2><dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
        <Detail label="Application number" value={application.applicationNumber} /><Detail label="Application status" value={application.status.replaceAll("_", " ")} />
        <Detail label="Position applied for" value={application.appliedDesignation} /><Detail label="Application source" value={application.source} />
        <Detail label="Submitted" value={formatDate(application.submittedAt)} /><Detail label="Preferred shift" value={application.preferredShift?.name ?? "Not specified"} />
        <Detail label="Notes" value={application.notes ?? "None"} wide />{application.rejectionReason && <Detail label="Rejection reason" value={application.rejectionReason} wide />}
      </dl></section>
      <section className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="text-sm font-semibold text-slate-900">Applicant and security personnel details</h2><dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
        <Detail label="Full name" value={application.fullName} /><Detail label="Father’s name" value={application.fatherName ?? "Not provided"} />
        <Detail label="Mobile" value={application.mobileNumber} /><Detail label="Email" value={application.email ?? "Not provided"} />
        <Detail label="Date of birth" value={application.dateOfBirth ? formatDate(application.dateOfBirth) : "Not provided"} /><Detail label="Gender" value={application.gender?.replaceAll("_", " ") ?? "Not provided"} />
        <Detail label="Qualification" value={application.highestQualification ?? "Not provided"} /><Detail label="Experience" value={application.experienceYears ? `${application.experienceYears} years` : "Not provided"} />
        <Detail label="Location" value={[application.city, application.state, application.pinCode].filter(Boolean).join(", ") || "Not provided"} /><Detail label="Address" value={application.address ?? "Not provided"} wide />
      </dl></section>
    </div>
    {application.convertedTo && <section className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-sm font-semibold text-emerald-950">Security personnel record</h2><p className="mt-1 text-sm text-emerald-800">{application.convertedTo.employeeCode} · {application.convertedTo.designation} · {application.convertedTo.employmentType.replaceAll("_", " ")}</p><p className="mt-1 text-xs text-emerald-800">Joining date: {formatDate(application.convertedTo.joiningDate)}</p></div><Link className="text-sm font-semibold text-emerald-800 underline" href={`/admin/employees/${application.convertedTo.id}`}>View personnel profile</Link></div></section>}
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <section className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="text-sm font-semibold text-slate-900">Interview history</h2>{application.interviews.length ? <div className="mt-3 divide-y divide-slate-200">{application.interviews.map((interview) => <div key={interview.id} className="py-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-medium text-slate-900">{formatDate(interview.scheduledAt)} · {interview.mode.toLowerCase()}</p><StatusBadge status={interview.result} /></div><p className="mt-1 text-xs text-slate-500">{interview.venue ?? "No venue provided"}{interview.interviewer ? ` · Interviewer: ${interview.interviewer.name}` : ""}</p>{interview.score !== null && <p className="mt-1 text-xs text-slate-600">Score: {String(interview.score)}</p>}{interview.remarks && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{interview.remarks}</p>}</div>)}</div> : <p className="mt-3 text-sm text-slate-500">No interviews recorded.</p>}</section>
      <section className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="text-sm font-semibold text-slate-900">Application documents</h2>{application.documents.length ? <div className="mt-3 divide-y divide-slate-200">{application.documents.map((document) => <div key={document.id} className="flex justify-between gap-3 py-3 text-sm"><span className="font-medium text-slate-800">{document.documentType.replaceAll("_", " ")}</span><span className="text-slate-600">{document.file.originalName}</span></div>)}</div> : <p className="mt-3 text-sm text-slate-500">No documents uploaded.</p>}</section>
    </div>
  </div>;
}

function Detail({ label, value, wide }: { label: string; value: string; wide?: boolean }) { return <div className={wide ? "sm:col-span-2" : ""}><dt className="text-xs font-medium uppercase text-slate-500">{label}</dt><dd className="mt-1 break-words text-slate-900">{value}</dd></div>; }
function Fallback() { return <div className="p-6"><Skeleton className="mb-5 h-5 w-24" /><Skeleton className="h-8 w-64" /><div className="mt-6 grid gap-4 lg:grid-cols-2"><Skeleton className="h-72 rounded-xl" /><Skeleton className="h-72 rounded-xl" /></div></div>; }
export default function RecruitmentApplicationPage({ params }: { params: Promise<{ id: string }> }) { return <Suspense fallback={<Fallback />}><ApplicationDetail params={params} /></Suspense>; }
