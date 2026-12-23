import type { ZodTypeAny } from "zod";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { getUserPermissionSet, hasPermission, type SessionUser } from "@/lib/rbac";
import { writeAuditLog } from "@/lib/audit";
import { ApiError, fail, ok, zodErrorDetails } from "@/lib/api/response";
import { RATE_LIMITS, rateLimit } from "@/lib/api/rate-limit";

export type HandlerContext<P> = {
  request: Request;
  params: P;
  user: SessionUser;
  permissions: Set<string>;
  body: unknown;
  query: URLSearchParams;
  /** Validated query parameters when a `query` schema was supplied. */
  queryParams: unknown;
  ip: string;
};

export type ApiRouteOptions = {
  /** Permission key(s) required to call the route. */
  permission?: string | string[];
  /** Zod schema for the JSON request body. */
  body?: ZodTypeAny;
  /** Zod schema for the query string. */
  query?: ZodTypeAny;
  /** Zod schema for dynamic route parameters. */
  params?: ZodTypeAny;
  /** Rate limit configuration; defaults to a write/read budget. */
  rateLimit?: { limit: number; windowMs: number };
  /** Audit trail entry written after a successful call. */
  audit?: {
    action: string;
    entityType: string;
    summary?: string;
    entityId?: (ctx: {
      user: SessionUser;
      body: unknown;
      params: unknown;
      query: URLSearchParams;
    }) => string | undefined;
  };};

function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return (
    request.headers.get("x-real-ip") ??
    request.headers.get("cf-connecting-ip") ??
    "unknown"
  );
}

async function readBody(request: Request): Promise<unknown> {
  if (request.method === "GET" || request.method === "HEAD") return undefined;
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return undefined;
  }
  try {
    const text = await request.text();
    if (!text.trim()) return undefined;
    return JSON.parse(text);
  } catch {
    throw new ApiError(400, "INVALID_JSON", "Request body must be valid JSON");
  }
}

/**
 * Wraps a route handler with authentication, RBAC, validation, rate limiting,
 * audit logging and consistent error responses.
 */
export function apiRoute<P = Record<string, string>>(
  options: ApiRouteOptions,
  handler: (ctx: HandlerContext<P>) => Promise<unknown> | unknown,
) {
  return async (
    request: Request,
    context: { params: Promise<P> },
  ): Promise<Response> => {
    const ip = clientIp(request);
    const method = request.method.toUpperCase();

    try {
      const budget =
        options.rateLimit ??
        (method === "GET" || method === "HEAD"
          ? RATE_LIMITS.read
          : RATE_LIMITS.write);

      const limitResult = rateLimit(`${method}:${ip}:${new URL(request.url).pathname}`, budget);
      if (!limitResult.allowed) {
        return fail(
          429,
          "RATE_LIMITED",
          "Too many requests. Please try again in a moment.",
        );
      }

      const session = await auth.api.getSession({ headers: request.headers });
      if (!session?.user) {
        return fail(401, "UNAUTHENTICATED", "Authentication required");
      }

      const user: SessionUser = {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        image: session.user.image ?? null,
      };

      const permissions = await getUserPermissionSet(user.id);
      if (!hasPermission(permissions, options.permission)) {
        return fail(
          403,
          "FORBIDDEN",
          "You do not have permission to perform this action",
        );
      }

      const rawBody = await readBody(request);
      let body: unknown = rawBody;
      if (options.body) {
        const parsed = options.body.safeParse(rawBody);
        if (!parsed.success) {
          return fail(
            400,
            "VALIDATION_ERROR",
            "The submitted data is invalid",
            zodErrorDetails(parsed.error),
          );
        }
        body = parsed.data;
      }

      const query: URLSearchParams = new URL(request.url).searchParams;
      let parsedQuery: unknown = undefined;
      if (options.query) {
        const parsed = options.query.safeParse(
          Object.fromEntries(query.entries()),
        );
        if (!parsed.success) {
          return fail(
            400,
            "VALIDATION_ERROR",
            "The submitted query parameters are invalid",
            zodErrorDetails(parsed.error),
          );
        }
        parsedQuery = parsed.data;
      }

      const rawParams = await context.params;
      let params: P = rawParams as P;
      if (options.params) {
        const parsed = options.params.safeParse(rawParams);
        if (!parsed.success) {
          return fail(400, "VALIDATION_ERROR", "The route parameters are invalid", zodErrorDetails(parsed.error));
        }
        params = parsed.data as P;
      }

      const handlerContext: HandlerContext<P> = {
        request,
        params,
        user,
        permissions,
        body,
        query,
        queryParams: parsedQuery,
        ip,
      };

      const result = await handler(handlerContext);

      if (result instanceof Response) {
        return result;
      }

      if (options.audit) {
        await writeAuditLog({
          actorId: user.id,
          action: options.audit.action,
          entityType: options.audit.entityType,
          summary: options.audit.summary,
          entityId: options.audit.entityId?.(handlerContext) ?? null,
          metadata: { method, path: new URL(request.url).pathname },
        });
      }

      return ok(result ?? null);
    } catch (error) {
      return handleError(error);
    }
  };
}

/**
 * Route handler for endpoints that only need an authenticated session
 * (for example `/auth/me`).
 */
export function apiSession<P = Record<string, string>>(
  handler: (ctx: HandlerContext<P>) => Promise<unknown> | unknown,
) {
  return apiRoute<P>({}, handler);
}

export function handleError(error: unknown): Response {
  if (error instanceof ApiError) {
    return fail(error.status, error.code, error.message, error.details);
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return fail(
        409,
        "CONFLICT",
        "A record with these values already exists",
        { fields: error.meta?.target },
      );
    }
    if (error.code === "P2025") {
      return fail(404, "NOT_FOUND", "Resource not found");
    }
    if (error.code === "P2003") {
      return fail(
        409,
        "CONFLICT",
        "The operation references a record that no longer exists",
      );
    }
  }

  if (error instanceof Error && error.name === "ZodError") {
    return fail(400, "VALIDATION_ERROR", "The submitted data is invalid");
  }

  console.error("Unhandled API error", error);
  return fail(500, "INTERNAL_ERROR", "An unexpected error occurred");
}
