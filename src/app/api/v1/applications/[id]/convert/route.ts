import { randomUUID } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";
import { ApiError } from "@/lib/api/response";
import { parseDate } from "@/lib/validators";

const schema = z.object({
  joiningDate: z.string().date(),
  employmentType: z.enum(["FULL_TIME", "PART_TIME", "CONTRACT", "TEMPORARY", "INTERN"]).default("FULL_TIME"),
  designation: z.string().trim().min(2).max(100).optional(),
});

export const POST = apiRoute({ permission: "applications.approve", body: schema, audit: { action: "APPLICATION_CONVERTED", entityType: "Application", summary: "Converted an approved applicant into an employee" } }, async ({ params, body }) => {
  const { id } = params as { id: string };
  const input = body as z.infer<typeof schema>;
  return prisma.$transaction(async (tx) => {
    const application = await tx.application.findFirst({ where: { id, deletedAt: null } });
    if (!application) throw ApiError.notFound("Application not found");
    if (await tx.employee.findUnique({ where: { applicationId: application.id }, select: { id: true } })) {
      throw ApiError.conflict("This application has already been converted");
    }
    if (application.status !== "APPROVED") throw ApiError.conflict("Only approved applications can be converted");

    const employee = await tx.employee.create({ data: {
      employeeCode: `SEC-${randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase()}`,
      fullName: application.fullName, fatherName: application.fatherName,
      dateOfBirth: application.dateOfBirth, gender: application.gender,
      mobileNumber: application.mobileNumber, email: application.email,
      address: application.address, city: application.city, state: application.state,
      pinCode: application.pinCode, joiningDate: parseDate(input.joiningDate),
      employmentType: input.employmentType, experienceYears: application.experienceYears,
      designation: input.designation ?? application.appliedDesignation,
      status: "ACTIVE", applicationId: application.id,
    } });
    await tx.application.update({ where: { id: application.id }, data: { status: "JOINED", joinedDate: employee.joiningDate } });
    return employee;
  });
});
