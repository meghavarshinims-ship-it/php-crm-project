import { ChevronLeft, ChevronRight } from "lucide-react";

type PaginationProps = {
  page: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
};

export default function Pagination({
  page,
  total,
  pageSize,
  onPageChange,
}: PaginationProps) {
  const numPages = Math.ceil(total / pageSize);
  //if (numPages <= 1) return null;

  const getPageNumbers = () => {
    const maxVisible = 5; // ✅ show max 5 pages at a time
    const range: (number | string)[] = [];

    let start = Math.max(1, page - Math.floor(maxVisible / 2));
    let end = start + maxVisible - 1;

    if (end > numPages) {
      end = numPages;
      start = Math.max(1, end - maxVisible + 1);
    }

    // Always show first page
    if (start > 1) {
      range.push(1);
      if (start > 2) range.push("..."); // show ellipsis only if gap > 1
    }

    for (let i = start; i <= end; i++) {
      range.push(i);
    }

    // Always show last page
    if (end < numPages) {
      if (end < numPages - 1) range.push("...");
      range.push(numPages);
    }

    return range;
  };

  return (
    <div className="mt-3 flex items-center  justify-center sm:justify-between flex-wrap gap-4">
      <div className="flex items-center gap-2">
        {/* Previous Button */}
        <button
          className={`flex items-center gap-1 rounded px-3 py-2 text-gray-400 ${
            page === 1 ? "" : "hover:text-[#5f3cff]"
          }`}
          disabled={page === 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft size={16} /> Previous
        </button>

        {/* Page Numbers */}
        {getPageNumbers().map((p, idx) =>
          p === "..." ? (
            <span key={`ellipsis-${idx}`} className="px-2">
              ...
            </span>
          ) : (
            <button
              key={p}
              onClick={() => onPageChange(p as number)}
              className={`rounded px-3 py-2 font-semibold ${
                page === p
                  ? "bg-[#5f3cff] text-white"
                  : "bg-gray-100 hover:bg-gray-200"
              }`}
            >
              {p}
            </button>
          )
        )}

        {/* Next Button */}
        <button
          className={`flex items-center gap-1 rounded px-3 py-2 text-gray-400 ${
            page === numPages ? "" : "hover:text-[#5f3cff]"
          }`}
          disabled={page === numPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next <ChevronRight size={16} />
        </button>
      </div>

      {/* Result Info */}
      <div className="text-sm font-medium text-gray-500">
        {`Showing ${(page - 1) * pageSize + 1} - ${Math.min(
          page * pageSize,
          total
        )} of ${total} results`}
      </div>
    </div>
  );
}
