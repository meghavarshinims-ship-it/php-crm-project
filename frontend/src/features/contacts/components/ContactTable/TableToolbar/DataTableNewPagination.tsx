import { useEffect } from "react";
import { Table } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

interface Props {
    table: Table<any>;
    cursor: string | null;
    setCursor: (v: string | null) => void;
    offset: number;
    setOffset: (offset: number | ((prev: number) => number)) => void;
    meta?: {
        per_page: number;
        next_cursor?: string | null;
        prev_cursor?: string | null;
        total_contacts?: number;
        total?: number;
        last_page?: number;
    };
    isLoading: boolean;
    limit?: number;
    setLimit?: (limit: number) => void;
}

export function DataTableNewPagination({
    table,
    cursor,
    setCursor,
    offset,
    setOffset,
    meta,
    isLoading,
    limit,
    setLimit,
}: Props) {
    const { t } = useTranslation();

    const perPage = meta?.per_page ?? limit ?? 25;
    const nextCursor = meta?.next_cursor ?? null;
    const prevCursor = meta?.prev_cursor ?? null;
    const totalContacts = meta?.total_contacts ?? meta?.total;
    const lastPage = meta?.last_page;

    // Calculate current page based on offset and perPage
    const currentPage = Math.floor(offset / perPage) + 1;

    // Keep react-table single page
    useEffect(() => {
        table.setPageIndex(0);
    }, [cursor, table]);

    const currentRowsCount = table.getRowModel().rows.length;
    const showingFrom = currentRowsCount === 0 ? 0 : offset + 1;
    const showingTo = offset + currentRowsCount;

    return (
        <div className="flex flex-col md:flex-row flex-wrap items-center justify-center lg:justify-between px-2 md:pr-4 py-3 text-sm gap-2">
            {/* LEFT */}
            {/* LEFT */}
            <div className="flex items-center gap-1 flex-wrap justify-center">
                {/* Go To First */}
                <Button
                    variant="ghost"
                    size="sm"
                    className="text-[#444ce7] hover:text-[#444ce7] hover:bg-blue-50 font-normal px-2 pr-1 mr-0"
                    disabled={currentPage === 1 || isLoading}
                    onClick={() => {
                        setCursor(null);
                        setOffset(0);
                    }}
                >
                    {t("pagination.go_to_first") || "Go To First"}
                </Button>

                {/* Previous Icon */}
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-[#444ce7] hover:text-[#444ce7] hover:bg-blue-50"
                    disabled={currentPage === 1 || isLoading}
                    onClick={() => {
                        if (prevCursor) {
                            setCursor(prevCursor);
                        } else {
                            setCursor(null);
                        }
                        setOffset(prev => Math.max(prev - perPage, 0));
                    }}
                >
                    {isLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                        <ChevronLeft className="h-5 w-5" />
                    )}
                    <span className="sr-only">{t("common.previous")}</span>
                </Button>

                {/* Page Numbers */}
                {(() => {
                    // Update totalPages calculation to default to 1 if 0
                    let computedTotalPages = 0;
                    if (lastPage) {
                        computedTotalPages = lastPage;
                    } else if (totalContacts !== undefined) {
                        computedTotalPages = Math.ceil(totalContacts / perPage);
                        if (computedTotalPages === 0) computedTotalPages = 1;
                    } else {
                        // Cursor based or unknown total
                        computedTotalPages = nextCursor ? currentPage + 2 : currentPage;
                    }

                    const totalPages = computedTotalPages;

                    // Logic to show 5 pages:
                    let startPage = Math.max(1, currentPage - 2);
                    let endPage = startPage + 4;

                    if (totalPages !== undefined && endPage > totalPages) {
                        endPage = totalPages;
                        startPage = Math.max(1, endPage - 4);
                    }

                    const pages = [];
                    for (let i = startPage; i <= endPage; i++) {
                        if (i > 0) pages.push(i);
                    }

                    return pages.map(page => (
                        <Button
                            key={page}
                            variant={page === currentPage ? "default" : "ghost"}
                            size="icon"
                            className={`h-8 w-fit text-sm min-w-[2rem] mx-1 px-2 ${page === currentPage
                                ? "bg-[#444ce7] hover:bg-[#444ce7]/90 text-white"
                                : "text-[#444ce7] hover:bg-blue-50"
                                }`}
                            disabled={isLoading}
                            onClick={() => {
                                const targetPage = page;
                                if (targetPage === currentPage) return;

                                const newOffset = (targetPage - 1) * perPage;
                                setOffset(newOffset);

                                if (targetPage === 1) {
                                    setCursor(null);
                                } else if (targetPage === currentPage + 1 && nextCursor) {
                                    setCursor(nextCursor);
                                } else if (targetPage === currentPage - 1 && prevCursor) {
                                    setCursor(prevCursor);
                                } else {
                                    setCursor(null);
                                }
                            }}
                        >
                            {page}
                        </Button>
                    ));
                })()}

                {/* Next Icon */}
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-[#444ce7] hover:text-[#444ce7] hover:bg-blue-50"
                    disabled={(!nextCursor && currentPage >= (lastPage ?? (totalContacts !== undefined ? (Math.ceil(totalContacts / perPage) || 1) : currentPage))) || isLoading}
                    onClick={() => {
                        if (nextCursor) {
                            setCursor(nextCursor);
                        } else {
                            setCursor(null);
                        }
                        setOffset(prev => prev + perPage);
                    }}
                >
                    {isLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                        <ChevronRight className="h-5 w-5" />
                    )}
                    <span className="sr-only">{t("common.next")}</span>
                </Button>

                {/* Go To Last */}
                <Button
                    variant="ghost"
                    size="sm"
                    className="text-[#444ce7] hover:text-[#444ce7] hover:bg-blue-50 font-normal pr-2 pl-1 ml-0"
                    disabled={currentPage >= (lastPage ?? (totalContacts !== undefined ? (Math.ceil(totalContacts / perPage) || 1) : 1)) || isLoading}
                    onClick={() => {
                        const finalPage = lastPage ?? (Math.ceil(totalContacts! / perPage) || 1);
                        setOffset((finalPage - 1) * perPage);
                        setCursor(null); // Reset cursor to force page param usage if supported
                    }}
                >
                    {t("pagination.go_to_last") || "Go To Last"}
                </Button>
            </div>

            <div className="flex items-center gap-3">
                {/* Page Size Selector */}
                {setLimit && (
                    <div className="flex items-center gap-2 mr-2">
                        <span className="text-gray-500 whitespace-nowrap text-xs hidden sm:inline-block">{t("pagination.rows_per_page") ?? "Rows per page"}</span>
                        <Select
                            value={String(limit ?? perPage)}
                            onValueChange={(val) => {
                                setLimit(Number(val));
                                setOffset(0);
                                setCursor(null);
                            }}
                        >
                            <SelectTrigger className="h-[32px] w-fit [&>svg]:!text-black [&>svg]:opacity-100">
                                <SelectValue placeholder={String(perPage)} />
                            </SelectTrigger>
                            <SelectContent side="top">
                                {[25, 50, 100, 200].map((size) => (
                                    <SelectItem className="cursor-pointer" key={size} value={String(size)}>
                                        {size}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                )}
                {/* RIGHT */}
                <div className="text-[#64748B] font-semibold text-xs lg:text-sm pr-1">
                    {isLoading ? (
                        <div className="flex items-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            {t("common.loading")}
                        </div>
                    ) : (
                        <>
                            {t("common.showing")} {showingFrom} - {showingTo}
                            {totalContacts !== undefined && ` ${t("common.of")} ${totalContacts}`}
                            {` ${t("common.results")}`}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

export default DataTableNewPagination;
