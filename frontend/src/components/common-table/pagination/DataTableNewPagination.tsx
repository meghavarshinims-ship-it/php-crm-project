// components/common/DataTablePagination.tsx
import React, { useEffect, useState, useMemo, useRef } from "react";
import { Table } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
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
}: Props<TRow>) {
    const { t } = useTranslation();
    const [pageSize, setPageSize] = useState<number | null>(25);

    // ✅ Reset page to 1 when filters change
    useEffect(() => {
        if (filters !== undefined && page !== 1) {
            setPage(1);
        }
    }, [filters]); // Only depend on filters, not page or setPage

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
        enabled: !!fetchMeta && !usePageMeta && !manualPagination, // ✅ Disable if using page meta or manual pagination
    });

    // fetch current page rows - ✅ Add filters and pageSize to query key
    const pageQuery = useQuery({
        queryKey: [moduleKey, "page", page, filters, pageSize],
        queryFn: () => fetchPage(page, combinedFilters), // ✅ Pass combinedFilters
        staleTime: 0, // Always fetch fresh data on page change
        refetchOnWindowFocus: false,
        enabled: !manualPagination, // Disable if manual pagination is provided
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
    const totalResults = meta?.meta?.total ?? 0;
    const lastPage = meta?.meta?.last_page ?? 1;
    const currentPerPage = meta?.meta?.per_page ?? 25;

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
    const canNext = page < lastPage;

    return (
        <div className="flex flex-col md:flex-row items-center justify-between py-3 text-sm gap-2">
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

            <div className="flex items-center gap-3">
                {/* Page Size Selector */}
                <div className="flex items-center gap-2 mr-2">
                    <span className="text-gray-500 whitespace-nowrap text-xs hidden sm:inline-block">{t("pagination.rows_per_page") ?? "Rows per page"}</span>
                    <Select
                        value={String(pageSize ?? currentPerPage)}
                        onValueChange={(val) => {
                            const newSize = Number(val);
                            setPageSize(newSize);
                            table.setPageSize(newSize);
                            setPage(1);
                        }}
                    >
                        <SelectTrigger className="h-[32px] w-[80px]">
                            <SelectValue placeholder={String(currentPerPage)} />
                        </SelectTrigger>
                        <SelectContent side="top">
                            {availablePageSizes.map(size => (
                                <SelectItem key={size} className="cursor-pointer" value={String(size)}>{size}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                {/* Right: showing count or loading */}
                <div className="text-[#64748B] font-semibold">
                    {metaQuery.isLoading ? (
                        "Loading..."
                    ) : totalResults > 0 ? (
                        <>
                            {t("pagination.showing")} {(page - 1) * currentPerPage + 1} -{" "}
                            {Math.min(page * currentPerPage, totalResults)} of {totalResults}  {t("pagination.results")}
                        </>
                    ) : (
                        t("pagination.no_results")
                    )}
                </div>
            </div>
        </div>
    );
}

export default DataTableNewPagination;