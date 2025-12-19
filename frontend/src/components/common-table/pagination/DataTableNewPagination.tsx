// components/common/DataTablePagination.tsx
import React, { useEffect } from "react";
import { Table } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";


export interface MetaShape {
    meta: {
        total: number;
        last_page: number;
        per_page: number;
    };
    links?: any;
}

interface Props<TRow = any> {
    table: Table<TRow>;
    page: number;
    setPage: (p: number) => void;

    // functions to fetch meta & page data
    fetchMeta: (filters?: any) => Promise<MetaShape | null>;
    fetchPage: (page: number, filters?: any) => Promise<any[]>;

    // optional callback to receive transformed page data
    onPageData?: (rows: any[]) => void;

    // small customization
    moduleKey?: string; // used for react-query keys
    // optional renderChildren slot (if you want to add extra controls)
    children?: React.ReactNode;

    // ✅ NEW: Add filters prop to track when filters change
    filters?: any;
}

export function DataTableNewPagination<TRow = any>({
    table,
    page,
    setPage,
    fetchMeta,
    fetchPage,
    onPageData,
    moduleKey = "datatable",
    children,
    filters,
}: Props<TRow>) {
    // ✅ Reset page to 1 when filters change
    useEffect(() => {
        if (filters !== undefined && page !== 1) {
            setPage(1);
        }
    }, [filters]); // Only depend on filters, not page or setPage

    // fetch meta - ✅ Add filters to query key
    const metaQuery = useQuery({
        queryKey: [moduleKey, "meta", filters],
        queryFn: () => fetchMeta(filters), // ✅ Pass filters
        staleTime: 1000 * 60 * 2,
        refetchOnWindowFocus: false,
    });

    // fetch current page rows - ✅ Add filters to query key
    const pageQuery = useQuery({
        queryKey: [moduleKey, "page", page, filters],
        queryFn: () => fetchPage(page, filters), // ✅ Pass filters
        staleTime: 1000 * 30,
        refetchOnWindowFocus: false,
    });

    useEffect(() => {
        if (pageQuery.data && onPageData) {
            onPageData(pageQuery.data);
        }
        // move table's internal page index in sync (ensure 0-based)
        table.setPageIndex(page - 1);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pageQuery.data, page]);

    const meta: MetaShape | null = metaQuery.data ?? null;
    const totalResults = meta?.meta?.total ?? 0;
    const lastPage = meta?.meta?.last_page ?? 1;
    const perPage = meta?.meta?.per_page ?? 10;

    const generatePages = (): Array<number | string> => {
        const pages: (number | string)[] = [];
        if (!lastPage || lastPage <= 7) {
            for (let i = 1; i <= (lastPage || 1); i++) pages.push(i);
        } else {
            if (page <= 4) {
                pages.push(1, 2, 3, 4, 5, "...", lastPage);
            } else if (page >= lastPage - 3) {
                pages.push(
                    1,
                    "...",
                    lastPage - 4,
                    lastPage - 3,
                    lastPage - 2,
                    lastPage - 1,
                    lastPage
                );
            } else {
                pages.push(1, "...", page - 1, page, page + 1, "...", lastPage);
            }
        }
        return pages;
    };
  const { t } = useTranslation();

    // helpers for next / prev disabled states
    const canPrev = page > 1;
    const canNext = page < lastPage;

    return (
        <div className="flex flex-col md:flex-row items-center justify-between px-2 md:px-4 py-3 text-sm gap-2">
            <div className="flex items-center space-x-2">
                {/* Previous */}
                <Button
                    variant="ghost"
                    size="sm"
                    disabled={!canPrev || metaQuery.isFetching}
                    onClick={() => {
                        if (canPrev) setPage(page - 1);
                    }}
                    className="hover:text-[var(--crm-btn-color)]/70 disabled:text-gray-500 h-[40px]"
                >
                    <ChevronLeft className="text-[var(--crm-btn-color)]" />  {t("pagination.go_back")}
                </Button>

                {/* Page numbers */}
                <div className="flex items-center gap-2">
                    {generatePages().map((p: any, idx) =>
                        p === "..." ? (
                            <span
                                key={`ellipsis-${idx}`}
                                className="px-3 text-gray-500 select-none"
                            >
                                ...
                            </span>
                        ) : (
                            <Button
                                key={`page-${p}`}
                                variant={p === page ? "default" : "ghost"}
                                size="sm"
                                className={cn(
                                    "w-[40px] h-[36px] rounded transition-all duration-200",
                                    p === page
                                        ? "bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)]"
                                        : "text-gray-700 hover:text-[var(--crm-btn-color)]"
                                )}
                                onClick={() => {
                                    if (p !== page) setPage(p);
                                }}
                            >
                                {p}
                            </Button>
                        )
                    )}
                </div>

                {/* Next */}
                <Button
                    variant="ghost"
                    size="sm"
                    disabled={!canNext || metaQuery.isFetching}
                    onClick={() => {
                        if (canNext) setPage(page + 1);
                    }}
                    className="hover:text-[var(--crm-btn-color)]/70 disabled:text-gray-500 h-[40px]"
                >
                     {t("pagination.next")} <ChevronRight className="text-[var(--crm-btn-color)]" />
                </Button>

                {/* optional slot */}
                {children}
            </div>

            {/* Right: showing count or loading */}
            <div className="text-[#64748B] font-semibold">
                {metaQuery.isLoading ? (
                    "Loading..."
                ) : totalResults > 0 ? (
                    <>
                         {t("pagination.showing")} {(page - 1) * perPage + 1} -{" "}
                        {Math.min(page * perPage, totalResults)} of {totalResults}  {t("pagination.results")}
                    </>
                ) : (
                    t("pagination.no_results")
                )}
            </div>
        </div>
    );
}

export default DataTableNewPagination;