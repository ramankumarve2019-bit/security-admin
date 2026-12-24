import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getUserPermissionSet, hasPermission } from "@/lib/rbac";
import { NewEmployeeForm } from "@/components/new-employee-form";

export default async function NewEmployeePage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");
  if (!hasPermission(await getUserPermissionSet(session.user.id), "employees.create")) notFound();
  const clients = await prisma.client.findMany({
    where: { deletedAt: null, status: "ACTIVE" },
    orderBy: { companyName: "asc" },
    select: { id: true, companyName: true },
  });
  return <NewEmployeeForm clients={clients} />;
}
