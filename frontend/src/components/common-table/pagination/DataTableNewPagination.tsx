// components/common/DataTablePagination.tsx
import React, { useEffect } from "react";
import { Table } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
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
    fetchPage: (page: number, filters?: any) => Promise<{ data: any[]; meta: any; links: any }>;

    // optional callback to receive transformed page data
    onPageData?: (rows: any[]) => void;

    // optional callback to receive loading state
    onLoadingChange?: (isLoading: boolean) => void;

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
    onLoadingChange,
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
        staleTime: 0, // Always fetch fresh data on page change
        refetchOnWindowFocus: false,
        enabled: true, // Always enabled
    });

    useEffect(() => {
        if (pageQuery.data && onPageData) {
            // Extract the data array from the response
            onPageData(pageQuery.data.data);
        }
        // move table's internal page index in sync (ensure 0-based)
        table.setPageIndex(page - 1);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pageQuery.data, page]);

    // Notify parent of loading state changes
    useEffect(() => {
        if (onLoadingChange) {
            onLoadingChange(pageQuery.isLoading || pageQuery.isFetching);
        }
    }, [pageQuery.isLoading, pageQuery.isFetching, onLoadingChange]);

    const meta: MetaShape | null = metaQuery.data ?? null;
    const totalResults = meta?.meta?.total ?? 0;
    const lastPage = meta?.meta?.last_page ?? 1;
    const perPage = meta?.meta?.per_page ?? 10;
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

                {/* Current Page Number */}
                <div className="flex items-center gap-2">
                    <div className="bg-[var(--crm-btn-color)] text-white px-4 py-2 rounded-md min-w-[40px] h-[36px] flex items-center justify-center font-medium">
                        {page}
                    </div>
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