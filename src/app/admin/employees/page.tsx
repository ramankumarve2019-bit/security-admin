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
import { getEmployeeClientNames } from "@/lib/employee-client-link";

async function EmployeesPageContent({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string; page?: string; pageSize?: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");
  if (!hasPermission(await getUserPermissionSet(session.user.id), "employees.read")) notFound();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const requestedPageSize = Number(params.pageSize ?? 10);
  const pageSize = [10, 20, 50].includes(requestedPageSize) ? requestedPageSize : 10;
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

  const total = await prisma.employee.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);
  const employees = await prisma.employee.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (currentPage - 1) * pageSize,
    take: pageSize,
  });
  const clientNames = await getEmployeeClientNames(employees.map(employee => employee.id));
  const firstRecord = total === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const lastRecord = Math.min(currentPage * pageSize, total);
  const pageHref = (nextPage: number) => {
    const query = new URLSearchParams();
    query.set("page", String(nextPage));
    query.set("pageSize", String(pageSize));
    if (search) query.set("search", search);
    if (status) query.set("status", status);
    return `/admin/employees?${query.toString()}`;
  };
  const visiblePages = Array.from(
    { length: Math.min(5, totalPages) },
    (_, index) => Math.max(1, Math.min(currentPage - 2, totalPages - 4)) + index,
  );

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
        <label className="flex items-center gap-2 text-sm text-slate-600">
          Rows
          <select name="pageSize" defaultValue={String(pageSize)} className="h-10 rounded-lg border border-slate-300 px-3 text-sm" aria-label="Rows per page">
            <option value="10">10</option>
            <option value="20">20</option>
            <option value="50">50</option>
          </select>
          per page
        </label>
        <Button type="submit" variant="outline" size="sm">Apply</Button>
      </form>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Employee</th>
                <th className="px-4 py-3 font-semibold">Designation</th>
                <th className="px-4 py-3 font-semibold">Client</th>
                <th className="px-4 py-3 font-semibold">Mobile</th>
                <th className="px-4 py-3 font-semibold">Joining date</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {employees.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">No personnel found.</td>
                </tr>
              ) : (
                employees.map((employee) => (
                  <tr key={employee.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link href={`/admin/employees/${employee.id}`} className="font-medium text-blue-400 hover:text-blue-700">
                        {employee.fullName}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-500">{employee.employeeCode}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{employee.designation}</td>
                    <td className="px-4 py-3 text-slate-700">{clientNames.get(employee.id) ?? "—"}</td>
                    <td className="px-4 py-3 text-slate-700">{employee.mobileNumber}</td>
                    <td className="px-4 py-3 text-slate-700">{employee.joiningDate ? formatDate(employee.joiningDate) : "-"}</td>
                    <td className="px-4 py-3"><StatusBadge status={employee.status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <nav aria-label="Employee list pages" className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row">
          <span className="text-xs text-slate-500">Showing {firstRecord}–{lastRecord} of {total} employees · Page {currentPage} of {totalPages}</span>
          <div className="flex items-center gap-1">
            {currentPage > 1 ? <Button asChild variant="outline" size="sm"><Link href={pageHref(currentPage - 1)}>Previous</Link></Button> : <Button variant="outline" size="sm" disabled>Previous</Button>}
            {visiblePages.map((number) => number === currentPage
              ? <Button key={number} size="sm" aria-current="page">{number}</Button>
              : <Button key={number} asChild variant="outline" size="sm"><Link href={pageHref(number)}>{number}</Link></Button>)}
            {currentPage < totalPages ? <Button asChild variant="outline" size="sm"><Link href={pageHref(currentPage + 1)}>Next</Link></Button> : <Button variant="outline" size="sm" disabled>Next</Button>}
          </div>
        </nav>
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
  searchParams: Promise<{ search?: string; status?: string; page?: string; pageSize?: string }>;
}) {
  return <Suspense fallback={<EmployeesPageFallback />}><EmployeesPageContent searchParams={props.searchParams} /></Suspense>;
}
