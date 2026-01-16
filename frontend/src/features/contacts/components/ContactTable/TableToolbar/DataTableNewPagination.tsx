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
    setOffset: React.Dispatch<React.SetStateAction<number>>;
    meta?: {
        per_page: number;
        next_cursor: string | null;
        prev_cursor: string | null;
        total_contacts?: number;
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
    const totalContacts = meta?.total_contacts;

    // ✅ DERIVED page number (fix)
    const currentPage = Math.floor(offset / perPage) + 1;

    // Keep react-table single page
    useEffect(() => {
        table.setPageIndex(0);
    }, [cursor, table]);

    const showingFrom = offset + 1;
    const showingTo = offset + table.getRowModel().rows.length;

    return (
        <div className="flex flex-col md:flex-row items-center justify-between pr-2 md:pr-4 py-3 text-sm gap-2">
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
                    }}
                >
                    {isLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                        <ChevronLeft className="h-4 w-4 mr-2" />
                    )}
                    {t("common.previous")}
                </Button>

                {/* Page Indicator */}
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
                            <SelectTrigger className="h-[32px] w-[70px]">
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
                <div className="text-[#64748B] font-semibold">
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
