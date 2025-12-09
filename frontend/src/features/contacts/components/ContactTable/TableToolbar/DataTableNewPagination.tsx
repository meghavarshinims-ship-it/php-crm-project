import React, { useEffect, useMemo } from "react";
import { Table } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

export interface MetaShape {
    meta: {
        per_page: number;
        next_cursor: string | null;
        prev_cursor: string | null;
        paging?: Record<string, string>;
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
    const paging = meta?.meta?.paging ?? {};

    // ✅ Convert paging object to sorted array of pages
    const pages = useMemo(() => {
        const pageEntries = Object.entries(paging).map(([pageNum, cursor]) => ({
            pageNum: parseInt(pageNum),
            cursor: cursor
        }));
        return pageEntries.sort((a, b) => a.pageNum - b.pageNum);
    }, [paging]);

    // ✅ Determine current page based on offset (more reliable than cursor matching)
    const currentPage = useMemo(() => {
        return Math.floor(offset / perPage);
    }, [offset, perPage]);

    const handlePageClick = (pageNum: number, pageCursor: string) => {
        setCursor(pageCursor);
        setOffset(pageNum * perPage);
    };

    return (
        <div className="flex items-center justify-between px-4 py-3 text-sm">
            {/* Left - Previous Button */}
            <div className="flex items-center text-sm">
                <div className="flex items-center gap-2">
                    <Button
                        className="!ps-0 text-[12px]"
                        variant="ghost"
                        size="sm"
                        disabled={!prevCursor || metaQuery.isFetching}
                        onClick={() => {
                            setCursor(prevCursor);
                            setOffset(prev => {
                                const newOffset = prev - perPage;
                                return newOffset < 0 ? 0 : newOffset;
                            });
                        }}
                    >
                        <ChevronLeft className="h-4 w-4" />
                        Previous
                    </Button>
                </div>

                {/* Center - Page Numbers */}
                <div className="flex items-center gap-1">
                    {/* First page (page 0) */}
                    <Button
                        variant={currentPage === 0 ? "default" : "ghost"}
                        size="sm"
                        disabled={metaQuery.isFetching}
                        onClick={() => {
                            setCursor(null);
                            setOffset(0);
                        }}
                        className="min-w-[36px] text-[12px]"
                    >
                        1
                    </Button>

                    {/* Other pages from paging object */}
                    {pages.map(({ pageNum, cursor: pageCursor }) => (
                        <Button
                            key={pageNum}
                            variant={currentPage === pageNum ? "default" : "ghost"}
                            size="sm"
                            disabled={metaQuery.isFetching}
                            onClick={() => handlePageClick(pageNum, pageCursor)}
                            className="min-w-[36px]"
                        >
                            {pageNum + 1}
                        </Button>
                    ))}
                </div>

                {/* Right - Next Button & Info */}
                <div className="flex items-center gap-4">
                    <Button
                        variant="ghost"
                        size="sm"
                        disabled={!nextCursor || metaQuery.isFetching}
                        onClick={() => {
                            setCursor(nextCursor);
                            setOffset(prev => prev + perPage);
                        }}
                    >
                        Next
                        <ChevronRight className="h-4 w-4" />
                    </Button>

                </div>
            </div>
            <div className="text-[#64748B] font-semibold">
                {metaQuery.isLoading
                    ? "Loading..."
                    : `Showing ${offset + 1}–${offset + table.getRowModel().rows.length} results`}
            </div>
        </div>
    );
}

export default DataTableNewPagination;