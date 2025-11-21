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
import { TeamMemberMultiSelect } from "@/components/teamMultiselect";
import { getSalesPerformanceReport } from "@/api/salesMonthReportApi";
import { toast } from "sonner";
import { listTeamMembers } from "@/features/calendar/api/list-team-members";

interface SalesMonthToolbarProps {
    onDataFetched: (data: any[]) => void;
    onSearchTriggered: (status: boolean) => void;
    tableData: any[];
}

const SalesMonthToolbar: React.FC<SalesMonthToolbarProps> = ({
    onDataFetched,
    onSearchTriggered,
}) => {
    const [loading, setLoading] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [filtersApplied, setFiltersApplied] = useState(false);
    const [dateRange, setDateRange] = useState<DateRange | undefined>({
        from: undefined,
        to: undefined,
    });

    // ✅ Changed from single value to array (like OpportunityConversionToolbar)
    const [ownerIds, setOwnerIds] = useState<number[]>([]);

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

    const [initialLoaded, setInitialLoaded] = useState(false);

useEffect(() => {
    const loadDefaults = async () => {
        // 1️⃣ Set Current Month
        const today = new Date();
        const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
        const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        setDateRange({ from: firstDay, to: lastDay });

        // 2️⃣ Load Team Members → Auto-select all
        try {
            const res = await listTeamMembers({ page: 1, limit: 500 });
            const members = res?.data || [];
            setOwnerIds(members.map((m: any) => m.id));
        } catch (err) {
            console.error("Error loading members:", err);
        }

        // 3️⃣ Mark data ready → Trigger auto-search
        setInitialLoaded(true);
    };

    loadDefaults();
}, []);

// ⭐⭐⭐ AUTO-SEARCH AFTER DEFAULTS LOADED ⭐⭐⭐
useEffect(() => {
    if (!initialLoaded) return;

    handleSearch(); // Auto-trigger search
}, [initialLoaded]);


    // ✅ Handle search
    const handleSearch = async () => {
        if (!dateRange?.from || !dateRange?.to) {
            toast.warning("Please select a date range before searching.", { duration: 3000 });
            return;
        }

        try {
            setLoading(true);
            setFiltersApplied(true);
            onSearchTriggered(true);

            const filters = {
                from: format(dateRange.from, "yyyy-MM-dd"),
                to: format(dateRange.to, "yyyy-MM-dd"),
                ownerIds: ownerIds.length > 0 ? ownerIds : undefined,
            };

            const result = await getSalesPerformanceReport(filters);
            onDataFetched(result);
        } catch (error) {
            console.error("❌ API Error:", error);
            toast.error("Failed to fetch sales performance data.", { duration: 4000 });
        } finally {
            setLoading(false);
        }
    };

    // ✅ Clear filters
    const handleClearFilters = () => {
        setDateRange({ from: undefined, to: undefined });
        setOwnerIds([]);
        setFiltersApplied(false);
        onDataFetched([]);
        onSearchTriggered(false);
        toast.info("Filters cleared.", { duration: 2500 });
    };

    // ✅ Handle export (call API instead of local XLSX)
    const handleExport = async () => {
        if (!dateRange?.from || !dateRange?.to) {
            toast.warning("Please select a date range before exporting.", { duration: 3000 });
            return;
        }

        try {
            setExporting(true);
            toast.info("Preparing Excel file...", { duration: 3000 });

            const filters = {
                from: format(dateRange.from, "yyyy-MM-dd"),
                to: format(dateRange.to, "yyyy-MM-dd"),
                ownerIds: ownerIds.length > 0 ? ownerIds : undefined,
                exportType: "excel" as const,
            };

            const blobData = await getSalesPerformanceReport(filters);

            const blob = new Blob([blobData], {
                type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            });

            const url = window.URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "Sales_Performance_Report.xlsx";
            link.click();
            window.URL.revokeObjectURL(url);

            toast.success("Excel downloaded successfully!", { duration: 3000 });
        } catch (error) {
            console.error("❌ Excel Export Error:", error);
            toast.error("Failed to export Excel.", { duration: 4000 });
        } finally {
            setExporting(false);
            setExportMenuOpen(false);
        }
    };

    const hasActiveFilters =
        dateRange?.from || dateRange?.to || ownerIds.length > 0;

    return (
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between w-full gap-4 bg-white mb-3">
            <div className="flex flex-col sm:flex-row flex-wrap gap-2 w-full lg:w-auto items-center">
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

                {/* 👤 Team Member Dropdown (same as OpportunityConversionToolbar) */}
                <div className="w-[220px]">
                     <TeamMemberMultiSelect className=""
                                            value={ownerIds}
                                            onValueChange={setOwnerIds}
                                            placeholder="Select team members"
                                        />
                    
                </div>

                {/* 🔎 Search + Clear Buttons */}
                <div className="flex items-center gap-2">
                    <Button
                        className="h-[36px] flex items-center gap-2 bg-blue-600 text-white hover:bg-blue-700"
                        onClick={handleSearch}
                        disabled={loading || exporting}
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
            </div>

            {/* 📤 Export Dropdown */}
            <div className="relative w-full sm:w-auto flex justify-end" ref={menuRef}>
                <Button
                    variant="outline"
                    className="flex items-center gap-2 h-[36px] text-sm relative z-10"
                    onClick={() => setExportMenuOpen((prev) => !prev)}
                    disabled={loading || exporting}
                >
                    <FileDown className="w-4 h-4" />
                    {exporting ? "Exporting..." : "Export"}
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
    );
};

export default SalesMonthToolbar;
