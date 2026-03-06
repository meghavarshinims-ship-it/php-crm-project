import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from 'react-i18next';

export interface CursorPaginationMeta {
  pagination: {
    next_cursor: number | null;
    has_more: boolean;
  };
}

interface Props<TData = any> {
  // Current cursor state
  cursor: number | null;
  setCursor: (cursor: number | null) => void;

  // Functions to fetch data
  fetchPage: (cursor: number | null) => Promise<{ data: TData[]; meta: CursorPaginationMeta }>;

  // Optional callback for data
  onPageData?: (rows: TData[]) => void;

  // Module key for query keys
  moduleKey?: string;

  // Loading state
  isLoading?: boolean;
}

export function DataTableCursorPagination<TData = any>({
  cursor,
  setCursor,
  fetchPage,
  onPageData,
  moduleKey = "datatable-cursor",
  isLoading = false,
}: Props<TData>) {
  const [cursorHistory, setCursorHistory] = useState<(number | null)[]>([null]);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Fetch current page data
  const pageQuery: any = useQuery({
    queryKey: [moduleKey, "cursor-page", cursor],
    queryFn: () => fetchPage(cursor),
    staleTime: 1000 * 30,
    refetchOnWindowFocus: false,
    enabled: true,
  });

  useEffect(() => {
    if (pageQuery.data && onPageData) {
      onPageData(pageQuery.data.data);
    }
  }, [pageQuery.data, onPageData]);

  const handleNext = () => {
    if (pageQuery.data?.meta.pagination.has_more && pageQuery.data?.meta.pagination.next_cursor) {
      const nextCursor = pageQuery.data.meta.pagination.next_cursor;
      setCursor(nextCursor);

      // Add to history if not already there
      setCursorHistory(prev => {
        const newHistory = [...prev];
        if (currentIndex >= newHistory.length - 1) {
          newHistory.push(nextCursor);
          setCurrentIndex(newHistory.length - 1);
        } else {
          setCurrentIndex(currentIndex + 1);
        }
        return newHistory;
      });
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      const prevIndex = currentIndex - 1;
      const prevCursor = cursorHistory[prevIndex];
      setCursor(prevCursor);
      setCurrentIndex(prevIndex);
    }
  };

  const canPrev = currentIndex > 0;
  const canNext = pageQuery.data?.meta.pagination.has_more || false;
  const isFetching = pageQuery.isFetching || isLoading;
  const page = currentIndex + 1;
  const totalResults = pageQuery.data?.meta.total ?? 0;
  const { t } = useTranslation()


  return (
    <div className="flex flex-col md:flex-row items-center justify-between pr-2 md:pr-4 py-3 text-sm gap-2">
      <div className="flex items-center space-x-2">
        {/* Previous */}
        <Button
          variant="ghost"
          size="sm"
          disabled={!canPrev || isFetching}
          onClick={handlePrev}
          className="hover:text-[var(--crm-btn-color)]/70 disabled:text-gray-500 h-[40px]"
        >
          <ChevronLeft className="text-[var(--crm-btn-color)]" /> {t('common.previous')}
        </Button>

        {/* Current page indicator */}
        <div className="flex items-center justify-center w-[40px] h-[36px] rounded transition-all duration-200 bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)]">
          {currentIndex + 1}
        </div>

        {/* Next */}
        <Button
          variant="ghost"
          size="sm"
          disabled={!canNext || isFetching}
          onClick={handleNext}
          className="hover:text-[var(--crm-btn-color)]/70 disabled:text-gray-500 h-[40px]"
        >
          {isFetching ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {t('common.loading')}
            </>
          ) : (
            <>
              {t('common.next')} <ChevronRight className="text-[var(--crm-btn-color)]" />
            </>
          )}
        </Button>
      </div>

      {/* Right: showing count or loading */}
      <div className="text-[#64748B] font-semibold text-xs lg:text-sm pr-1">
        {pageQuery.isLoading ? (
          t('common.loading')
        ) : pageQuery.data ? (
          <>
            {t('common.showing')} {(page - 1) * 10 + 1} -{" "}
            {Math.min(page * 10, totalResults)} of {totalResults}   {t('common.result')}
          </>
        ) : (
          "No data"
        )}
      </div>
    </div>
  );
}

export default DataTableCursorPagination;