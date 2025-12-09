import React, { useEffect } from "react";
import { Table } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

export interface MetaShape {
    meta: {
        per_page: number;
        next_cursor: string | null;
        prev_cursor: string | null;
    };
    links: {
        next: string | null;
        prev: string | null;
    };
}

interface Props<TRow = any> {
    table: Table<TRow>;
    cursor: string | null;
    setCursor: React.Dispatch<React.SetStateAction<string | null>>;
    offset: number;
    setOffset: React.Dispatch<React.SetStateAction<number>>;
    fetchMeta: (filters?: any) => Promise<MetaShape | null>;
    fetchPage: (cursor: string | null, filters?: any) => Promise<any>;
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

    // ✅ Only fetch metadata (cursor info), NOT the actual data
    const metaQuery = useQuery({
        queryKey: [moduleKey, "meta", cursor, filters],
        queryFn: () => fetchMeta(filters),
        staleTime: 1000 * 60,
        refetchOnWindowFocus: false,
    });

    // ✅ Keep react-table happy (single page)
    useEffect(() => {
        table.setPageIndex(0);
    }, [cursor, table]);

    const meta = metaQuery.data;
    const perPage = meta?.meta?.per_page ?? 10;
    const nextCursor = meta?.meta?.next_cursor ?? null;
    const prevCursor = meta?.meta?.prev_cursor ?? null;

    return (
        <div className="flex items-center justify-between px-4 py-3 text-sm">
            {/* Left */}
            <div className="flex items-center gap-2">
                <Button
                    variant="ghost"
                    size="sm"
                    disabled={!prevCursor || metaQuery.isFetching}
                    onClick={() => {
                        setCursor(prevCursor);
                        setOffset(prev => Math.max(prev - perPage, 0));
                    }}
                >
                    <ChevronLeft /> Go Back
                </Button>

                <Button
                    variant="ghost"
                    size="sm"
                    disabled={!nextCursor || metaQuery.isFetching}
                    onClick={() => {
                        setCursor(nextCursor);
                        setOffset(prev => prev + perPage);
                    }}
                >
                    Next <ChevronRight />
                </Button>
            </div>

            {/* Right */}
            <div className="text-[#64748B] font-semibold">
                {metaQuery.isLoading
                    ? "Loading..."
                    : `Showing ${offset + 1}–${offset + table.getRowModel().rows.length} results`}
            </div>
        </div>
    );
}

export default DataTableNewPagination;