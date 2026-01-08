import React, { useEffect, useMemo } from "react";
import { Table } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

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
    const { t } = useTranslation();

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

    // ✅ Calculate which page numbers to display with ellipsis
    const visiblePages = useMemo(() => {
        const totalPages = pages.length + 1; // +1 for page 0

        // If 5 or fewer pages, show all
        if (totalPages <= 5) {
            return pages.map(p => ({ type: 'page' as const, ...p, key: `page-${p.pageNum}` }));
        }

        const items: Array<{ type: 'page' | 'ellipsis'; pageNum?: number; cursor?: string; key: string }> = [];

        // Always show first 2 pages
        if (currentPage <= 2) {
            // Show first 4 pages + ellipsis + last
            for (let i = 0; i < Math.min(4, pages.length); i++) {
                items.push({ type: 'page', ...pages[i], key: `page-${pages[i].pageNum}` });
            }
            if (pages.length > 4) {
                items.push({ type: 'ellipsis', key: 'ellipsis-end' });
            }
        }
        // Show ellipsis on both sides (middle pages)
        else if (currentPage >= 3 && currentPage < totalPages - 3) {
            items.push({ type: 'page', ...pages[0], key: `page-${pages[0].pageNum}` });
            items.push({ type: 'ellipsis', key: 'ellipsis-start' });

            // Show current page and neighbors
            for (let i = Math.max(0, currentPage - 2); i <= Math.min(pages.length - 1, currentPage + 1); i++) {
                items.push({ type: 'page', ...pages[i], key: `page-${pages[i].pageNum}` });
            }

            items.push({ type: 'ellipsis', key: 'ellipsis-end' });
        }
        // Near the end
        else {
            items.push({ type: 'page', ...pages[0], key: `page-${pages[0].pageNum}` });
            items.push({ type: 'ellipsis', key: 'ellipsis-start' });

            // Show last 4 pages
            for (let i = Math.max(0, pages.length - 4); i < pages.length; i++) {
                items.push({ type: 'page', ...pages[i], key: `page-${pages[i].pageNum}` });
            }
        }

        return items;
    }, [pages, currentPage]);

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
                        {t('common.previous')}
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

                    {/* Pages with ellipsis */}
                    {visiblePages.map((item) =>
                        item.type === 'ellipsis' ? (
                            <span key={item.key} className="px-2 text-gray-500">
                                ...
                            </span>
                        ) : (
                            <Button
                                key={item.key}
                                variant={currentPage === item.pageNum ? "default" : "ghost"}
                                size="sm"
                                disabled={metaQuery.isFetching}
                                onClick={() => handlePageClick(item.pageNum!, item.cursor!)}
                                className="min-w-[36px] text-[12px]"
                            >
                                {item.pageNum! + 1}
                            </Button>
                        )
                    )}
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
                        {t('common.next')}
                        <ChevronRight className="h-4 w-4" />
                    </Button>

                </div>
            </div>
            <div className="text-[#64748B] font-semibold">
                {metaQuery.isLoading
                    ? t('common.loading')
                    : `${t('common.showing')} ${offset + 1}–${offset + table.getRowModel().rows.length} ${t('pagination.results')} `}
            </div>
        </div>
    );
}

export default DataTableNewPagination;