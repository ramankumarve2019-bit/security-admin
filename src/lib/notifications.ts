import type { NotificationType, Priority, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type NotificationInput = {
  type: NotificationType;
  title: string;
  body: string;
  userId?: string | null;
  employeeId?: string | null;
  priority?: Priority;
  data?: Prisma.InputJsonValue;
  announcementId?: string | null;
};

/**
 * Creates an in-app notification row.
 * Push delivery is handled by the mobile client reading `Notification` rows,
 * so no third-party push SDK is required on the server.
 */
export async function notify(input: NotificationInput) {
  try {
    return await prisma.notification.create({
      data: {
        type: input.type,
        title: input.title,
        body: input.body,
        userId: input.userId ?? null,
        employeeId: input.employeeId ?? null,
        priority: input.priority ?? "NORMAL",
        data: input.data ?? undefined,
        announcementId: input.announcementId ?? null,
      },
    });
  } catch (error) {
    console.error("Failed to create notification", error);
    return null;
  }
}

/** Notifies every admin user that holds one of the given roles. */
export async function notifyRoles(
  roleNames: string[],
  input: Omit<NotificationInput, "userId" | "employeeId">,
) {
  const users = await prisma.user.findMany({
    where: {
      status: "ACTIVE",
      userRoles: { some: { role: { name: { in: roleNames }, status: "ACTIVE" } } },
    },
    select: { id: true },
  });

  await Promise.all(
    users.map((user) => notify({ ...input, userId: user.id })),
  );
  return users.length;
}

/** Notifies the supervisors responsible for a location. */
export async function notifyLocationTeam(
  locationId: string,
  input: Omit<NotificationInput, "userId" | "employeeId">,
) {
  const assignments = await prisma.assignment.findMany({
    where: { locationId, status: "ACTIVE" },
    select: { employeeId: true, supervisorId: true },
  });

  const employeeIds = new Set<string>();
  for (const assignment of assignments) {
    employeeIds.add(assignment.employeeId);
    if (assignment.supervisorId) employeeIds.add(assignment.supervisorId);
  }

  await Promise.all(
    [...employeeIds].map((employeeId) => notify({ ...input, employeeId })),
  );
  return employeeIds.size;
}
