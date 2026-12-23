import { Suspense } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { formatDate } from "@/lib/dates";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getUserPermissionSet, hasPermission } from "@/lib/rbac";
import { Skeleton } from "@/components/ui/skeleton";

async function EmployeesPageContent({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string; page?: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");
  if (!hasPermission(await getUserPermissionSet(session.user.id), "employees.read")) notFound();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const pageSize = 20;
  const search = params.search?.trim();
  const status = ["ACTIVE", "INACTIVE", "SUSPENDED", "RESIGNED", "TERMINATED", "RETIRED"].includes(params.status ?? "")
    ? (params.status as "ACTIVE" | "INACTIVE" | "SUSPENDED" | "RESIGNED" | "TERMINATED" | "RETIRED")
    : undefined;

  const where = {
    deletedAt: null,
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            { employeeCode: { contains: search, mode: "insensitive" as const } },
            { fullName: { contains: search, mode: "insensitive" as const } },
            { mobileNumber: { contains: search, mode: "insensitive" as const } },
            { email: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [total, employees] = await Promise.all([
    prisma.employee.count({ where }),
    prisma.employee.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <PageHeader
        title="Security personnel"
        description={`${total} employee${total === 1 ? "" : "s"} in the workforce`}
        actions={
          <Button asChild size="sm">
            <Link href="/admin/employees/new">
              <Plus className="size-4" />
              Add personnel
            </Link>
          </Button>
        }
      />

      <form className="mb-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row">
        <label className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            name="search"
            defaultValue={search}
            placeholder="Search name, employee ID or mobile"
            className="h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
          />
        </label>
        <select name="status" defaultValue={status ?? ""} className="h-10 rounded-lg border border-slate-300 px-3 text-sm">
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="RESIGNED">Resigned</option>
          <option value="TERMINATED">Terminated</option>
          <option value="RETIRED">Retired</option>
        </select>
        <Button type="submit" variant="outline" size="sm">Apply</Button>
      </form>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Employee</th>
                <th className="px-4 py-3 font-semibold">Designation</th>
                <th className="px-4 py-3 font-semibold">Mobile</th>
                <th className="px-4 py-3 font-semibold">Joining date</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employees.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">No personnel found.</td>
                </tr>
              ) : (
                employees.map((employee) => (
                  <tr key={employee.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link href={`/admin/employees/${employee.id}`} className="font-medium text-slate-900 hover:text-blue-700">
                        {employee.fullName}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-500">{employee.employeeCode}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{employee.designation}</td>
                    <td className="px-4 py-3 text-slate-700">{employee.mobileNumber}</td>
                    <td className="px-4 py-3 text-slate-700">{employee.joiningDate ? formatDate(employee.joiningDate) : "-"}</td>
                    <td className="px-4 py-3"><StatusBadge status={employee.status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm">
            <span className="text-slate-500">Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              {page > 1 && <Button asChild variant="outline" size="sm"><Link href={`/admin/employees?page=${page - 1}${search ? `&search=${encodeURIComponent(search)}` : ""}`}>Previous</Link></Button>}
              {page < totalPages && <Button asChild variant="outline" size="sm"><Link href={`/admin/employees?page=${page + 1}${search ? `&search=${encodeURIComponent(search)}` : ""}`}>Next</Link></Button>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function EmployeesPageFallback() {
  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div><Skeleton className="h-8 w-52" /><Skeleton className="mt-2 h-4 w-40" /></div>
        <Skeleton className="h-9 w-36" />
      </div>
      <Skeleton className="mb-4 h-16 w-full rounded-xl" />
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <Skeleton className="h-11 w-full rounded-none" />
        {Array.from({ length: 8 }).map((_, index) => <Skeleton key={index} className="m-3 h-12" />)}
      </div>
    </div>
  );
}

export default function EmployeesPage(props: {
  searchParams: Promise<{ search?: string; status?: string; page?: string }>;
}) {
  return <Suspense fallback={<EmployeesPageFallback />}><EmployeesPageContent searchParams={props.searchParams} /></Suspense>;
}
