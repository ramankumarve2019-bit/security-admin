import { z } from "zod";
import { randomUUID } from "node:crypto";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { RATE_LIMITS, rateLimit } from "@/lib/api/rate-limit";

const setupStateKey = "initial-admin-bootstrap-state";
const staleClaimAfterMs = 5 * 60 * 1000;

const registrationSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128),
});

function getStateStatus(value: unknown): string | undefined {
  if (
    typeof value === "object" &&
    value !== null &&
    "status" in value &&
    typeof value.status === "string"
  ) {
    return value.status;
  }
}

async function releaseClaim(claimValue: { status: string; token: string }) {
  await prisma.appSetting.updateMany({
    where: { key: setupStateKey, value: { equals: claimValue } },
    data: { value: { status: "available" } },
  });
}

async function removePartialUser(email: string, userId?: string) {
  const user = userId
    ? await prisma.user.findUnique({ where: { id: userId }, select: { id: true } })
    : await prisma.user.findUnique({ where: { email }, select: { id: true } });

  if (user) {
    await prisma.user.delete({ where: { id: user.id } });
  }
}

export async function GET(request: Request) {
  const ip = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const limit = rateLimit(`GET:${ip}:bootstrap-admin`, RATE_LIMITS.auth);
  if (!limit.allowed) return Response.json({ error: { code: "RATE_LIMITED", message: "Too many requests. Please try again shortly." } }, { status: 429, headers: { "Cache-Control": "no-store" } });
  const [userCount, setupState] = await Promise.all([
    prisma.user.count(),
    prisma.appSetting.findUnique({ where: { key: setupStateKey } }),
  ]);
  const status = setupState ? getStateStatus(setupState.value) : undefined;
  const claimIsStale =
    status === "claimed" &&
    setupState !== null &&
    Date.now() - setupState.updatedAt.getTime() >= staleClaimAfterMs;

  return Response.json({
    available:
      userCount === 0 &&
      (status === undefined || status === "available" || claimIsStale),
  });
}

export async function POST(request: Request) {
  const ip = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const limit = rateLimit(`POST:${ip}:bootstrap-admin`, RATE_LIMITS.auth);
  if (!limit.allowed) return Response.json({ error: { code: "RATE_LIMITED", message: "Too many requests. Please try again shortly." } }, { status: 429, headers: { "Cache-Control": "no-store" } });
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 10_000) return Response.json({ error: { code: "PAYLOAD_TOO_LARGE", message: "Request body is too large" } }, { status: 413, headers: { "Cache-Control": "no-store" } });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: { code: "INVALID_JSON", message: "Request body must be valid JSON" } },
      { status: 400 },
    );
  }

  const parsed = registrationSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Enter a valid name, email, and a password of at least 8 characters",
        },
      },
      { status: 400 },
    );
  }

  const email = parsed.data.email.toLowerCase();
  const claimValue = { status: "claimed", token: randomUUID() };
  let claimAcquired = false;
  let signupAttempted = false;
  let createdUserId: string | undefined;

  try {
    await prisma.appSetting.upsert({
      where: { key: setupStateKey },
      create: { key: setupStateKey, value: { status: "available" } },
      update: {},
    });

    const currentState = await prisma.appSetting.findUniqueOrThrow({
      where: { key: setupStateKey },
    });
    const currentStatus = getStateStatus(currentState.value);

    if (currentStatus === "claimed") {
      const claimExpired =
        Date.now() - currentState.updatedAt.getTime() >= staleClaimAfterMs;
      if (!claimExpired) {
        return Response.json(
          { error: { code: "REGISTRATION_IN_PROGRESS", message: "Initial admin registration is in progress" } },
          { status: 409 },
        );
      }

      await prisma.appSetting.updateMany({
        where: { key: setupStateKey, updatedAt: currentState.updatedAt },
        data: { value: { status: "available" } },
      });
    }

    if (currentStatus === "complete") {
      return Response.json(
        { error: { code: "REGISTRATION_CLOSED", message: "Initial admin registration is closed" } },
        { status: 409 },
      );
    }

    const claimResult = await prisma.appSetting.updateMany({
      where: { key: setupStateKey, value: { equals: { status: "available" } } },
      data: { value: claimValue },
    });
    if (claimResult.count !== 1) {
      return Response.json(
        { error: { code: "REGISTRATION_IN_PROGRESS", message: "Initial admin registration is in progress" } },
        { status: 409 },
      );
    }
    claimAcquired = true;

    if (await prisma.user.count() > 0) {
      await prisma.appSetting.update({
        where: { key: setupStateKey },
        data: { value: { status: "complete" } },
      });
      claimAcquired = false;
      return Response.json(
        { error: { code: "REGISTRATION_CLOSED", message: "Initial admin registration is closed" } },
        { status: 409 },
      );
    }

    const adminRole = await prisma.role.findUnique({ where: { name: "Admin" } });
    if (!adminRole) {
      await releaseClaim(claimValue);
      claimAcquired = false;
      return Response.json(
        { error: { code: "SETUP_INCOMPLETE", message: "System roles are not initialized" } },
        { status: 503 },
      );
    }

    signupAttempted = true;
    const signUpResponse = await auth.api.signUpEmail({
      body: {
        name: parsed.data.name,
        email,
        password: parsed.data.password,
        callbackURL: "/admin",
      },
      headers: request.headers,
      asResponse: true,
    });

    const signUpResult = (await signUpResponse.clone().json().catch(() => null)) as
      | { user?: { id?: string } }
      | null;
    createdUserId = signUpResult?.user?.id;

    if (!signUpResponse.ok) {
      await removePartialUser(email, createdUserId);
      await releaseClaim(claimValue);
      return signUpResponse;
    }

    if (!createdUserId) {
      throw new Error("Better Auth sign-up response did not contain a user ID");
    }

    await prisma.userRole.create({
      data: { userId: createdUserId, roleId: adminRole.id },
    });
    const completionResult = await prisma.appSetting.updateMany({
      where: { key: setupStateKey, value: { equals: claimValue } },
      data: { value: { status: "complete" } },
    });
    if (completionResult.count !== 1) {
      throw new Error("Initial admin setup claim was lost before completion");
    }

    return signUpResponse;
  } catch (error) {
    if (signupAttempted) {
      await removePartialUser(email, createdUserId).catch((cleanupError: unknown) => {
        console.error("Failed to clean up incomplete initial admin registration", cleanupError);
      });
    }
    if (claimAcquired) {
      await releaseClaim(claimValue).catch((cleanupError: unknown) => {
        console.error("Failed to release initial admin registration claim", cleanupError);
      });
    }
    console.error("Initial admin registration failed", error);
    return Response.json(
      { error: { code: "REGISTRATION_FAILED", message: "Could not create the initial admin account" } },
      { status: 500 },
    );
  }
}
