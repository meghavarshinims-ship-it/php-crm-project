// components/common/DataTablePagination.tsx
import React, { useEffect, useState, useMemo, useRef } from "react";
import { Table } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";


export interface MetaShape {
    meta: {
        total: number;
        last_page: number;
        per_page: number;
    };
    links?: any;
}

export interface Props<TRow = any> {
    table: Table<TRow>;
    page: number;
    setPage: (p: number) => void;

    // functions to fetch meta & page data
    fetchMeta?: (filters?: any) => Promise<MetaShape | null>;
    fetchPage: (page: number, filters?: any) => Promise<any>;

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

    // ✅ NEW: Option to use meta from page response instead of separate query
    usePageMeta?: boolean;

    // ✅ NEW: Option to provide manual pagination data directly
    manualPagination?: MetaShape;

    // ✅ NEW: Option to disable fetching
    enabled?: boolean;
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
    usePageMeta = false,
    manualPagination,
    enabled = true,
}: Props<TRow>) {
    const { t } = useTranslation();
    const [pageSize, setPageSize] = useState<number | null>(25);

    // ✅ Reset page to 1 when filters change
    useEffect(() => {
        if (filters !== undefined && page !== 1) {
            setPage(1);
        }
    }, [JSON.stringify(filters)]); // Use stringify to compare values instead of reference

    // Combine filters with pageSize
    const combinedFilters = useMemo(() => {
        if (pageSize) {
            return { ...filters, limit: pageSize };
        }
        return filters;
    }, [filters, pageSize]);

    // fetch meta - ✅ Add filters and pageSize to query key
    const metaQuery = useQuery({
        queryKey: [moduleKey, "meta", filters, pageSize],
        queryFn: () => fetchMeta ? fetchMeta(combinedFilters) : Promise.resolve(null), // ✅ Pass combinedFilters
        staleTime: 1000 * 60 * 2,
        refetchOnWindowFocus: false,
        enabled: enabled && !!fetchMeta && !usePageMeta && !manualPagination, // ✅ Disable if using page meta or manual pagination
    });

    // fetch current page rows - ✅ Add filters and pageSize to query key
    const pageQuery = useQuery({
        queryKey: [moduleKey, "page", page, filters, pageSize],
        queryFn: () => fetchPage(page, combinedFilters), // ✅ Pass combinedFilters
        staleTime: 0, // Always fetch fresh data on page change
        refetchOnWindowFocus: false,
        enabled: enabled && !manualPagination, // Disable if manual pagination is provided
    });

    useEffect(() => {
        if (pageQuery.data && onPageData) {
            // Extract the data array from the response - handle both array direct return and object with data property
            const rowData = Array.isArray(pageQuery.data) ? pageQuery.data : (pageQuery.data.data || []);
            onPageData(rowData);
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

    const meta: MetaShape | null = manualPagination ? manualPagination : (usePageMeta ? (pageQuery.data as unknown as MetaShape) : (metaQuery.data ?? null));
    // Cast meta.meta to any to access dynamic fields not in the strict interface
    const metaData = meta?.meta as any || {};

    const totalResults = metaData.total || metaData.total_opportunities || 0;
    const currentPerPage = metaData.per_page ?? 25;
    const lastPage = Math.max(1, metaData.last_page || Math.ceil(totalResults / currentPerPage) || 1);

    // Check for explicit "has_more" or cursor existence
    const hasMore = metaData.has_more;
    const nextCursor = metaData.next_cursor;

    // Track initial per page from API to include in dropdown options
    const initialPerPage = useRef<number | null>(null);
    if (initialPerPage.current === null && meta?.meta?.per_page) {
        initialPerPage.current = meta.meta.per_page;
    }

    const availablePageSizes = useMemo(() => {
        const defaults = [25, 50, 100, 200];
        const initial = initialPerPage.current;
        if (initial && !defaults.includes(initial)) {
            return [initial, ...defaults].sort((a, b) => a - b);
        }
        return defaults;
    }, [initialPerPage.current]);

    // helpers for next / prev disabled states
    const canPrev = page > 1;
    // Enable next if we have explicit has_more=true, OR a next_cursor string, OR simple page math says so
    // Fix: If we have a valid total, trust lastPage. Otherwise fallback to cursor/hasMore.
    const canNext = totalResults > 0
        ? page < lastPage
        : (hasMore === true || (typeof nextCursor === 'string' && nextCursor.length > 0));

    const isBusy = metaQuery.isFetching || pageQuery.isFetching;
    const isLoading = usePageMeta ? pageQuery.isLoading : metaQuery.isLoading;

    // Page number calculation logic
    const pages = useMemo(() => {
        let startPage = Math.max(1, page - 2);
        let endPage = startPage + 4;

        if (endPage > lastPage) {
            endPage = lastPage;
            startPage = Math.max(1, endPage - 4);
        }

        const p = [];
        for (let i = startPage; i <= endPage; i++) {
            if (i > 0) p.push(i);
        }
        return p;
    }, [page, lastPage]);

    return (
        // <div className="flex flex-col md:flex-row items-center justify-between py-3 text-sm gap-2">
        <div className="flex flex-col md:flex-row flex-wrap items-center justify-center lg:justify-between py-3 text-sm gap-2">
            <div className="flex items-center space-x-1">
                {/* Go To First */}
                <Button
                    variant="ghost"
                    size="sm"
                    className="text-[#444ce7] hover:text-[#444ce7] hover:bg-blue-50 font-normal px-2 pr-1 mr-0"
                    disabled={page === 1 || isBusy}
                    onClick={() => setPage(1)}
                >
                    {t("pagination.go_to_first") || "Go To First"}
                </Button>

                {/* Previous */}
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-[#444ce7] hover:text-[#444ce7] hover:bg-blue-50"
                    disabled={!canPrev || isBusy}
                    onClick={() => {
                        if (canPrev) setPage(page - 1);
                    }}
                >
                    {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ChevronLeft className="h-5 w-5" />}
                    <span className="sr-only">{t("common.previous")}</span>
                </Button>

                {/* Page Numbers */}
                {pages.map((p) => (
                    <Button
                        key={p}
                        variant={p === page ? "default" : "ghost"}
                        size="icon"
                        className={`h-8 w-8 text-sm ${p === page
                            ? "bg-[#444ce7] hover:bg-[#444ce7]/90 text-white"
                            : "text-[#444ce7] hover:bg-blue-50"
                            }`}
                        disabled={isBusy}
                        onClick={() => setPage(p)}
                    >
                        {p}
                    </Button>
                ))}

                {/* Next */}
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-[#444ce7] hover:text-[#444ce7] hover:bg-blue-50"
                    disabled={!canNext || isBusy}
                    onClick={() => {
                        if (canNext) setPage(page + 1);
                    }}
                >
                    {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ChevronRight className="h-5 w-5" />}
                    <span className="sr-only">{t("common.next")}</span>
                </Button>

                {/* Go To Last */}
                <Button
                    variant="ghost"
                    size="sm"
                    className="text-[#444ce7] hover:text-[#444ce7] hover:bg-blue-50 font-normal pr-2 pl-1 ml-0"
                    disabled={page >= lastPage || isBusy}
                    onClick={() => setPage(lastPage)}
                >
                    {t("pagination.go_to_last") || "Go To Last"}
                </Button>

                {children}
            </div>

            <div className="flex items-center gap-3">
                {/* Page Size Selector */}
                <div className="flex items-center gap-2 mr-2">
                    <span className="text-gray-500 whitespace-nowrap text-xs hidden sm:inline-block">
                        {t("pagination.rows_per_page") ?? "Rows per page"}
                    </span>
                    <Select
                        value={String(pageSize ?? currentPerPage)}
                        onValueChange={(val) => {
                            const newSize = Number(val);
                            setPageSize(newSize);
                            table.setPageSize(newSize);
                            setPage(1);
                        }}
                    >
                        <SelectTrigger className="h-[32px] w-fit">
                            <SelectValue placeholder={String(currentPerPage)} />
                        </SelectTrigger>
                        <SelectContent side="top">
                            {availablePageSizes.map((size) => (
                                <SelectItem key={size} className="cursor-pointer" value={String(size)}>
                                    {size}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                {/* Right: showing count or loading */}
                <div className="text-[#64748B] font-semibold text-xs lg:text-sm pr-1">
                    {isLoading ? (
                        <div className="flex items-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            {t("common.loading")}
                        </div>
                    ) : (
                        <>
                            {t("pagination.showing")} {totalResults === 0 ? 0 : (page - 1) * currentPerPage + 1} -{" "}
                            {Math.min(page * currentPerPage, totalResults)} {t("common.of")} {totalResults}{" "}
                            {t("pagination.results")}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

export default DataTableNewPagination;