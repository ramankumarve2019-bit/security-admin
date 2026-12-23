import { notFound } from "next/navigation";
import { ArrowLeft, Construction } from "lucide-react";
import Link from "next/link";

const sections: Record<string, { title: string; description: string }> = {
  employees: {
    title: "Employees",
    description: "Employee records, documents, and workforce status.",
  },
  recruitment: {
    title: "Recruitment",
    description: "Applications, interviews, and recruitment progress.",
  },
  clients: {
    title: "Clients",
    description: "Client profiles, locations, and service contracts.",
  },
  assignments: {
    title: "Assignments",
    description: "Security personnel deployment and assignment history.",
  },
  attendance: {
    title: "Attendance",
    description: "Daily attendance and correction requests.",
  },
  rosters: {
    title: "Duty Roster",
    description: "Shift coverage and guard duty schedules.",
  },
  payroll: {
    title: "Payroll",
    description: "Salary structures and monthly payroll processing.",
  },
  reports: {
    title: "Reports",
    description: "Workforce, attendance, and operational reports.",
  },
  documents: {
    title: "Documents",
    description: "Workforce and company document records.",
  },
  settings: {
    title: "Settings",
    description: "Company profile and application configuration.",
  },
};

export default async function AdminSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const page = sections[section];
  if (!page) notFound();

  return (
    <div className="p-6">
      <Link href="/admin" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900">
        <ArrowLeft className="size-4" />
        Dashboard
      </Link>
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex size-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <Construction className="size-5" />
        </div>
        <h1 className="mt-4 text-2xl font-semibold text-slate-950">{page.title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">{page.description}</p>
        <div className="mt-6 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
          <p className="text-sm font-medium text-slate-800">This section is not implemented yet.</p>
          <p className="mt-1 text-sm text-slate-500">
            It will appear here when its database-backed workflow is added.
          </p>
        </div>
      </section>
    </div>
  );
}
