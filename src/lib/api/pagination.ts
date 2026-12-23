import { z } from "zod";

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 200;

export type PageInfo = {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
};

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});

export type PaginationInput = z.infer<typeof paginationSchema>;

/**
 * Builds the Prisma `skip`/`take` window from raw search params.
 */
export function getPageInfo(searchParams: URLSearchParams): PageInfo {
  const rawPage = Number(searchParams.get("page") ?? 1);
  const rawPageSize = Number(searchParams.get("pageSize") ?? DEFAULT_PAGE_SIZE);

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const pageSize =
    Number.isFinite(rawPageSize) && rawPageSize >= 1
      ? Math.min(Math.floor(rawPageSize), MAX_PAGE_SIZE)
      : DEFAULT_PAGE_SIZE;

  return { page, pageSize, skip: (page - 1) * pageSize, take: pageSize };
}

export function paginationMeta(total: number, page: number, pageSize: number) {
  return {
    page,
    pageSize,
    total,
    totalPages: pageSize > 0 ? Math.ceil(total / pageSize) : 0,
  };
}

/** Reads a single query parameter as a trimmed string (or undefined). */
export function readParam(
  searchParams: URLSearchParams,
  key: string,
): string | undefined {
  const value = searchParams.get(key);
  if (value === null) return undefined;
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

/**
 * Builds a Prisma `where` clause from a set of simple query parameters.
 * Supports `field` (exact), `search` (contains, case-insensitive) and
 * `fieldFrom` / `fieldTo` (inclusive range on date columns).
 */
export function buildWhere<T extends Record<string, unknown>>(
  searchParams: URLSearchParams,
  options: {
    searchFields?: string[];
    exactFields?: string[];
    rangeFields?: string[];
    extra?: T;
  } = {},
): T & Record<string, unknown> {
  const where: Record<string, unknown> = { ...(options.extra ?? {}) };

  const search = readParam(searchParams, "search");
  if (search && options.searchFields?.length) {
    where.OR = options.searchFields.map((field) => ({
      [field]: { contains: search, mode: "insensitive" },
    }));
  }

  for (const field of options.exactFields ?? []) {
    const value = readParam(searchParams, field);
    if (value) where[field] = value;
  }

  for (const field of options.rangeFields ?? []) {
    const from = readParam(searchParams, `${field}From`);
    const to = readParam(searchParams, `${field}To`);
    if (!from && !to) continue;
    where[field] = {
      ...(from ? { gte: new Date(from) } : {}),
      ...(to ? { lte: new Date(to) } : {}),
    };
  }

  return where as T & Record<string, unknown>;
}
