"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export type DataTableColumn<T> = {
  key: string;
  header: string;
  align?: "left" | "center" | "right";
  className?: string;
  hideBelow?: "sm" | "md" | "lg" | "xl";
  render?: (row: T) => React.ReactNode;
  sortValue?: (row: T) => string | number | Date | null | undefined;
  sortable?: boolean;
};

export type DataTableFilter = {
  key: string;
  label: string;
  options: { value: string; label: string }[];
  width?: string;
};

export type DataTableProps<T> = {
  columns: DataTableColumn<T>[];
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
  /** Current query string values, supplied by the server component. */
  params?: Record<string, string>;
  searchPlaceholder?: string;
  searchable?: boolean;
  filters?: DataTableFilter[];
  toolbar?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  onRowClick?: (row: T) => void;
  loading?: boolean;
  rowKey?: (row: T, index: number) => string;
};

function useDebouncedCallback<T extends (...args: never[]) => void>(
  callback: T,
  delay: number,
) {
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const callbackRef = React.useRef(callback);

  React.useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  React.useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return React.useCallback(
    (...args: Parameters<T>) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => callbackRef.current(...args), delay);
    },
    [delay],
  );
}

export function DataTable<T>({
  columns,
  rows,
  total,
  page,
  pageSize,
  params = {},
  searchPlaceholder = "Search…",
  searchable = true,
  filters,
  toolbar,
  emptyTitle = "No records found",
  emptyDescription = "Try adjusting your filters or add a new record.",
  emptyAction,
  onRowClick,
  loading = false,
  rowKey,
}: DataTableProps<T>) {
  const router = useRouter();
  const pathname = usePathname();

  const initialSearch = params.search ?? "";
  const [search, setSearch] = React.useState(initialSearch);
  const [sort, setSort] = React.useState<{ key: string; direction: "asc" | "desc" } | null>(
    params.sort
      ? { key: params.sort, direction: params.order === "asc" ? "asc" : "desc" }
      : null,
  );

  const updateParams = React.useCallback(
    (mutate: (params: URLSearchParams) => void, resetPage = true) => {
      const searchParams = new URLSearchParams(params);
      mutate(searchParams);
      if (resetPage) searchParams.delete("page");
      const query = searchParams.toString();
      router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, params],
  );

  const pushSearch = useDebouncedCallback((value: string) => {
    updateParams((next) => {
      if (value) next.set("search", value);
      else next.delete("search");
    });
  }, 350);

  const sortedRows = React.useMemo(() => {
    if (!sort) return rows;
    const column = columns.find((c) => c.key === sort.key);
    if (!column?.sortValue) return rows;
    const factor = sort.direction === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const left = column.sortValue!(a);
      const right = column.sortValue!(b);
      if (left == null && right == null) return 0;
      if (left == null) return 1;
      if (right == null) return -1;
      if (left instanceof Date && right instanceof Date) {
        return (left.getTime() - right.getTime()) * factor;
      }
      if (typeof left === "number" && typeof right === "number") {
        return (left - right) * factor;
      }
      return String(left).localeCompare(String(right)) * factor;
    });
  }, [rows, sort, columns]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const hasFilters =
    Boolean(params.search) || Boolean(filters?.some((filter) => params[filter.key]));

  const toggleSort = (key: string) => {
    const direction = sort?.key === key && sort.direction === "asc" ? "desc" : "asc";
    setSort({ key, direction });
    updateParams((next) => {
      next.set("sort", key);
      next.set("order", direction);
    });
  };

  const hideClass = (breakpoint?: DataTableColumn<T>["hideBelow"]) =>
    breakpoint ? `hidden ${breakpoint}:table-cell` : undefined;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      {(searchable || filters?.length || toolbar) && (
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 lg:flex-row lg:items-center">
          {searchable && (
            <div className="relative w-full lg:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  pushSearch(event.target.value);
                }}
                placeholder={searchPlaceholder}
                className="pl-9"
                aria-label="Search records"
              />
            </div>
          )}

          {filters?.map((filter) => (
            <Select
              key={filter.key}
              aria-label={filter.label}
              className="w-full lg:w-auto"
              style={filter.width ? { width: filter.width } : undefined}
              value={params[filter.key] ?? ""}
              onChange={(event) =>
                updateParams((next) => {
                  if (event.target.value) next.set(filter.key, event.target.value);
                  else next.delete(filter.key);
                })
              }
            >
              <option value="">{filter.label}</option>
              {filter.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          ))}

          {hasFilters ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setSort(null);
                router.push(pathname, { scroll: false });
              }}
            >
              <X className="size-4" />
              Clear
            </Button>
          ) : null}

          <div className="flex flex-1 items-center justify-end gap-2">
            {filters?.length ? (
              <span className="hidden items-center gap-1 text-xs text-slate-400 lg:inline-flex">
                <SlidersHorizontal className="size-3" />
                Filters applied
              </span>
            ) : null}
            {toolbar}
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-3 p-5">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="flex items-center gap-4">
              {columns.map((column) => (
                <Skeleton
                  key={column.key}
                  className={cn("h-4", column.key === columns[0]!.key ? "w-40" : "flex-1")}
                />
              ))}
            </div>
          ))}
        </div>
      ) : sortedRows.length === 0 ? (
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((column) => (
                <TableHead
                  key={column.key}
                  className={cn(
                    column.align === "right" && "text-right",
                    column.align === "center" && "text-center",
                    column.className,
                    hideClass(column.hideBelow),
                  )}
                >
                  {column.sortable !== false && column.sortValue ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(column.key)}
                      className="inline-flex items-center gap-1 hover:text-slate-800"
                    >
                      {column.header}
                      {sort?.key === column.key ? (
                        sort.direction === "asc" ? (
                          <ArrowUp className="size-3" />
                        ) : (
                          <ArrowDown className="size-3" />
                        )
                      ) : null}
                    </button>
                  ) : (
                    column.header
                  )}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedRows.map((row, index) => (
              <TableRow
                key={rowKey ? rowKey(row, index) : String(index)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={onRowClick ? "cursor-pointer" : undefined}
              >
                {columns.map((column) => (
                  <TableCell
                    key={column.key}
                    className={cn(
                      column.align === "right" && "text-right",
                      column.align === "center" && "text-center",
                      column.className,
                      hideClass(column.hideBelow),
                    )}
                  >
                    {column.render
                      ? column.render(row)
                      : String((row as Record<string, unknown>)[column.key] ?? "—")}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-5 py-3 sm:flex-row">
        <p className="text-xs text-slate-500">
          Showing {rows.length} of {total} record{total === 1 ? "" : "s"} · page {page} of{" "}
          {totalPages}
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() =>
              updateParams((next) => next.set("page", String(page - 1)), false)
            }
          >
            <ChevronLeft className="size-4" />
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() =>
              updateParams((next) => next.set("page", String(page + 1)), false)
            }
          >
            Next
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
