import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";
import { idParamSchema, dateStringSchema, emailSchema, pinCodeSchema, decimalSchema, parseDate } from "@/lib/validators";
import { hasPermission } from "@/lib/rbac";
import { ApiError } from "@/lib/api/response";

const updateSchema = z.object({
  fullName: z.string().trim().min(2).max(150).optional(),
  fatherName: z.string().trim().max(150).optional().or(z.literal("")),
  dateOfBirth: dateStringSchema.optional().or(z.literal("")),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  mobileNumber: z.string().trim().min(7).max(20).optional(),
  alternateNumber: z.string().trim().max(20).optional().or(z.literal("")),
  email: emailSchema,
  address: z.string().trim().max(500).optional().or(z.literal("")),
  city: z.string().trim().max(100).optional().or(z.literal("")),
  state: z.string().trim().max(100).optional().or(z.literal("")),
  pinCode: pinCodeSchema,
  joiningDate: dateStringSchema.optional().or(z.literal("")),
  employmentType: z.enum(["FULL_TIME", "PART_TIME", "CONTRACT", "TEMPORARY", "INTERN"]).optional(),
  experienceYears: decimalSchema.optional(),
  designation: z.string().trim().min(2).max(100).optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED", "RESIGNED", "TERMINATED", "RETIRED"]).optional(),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const GET = apiRoute(
  { permission: "employees.read", params: idParamSchema },
  async (ctx) => {
    const { id } = ctx.params as { id: string };
    const employee = await prisma.employee.findFirst({
      where: { id, deletedAt: null },
      include: {
        emergencyContacts: true,
        // Keep private storage keys out of JSON responses. Files are streamed
        // through the permission checked employee document endpoint.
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
    if (!employee) return null;
    if (!hasPermission(ctx.permissions, "payroll.read")) return employee;
    const [salaryStructures, payrolls] = await Promise.all([
      prisma.salaryStructure.findMany({ where: { employeeId: id, status: "ACTIVE" }, orderBy: { effectiveFrom: "desc" }, take: 10 }),
      prisma.payroll.findMany({ where: { employeeId: id }, orderBy: { periodStart: "desc" }, take: 12 }),
    ]);
    return { ...employee, salaryStructures, payrolls };
  },
);

export const PATCH = apiRoute(
  {
    permission: "employees.update",
    params: idParamSchema,
    body: updateSchema,
    audit: { action: "EMPLOYEE_UPDATED", entityType: "Employee", summary: "Updated a security personnel record" },
  },
  async (ctx) => {
    const { id } = ctx.params as { id: string };
    const input = ctx.body as z.infer<typeof updateSchema>;
    const existing = await prisma.employee.findFirst({ where: { id, deletedAt: null }, select: { id: true } });
    if (!existing) throw ApiError.notFound("Employee not found");
    const data: Record<string, unknown> = { ...input };
    if ("dateOfBirth" in input) data.dateOfBirth = input.dateOfBirth ? parseDate(input.dateOfBirth) : null;
    if ("joiningDate" in input) data.joiningDate = input.joiningDate ? parseDate(input.joiningDate) : null;
    if ("fatherName" in input) data.fatherName = input.fatherName || null;
    if ("alternateNumber" in input) data.alternateNumber = input.alternateNumber || null;
    if ("email" in input) data.email = input.email || null;
    if ("address" in input) data.address = input.address || null;
    if ("city" in input) data.city = input.city || null;
    if ("state" in input) data.state = input.state || null;
    if ("pinCode" in input) data.pinCode = input.pinCode || null;
    if ("notes" in input) data.notes = input.notes || null;

    return prisma.$transaction(async (tx) => {
      const result = await tx.employee.updateMany({ where: { id, deletedAt: null }, data });
      if (!result.count) throw ApiError.notFound("Employee not found");
      return tx.employee.findUnique({ where: { id } });
    });
  },
);

export const DELETE = apiRoute(
  {
    permission: "employees.delete",
    params: idParamSchema,
    audit: { action: "EMPLOYEE_DELETED", entityType: "Employee", summary: "Soft-deleted a security personnel record" },
  },
  async (ctx) => {
    const { id } = ctx.params as { id: string };
    const result = await prisma.employee.updateMany({
      where: { id, deletedAt: null },
      data: { deletedAt: new Date(), status: "INACTIVE" },
    });
    if (!result.count) throw ApiError.notFound("Employee not found");
    return { id, deletedAt: new Date(), status: "INACTIVE" };
  },
);
