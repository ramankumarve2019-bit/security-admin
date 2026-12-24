import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";
import { ApiError } from "@/lib/api/response";
import { listQuerySchema, dateStringSchema, optionalPhoneSchema, emailSchema, pinCodeSchema, decimalSchema, parseDate } from "@/lib/validators";
import { paginationMeta } from "@/lib/api/pagination";
import { getEmployeeClientNames } from "@/lib/employee-client-link";

const employeeBodySchema = z.object({
  employeeCode: z.string().trim().min(3).max(30).optional(),
  fullName: z.string().trim().min(2).max(150),
  fatherName: z.string().trim().min(1).max(150).optional().or(z.literal("")),
  dateOfBirth: dateStringSchema.optional().or(z.literal("")),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  mobileNumber: z.string().trim().min(7).max(20),
  alternateNumber: z.string().trim().min(7).max(20).optional().or(z.literal("")),
  email: emailSchema,
  address: z.string().trim().min(1).max(500).optional().or(z.literal("")),
  city: z.string().trim().min(1).max(100).optional().or(z.literal("")),
  state: z.string().trim().min(1).max(100).optional().or(z.literal("")),
  pinCode: pinCodeSchema,
  joiningDate: dateStringSchema.optional().or(z.literal("")),
  employmentType: z.enum(["FULL_TIME", "PART_TIME", "CONTRACT", "TEMPORARY", "INTERN"]),
  experienceYears: decimalSchema.optional(),
  designation: z.string().trim().min(2).max(100),
  clientId: z.string().uuid().optional().or(z.literal("")),
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED", "RESIGNED", "TERMINATED", "RETIRED"]).optional(),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

const listSchema = listQuerySchema.extend({
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED", "RESIGNED", "TERMINATED", "RETIRED"]).optional(),
  designation: z.string().trim().max(100).optional(),
  sort: z.enum(["createdAt", "updatedAt", "employeeCode", "fullName", "designation", "joiningDate"]).optional(),
});

export const GET = apiRoute(
  { permission: "employees.read", query: listSchema },
  async (ctx) => {
    const query = ctx.queryParams as z.infer<typeof listSchema>;
    const where = {
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(query.designation ? { designation: { equals: query.designation, mode: "insensitive" as const } } : {}),
      ...(query.search
        ? {
            OR: [
              { employeeCode: { contains: query.search, mode: "insensitive" as const } },
              { fullName: { contains: query.search, mode: "insensitive" as const } },
              { mobileNumber: { contains: query.search, mode: "insensitive" as const } },
              { email: { contains: query.search, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [total, employees] = await prisma.$transaction([
      prisma.employee.count({ where }),
      prisma.employee.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { [query.sort || "createdAt"]: query.order },
        include: {
          emergencyContacts: { where: { isPrimary: true }, take: 1 },
          _count: { select: { documents: true, assignments: true } },
        },
      }),
    ]);
    const clientNames = await getEmployeeClientNames(employees.map(employee => employee.id));

    return {
      items: employees.map(employee => ({ ...employee, client: clientNames.has(employee.id) ? { companyName: clientNames.get(employee.id) } : null })),
      pagination: paginationMeta(total, query.page, query.pageSize),
    };
  },
);

export const POST = apiRoute(
  {
    permission: "employees.create",
    body: employeeBodySchema,
    audit: {
      action: "EMPLOYEE_CREATED",
      entityType: "Employee",
      summary: "Created a security personnel record",
      entityId: ({ body }) => (body as { id?: string }).id,
    },
  },
  async (ctx) => {
    const input = ctx.body as z.infer<typeof employeeBodySchema>;
    if (input.clientId && !await prisma.client.findFirst({ where: { id: input.clientId, deletedAt: null, status: "ACTIVE" }, select: { id: true } })) {
      throw ApiError.badRequest("Selected client does not exist or is inactive");
    }
    return prisma.$transaction(async (tx) => {
      let employeeCode = input.employeeCode?.toUpperCase();
      if (!employeeCode) {
        const latest = await tx.employee.findFirst({
          where: { employeeCode: { startsWith: "SEC-" } },
          orderBy: { employeeCode: "desc" },
          select: { employeeCode: true },
        });
        const latestNumber = Number(latest?.employeeCode.replace(/\D/g, "") ?? 0);
        employeeCode = `SEC-${String(latestNumber + 1).padStart(4, "0")}`;
      }

      const employee = await tx.employee.create({
        data: {
          employeeCode,
          fullName: input.fullName,
          fatherName: input.fatherName || null,
          dateOfBirth: input.dateOfBirth ? parseDate(input.dateOfBirth) : null,
          gender: input.gender,
          mobileNumber: input.mobileNumber,
          alternateNumber: input.alternateNumber || null,
          email: input.email || null,
          address: input.address || null,
          city: input.city || null,
          state: input.state || null,
          pinCode: input.pinCode || null,
          joiningDate: input.joiningDate ? parseDate(input.joiningDate) : null,
          employmentType: input.employmentType,
          experienceYears: input.experienceYears,
          designation: input.designation,
          status: input.status ?? "ACTIVE",
          notes: input.notes || null,
        },
        include: { emergencyContacts: true, documents: true },
      });
      if (input.clientId) {
        await tx.$executeRaw`UPDATE "Employee" SET "clientId" = ${input.clientId} WHERE "id" = ${employee.id}`;
      }
      return employee;
    });
  },
);
