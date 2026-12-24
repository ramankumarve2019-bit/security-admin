import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { formatDate } from "@/lib/dates";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getUserPermissionSet, hasPermission } from "@/lib/rbac";
import { Skeleton } from "@/components/ui/skeleton";
import { getEmployeeClientNames } from "@/lib/employee-client-link";

async function EmployeeDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");
  if (!hasPermission(await getUserPermissionSet(session.user.id), "employees.read")) notFound();
  const { id } = await params;
  const employee = await prisma.employee.findFirst({
    where: { id, deletedAt: null },
    include: {
      emergencyContacts: true,
      documents: {
        where: { deletedAt: null },
        include: { file: { select: { id: true, originalName: true, mimeType: true, sizeBytes: true } } },
        orderBy: { createdAt: "desc" },
      },
      assignments: { include: { client: true, location: true, shift: true }, orderBy: { createdAt: "desc" } },
      attendance: { orderBy: { date: "desc" }, take: 30 },
      leaveRequests: { orderBy: { createdAt: "desc" }, take: 20 },
    },
  });
  if (!employee) notFound();
  const clientName = (await getEmployeeClientNames([employee.id])).get(employee.id);

  return (
    <div>
      <Link href="/admin/employees" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900">
        <ArrowLeft className="size-4" /> Personnel
      </Link>
      <PageHeader
        title={employee.fullName}
        description={`${employee.employeeCode} · ${employee.designation}`}
        actions={<StatusBadge status={employee.status} />}
      />

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-900">Personal and employment details</h2>
          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
            <Detail label="Mobile" value={employee.mobileNumber} />
            <Detail label="Email" value={employee.email ?? "-"} />
            <Detail label="Date of birth" value={employee.dateOfBirth ? formatDate(employee.dateOfBirth) : "-"} />
            <Detail label="Gender" value={employee.gender ?? "-"} />
            <Detail label="Joining date" value={employee.joiningDate ? formatDate(employee.joiningDate) : "-"} />
            <Detail label="Employment type" value={employee.employmentType.replaceAll("_", " ")} />
            <Detail label="Client company" value={clientName ?? "Not linked"} />
            <Detail label="Experience" value={`${employee.experienceYears ?? 0} years`} />
            <Detail label="Location" value={[employee.city, employee.state, employee.pinCode].filter(Boolean).join(", ") || "-"} />
            <Detail label="Address" value={employee.address ?? "-"} wide />
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">Emergency contact</h2>
          {employee.emergencyContacts.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No emergency contact recorded.</p>
          ) : (
            employee.emergencyContacts.map((contact) => (
              <div key={contact.id} className="mt-4 text-sm">
                <p className="font-medium text-slate-900">{contact.name}</p>
                <p className="mt-1 text-slate-500">{contact.relation} · {contact.phoneNumber}</p>
              </div>
            ))
          )}
        </section>
      </div>

      <section className="mt-4 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-900">Assignments</h2>
        {employee.assignments.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No assignment history.</p>
        ) : (
          <div className="mt-4 divide-y divide-slate-200">
            {employee.assignments.map((assignment) => (
              <div key={assignment.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-900">{assignment.client.companyName} · {assignment.location.name}</p>
                  <p className="text-xs text-slate-500">{assignment.shift?.name ?? "No shift"} · {assignment.designation}</p>
                </div>
                <StatusBadge status={assignment.status} />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-4 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-900">Personnel documents</h2>
        {employee.documents.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No documents uploaded.</p>
        ) : (
          <div className="mt-3 divide-y divide-slate-200">
            {employee.documents.map((document) => (
              <div key={document.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">{document.file.originalName}</p>
                  <p className="text-xs text-slate-500">{document.documentType.replaceAll("_", " ")} · {document.status.replaceAll("_", " ")}</p>
                </div>
                <a className="shrink-0 font-medium text-blue-700 hover:underline" href={`/api/v1/employees/${employee.id}/documents/${document.id}`}>Download</a>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">Recent attendance</h2>
          {employee.attendance.length ? employee.attendance.slice(0, 10).map((row) => (
            <div key={row.id} className="flex justify-between border-b border-slate-100 py-2 text-sm"><span>{formatDate(row.date)}</span><span>{row.status.replaceAll("_", " ")}</span></div>
          )) : <p className="mt-3 text-sm text-slate-500">No attendance history.</p>}
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">Leave history</h2>
          {employee.leaveRequests.length ? employee.leaveRequests.map((leave) => (
            <div key={leave.id} className="flex justify-between border-b border-slate-100 py-2 text-sm"><span>{formatDate(leave.fromDate)} – {formatDate(leave.toDate)}</span><span>{leave.status}</span></div>
          )) : <p className="mt-3 text-sm text-slate-500">No leave history.</p>}
        </section>
      </div>
    </div>
  );
}

function EmployeeDetailFallback() {
  return (
    <div>
      <Skeleton className="mb-5 h-5 w-24" />
      <Skeleton className="h-8 w-64" />
      <Skeleton className="mt-2 h-4 w-44" />
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-64 rounded-xl lg:col-span-2" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
      <Skeleton className="mt-4 h-52 rounded-xl" />
    </div>
  );
}

export default function EmployeeDetailPage(props: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<EmployeeDetailFallback />}><EmployeeDetailContent params={props.params} /></Suspense>;
}

function Detail({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <dt className="text-xs font-medium uppercase text-slate-500">{label}</dt>
      <dd className="mt-1 text-slate-900">{value}</dd>
    </div>
  );
}
