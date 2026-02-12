import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { useTranslation } from "react-i18next";

type PaginationProps = {
    page: number;
    total: number;
    pageSize: number;
    lastSize: number;
    onPageChange: (page: number) => void;
    onPageSizeChange?: (pageSize: number) => void;
    pageSizeOptions?: number[];
};

export default function Pagination({
    page,
    total,
    pageSize,
    lastSize,
    onPageChange,
    onPageSizeChange,
    pageSizeOptions = [10, 20, 50, 100],
}: PaginationProps) {


    const totalResults = total;
    const lastPage = lastSize;
    const perPage = pageSize;
    const { t } = useTranslation();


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


    const canPrev = page > 1;
    const canNext = page < lastPage;


    return (
        <div className="flex flex-wrap items-center justify-center sm:justify-between px-2 py-3 text-sm gap-2 sm:gap-0">
            <div className="flex items-center space-x-2">
                {/* Previous */}
                <Button
                    variant="ghost"
                    size="sm"
                    disabled={!canPrev}
                    onClick={() => {
                        if (canPrev) onPageChange(page - 1);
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
                                    if (p !== page) onPageChange(p);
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
                    disabled={!canNext}
                    onClick={() => {
                        if (canNext) onPageChange(page + 1);
                    }}
                    className="hover:text-[var(--crm-btn-color)]/70 disabled:text-gray-500 h-[40px]"
                >
                    {t("pagination.next")} <ChevronRight className="text-[var(--crm-btn-color)]" />
                </Button>


            </div>

            {/* Right: showing count or loading */}
            <div className="flex items-center gap-4 text-[#64748B] font-semibold">
                {onPageSizeChange && (
                    <div className="flex items-center gap-2">
                        <span className="text-gray-500 whitespace-nowrap text-xs hidden sm:inline-block">
                            {t("pagination.rows_per_page") ?? "Rows per page"}
                        </span>
                        <Select
                            value={String(pageSize)}
                            onValueChange={(val) => onPageSizeChange(Number(val))}
                        >
                            <SelectTrigger className="h-8 w-[70px]">
                                <SelectValue placeholder={String(pageSize)} />
                            </SelectTrigger>
                            <SelectContent>
                                {pageSizeOptions.map((size) => (
                                    <SelectItem key={size} value={String(size)}>
                                        {size}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                )}

                <div>
                    {totalResults > 0 ? (
                        <>
                            {t("pagination.showing")} {(page - 1) * perPage + 1} -{" "}
                            {Math.min(page * perPage, totalResults)} of {totalResults}  {t("pagination.results")}
                        </>
                    ) : (
                        t("pagination.no_results")
                    )}
                </div>
            </div>
        </div>
    );
}
