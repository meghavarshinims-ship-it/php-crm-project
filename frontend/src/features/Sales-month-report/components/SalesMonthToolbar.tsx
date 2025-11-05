import React, { useState, useRef, useEffect } from "react";
import { CalendarIcon, ChevronDown, FileDown, Search, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Popover,
    PopoverTrigger,
    PopoverContent,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { DateRange } from "react-day-picker";
import { format } from "date-fns";
import { TeamMemberSearch } from "@/components/searchable-dropdowns/team-member-search";
import { getSalesPerformanceReport } from "@/api/salesMonthReportApi";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

interface SalesMonthToolbarProps {
    onDataFetched: (data: any[]) => void;
    onSearchTriggered: (status: boolean) => void; // ✅ added for table msg
    tableData: any[];
}

const SalesMonthToolbar: React.FC<SalesMonthToolbarProps> = ({
    onDataFetched,
    onSearchTriggered,
    tableData,
}) => {
    const [loading, setLoading] = useState(false);
    const [filtersApplied, setFiltersApplied] = useState(false);
    const [dateRange, setDateRange] = useState<DateRange | undefined>({
        from: undefined,
        to: undefined,
    });

    const [formData, setFormData] = useState({
        ownerIds: [] as number[],
    });

    const [exportMenuOpen, setExportMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement | null>(null);

    // ✅ Close export dropdown on outside click
    useEffect(() => {
        if (!exportMenuOpen) return;
        const handler = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setExportMenuOpen(false);
            }
        };
        window.addEventListener("mousedown", handler);
        return () => window.removeEventListener("mousedown", handler);
    }, [exportMenuOpen]);

    // ✅ Handle Excel export
    const handleExport = () => {
        try {
            if (!tableData || tableData.length === 0) {
                toast.warning("No data to export.", { duration: 3000 });
                return;
            }

            const worksheet = XLSX.utils.json_to_sheet(tableData);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Sales Performance");

            const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
            const blob = new Blob([excelBuffer], {
                type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            });

            saveAs(blob, "Sales_Performance_Report.xlsx");
            toast.success("Excel exported successfully!", { duration: 3000 });
        } catch (error) {
            console.error("❌ Excel Export Error:", error);
            toast.error("Failed to export Excel. Please try again.", { duration: 4000 });
        } finally {
            setExportMenuOpen(false);
        }
    };

    // ✅ Search handler
    const handleSearch = async () => {
        if (!dateRange?.from || !dateRange?.to) {
            toast.warning("Please select a date range before searching.", { duration: 3000 });
            return;
        }

        try {
            setLoading(true);
            setFiltersApplied(true);
            onSearchTriggered(true); // ✅ mark that search started

            const filters = {
                from: format(dateRange.from, "yyyy-MM-dd"),
                to: format(dateRange.to, "yyyy-MM-dd"),
                ownerIds: formData.ownerIds.length ? formData.ownerIds : [],
            };

            const result = await getSalesPerformanceReport(filters);
            console.log("✅ Sales Performance API Response:", result);
            onDataFetched(result);
        } catch (error) {
            console.error("❌ API Error:", error);
            toast.error("Failed to fetch sales performance data. Please try again.", {
                duration: 4000,
            });
        } finally {
            setLoading(false);
        }
    };

    // ✅ Clear filters
    const handleClearFilters = () => {
        setDateRange({ from: undefined, to: undefined });
        setFormData({ ownerIds: [] });
        setFiltersApplied(false);
        onDataFetched([]); // clear table
        onSearchTriggered(false); // ✅ reset message
        toast.info("Filters cleared.", { duration: 2500 });
    };

    const hasActiveFilters =
        dateRange?.from || dateRange?.to || formData.ownerIds.length > 0;

    return (
        <div className="flex w-full gap-4 bg-white mb-3">
            <div className="flex flex-wrap gap-2 w-full items-center">
                {/* 📅 Date Range Picker */}
                <Popover>
                    <PopoverTrigger asChild>
                        <Button
                            id="date"
                            variant="outline"
                            className="w-[240px] justify-start text-left text-[#62748e] font-normal text-sm gap-1 bg-white border-[#444ce7] h-[36px]"
                        >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {dateRange?.from ? (
                                dateRange.to ? (
                                    <>
                                        {format(dateRange.from, "dd MMM yyyy")} -{" "}
                                        {format(dateRange.to, "dd MMM yyyy")}
                                    </>
                                ) : (
                                    format(dateRange.from, "dd MMM yyyy")
                                )
                            ) : (
                                <span>Select date range</span>
                            )}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-2" align="start">
                        <Calendar
                            mode="range"
                            numberOfMonths={2}
                            selected={dateRange}
                            onSelect={setDateRange}
                            initialFocus
                        />
                    </PopoverContent>
                </Popover>

                {/* 👤 Owner Dropdown */}
                <div className="w-[220px]">
                    <TeamMemberSearch
                        value={formData.ownerIds}
                        onValueChange={(value) =>
                            setFormData((prev) => ({
                                ...prev,
                                ownerIds: Array.isArray(value)
                                    ? value.map((v) => Number(v))
                                    : [Number(value)],
                            }))
                        }
                        hideLabel={true}
                    />
                </div>

                {/* 🔎 Search + Clear Buttons */}
                <div className="flex items-center gap-2">
                    <Button
                        className="h-[36px] flex items-center gap-2 bg-blue-600 text-white hover:bg-blue-700"
                        onClick={handleSearch}
                        disabled={loading}
                    >
                        <Search className="w-4 h-4" />
                        {loading ? "Searching..." : "Search"}
                    </Button>

                    {hasActiveFilters && filtersApplied && (
                        <Button
                            variant="outline"
                            className="h-[36px] flex items-center gap-2 text-gray-700 border-gray-300"
                            onClick={handleClearFilters}
                        >
                            <XCircle className="w-4 h-4 text-gray-600" />
                            Clear
                        </Button>
                    )}
                </div>

                {/* 📤 Export Dropdown */}
                <div className="relative w-full sm:w-auto flex justify-end ml-auto" ref={menuRef}>
                    <Button
                        variant="outline"
                        className="flex items-center gap-2 h-[36px] text-sm relative z-10"
                        onClick={() => setExportMenuOpen((prev) => !prev)}
                    >
                        <FileDown className="w-4 h-4" />
                        Export
                        <ChevronDown className="w-4 h-4 ml-1" />
                    </Button>

                    {exportMenuOpen && (
                        <div className="absolute right-0 top-[calc(100%+6px)] z-20 bg-white rounded-lg shadow-lg border border-gray-100 w-36 py-1">
                            <div
                                className="px-4 py-2 text-sm text-gray-800 cursor-pointer hover:bg-gray-50 transition"
                                onClick={handleExport}
                            >
                                Excel
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SalesMonthToolbar;
