import React, { useEffect, useState } from "react";
import { Table } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export interface MetaShape {
    meta: {
        per_page: number;
        next_cursor: string | null;
        prev_cursor: string | null;
    };
}

interface Props<TRow = any> {
    table: Table<TRow>;
    cursor: string | null;
    setCursor: React.Dispatch<React.SetStateAction<string | null>>;
    offset: number;
    setOffset: React.Dispatch<React.SetStateAction<number>>;
    fetchMeta: (filters?: any) => Promise<MetaShape | null>;
    moduleKey?: string;
    filters?: any;
}

export function DataTableNewPagination<TRow = any>({
    table,
    cursor,
    setCursor,
    offset,
    setOffset,
    fetchMeta,
    moduleKey = "datatable",
    filters,
}: Props<TRow>) {
    const { t } = useTranslation();

    // 🔹 Track page count locally
    const [currentPage, setCurrentPage] = useState(1);

    // 🔹 Fetch cursor meta
    const metaQuery = useQuery({
        queryKey: [moduleKey, "meta", cursor, filters],
        queryFn: () => fetchMeta(filters),
        staleTime: 60_000,
        refetchOnWindowFocus: false,
    });

    const isLoading = metaQuery.isFetching;
    const meta = metaQuery.data;
    const perPage = meta?.meta?.per_page ?? 10;
    const nextCursor = meta?.meta?.next_cursor ?? null;
    const prevCursor = meta?.meta?.prev_cursor ?? null;

    // 🔹 Keep react-table single page
    useEffect(() => {
        table.setPageIndex(0);
    }, [cursor, table]);

    // 🔹 Reset when filters change
    useEffect(() => {
        setCurrentPage(1);
        setCursor(null);
        setOffset(0);
    }, [filters]);

    return (
        <div className="flex items-center justify-between pr-4 py-3 text-sm">
            {/* LEFT */}
            <div className="flex items-center gap-2">
                {/* Previous */}
                <Button
                    variant="ghost"
                    size="sm"
                    className="gap-0"
                    disabled={!prevCursor || isLoading}
                    onClick={() => {
                        setCursor(prevCursor);
                        setOffset(prev => Math.max(prev - perPage, 0));
                        setCurrentPage(p => Math.max(p - 1, 1));
                    }}
                >
                    {isLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                        <ChevronLeft className="h-4 w-4 mr-2" />
                    )}
                    {t("common.previous")}
                </Button>

                {/* Current Page Indicator */}
                <div className="min-w-[36px] text-center font-semibold bg-[#444ce7] text-white rounded-md py-1">
                    {currentPage}
                </div>

                {/* Next */}
                <Button
                    variant="ghost"
                    size="sm"
                    className="gap-0"
                    disabled={!nextCursor || isLoading}
                    onClick={() => {
                        setCursor(nextCursor);
                        setOffset(prev => prev + perPage);
                        setCurrentPage(p => p + 1);
                    }}
                >
                    {t("common.next")}
                    {isLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin ml-2" />
                    ) : (
                        <ChevronRight className="h-4 w-4 ml-2" />
                    )}
                </Button>
            </div>

            {/* RIGHT */}
            <div className="text-[#64748B] font-semibold">
                {isLoading ? (
                    <div className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {t("common.loading")}
                    </div>
                ) : (
                    `${t("common.showing")} ${offset + 1}–${offset + table.getRowModel().rows.length
                    } ${t("common.result")}`
                )}
            </div>
        </div>
    );
}

export default DataTableNewPagination;
