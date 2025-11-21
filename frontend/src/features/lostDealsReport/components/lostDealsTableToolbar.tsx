import React, { useState, useEffect, useRef } from "react";
import { CalendarIcon, Search, ChevronDown, FileDown, XCircle } from "lucide-react";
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
import { SourceSelect } from "./sourceSelect";
import { listSources } from "../../../api/sourceApi";
import { getLostDealsReport } from "../../../api/lostDealsApi";
import { toast } from "sonner";
import axios from "axios";
import { listTeamMembers } from "@/features/calendar/api/list-team-members";

interface LostDealsTableToolbarProps {
    onDataFetched: (data: any[]) => void;
    onSearchTriggered: (status: boolean) => void;
    tableData: any[];
}

const LostDealsTableToolbar: React.FC<LostDealsTableToolbarProps> = ({
    onDataFetched,
    onSearchTriggered,
}) => {
    const [dateRange, setDateRange] = useState<DateRange | undefined>({
        from: undefined,
        to: undefined,
    });
    const [ownerIds, setOwnerIds] = useState<number[]>([]);
    const [sourceIds, setSourceIds] = useState<number[]>([]);
    const [sources, setSources] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [exporting, setExporting] = useState(false); // 🔹 new state for Export
    const [filtersApplied, setFiltersApplied] = useState(false);
    const [exportMenuOpen, setExportMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement | null>(null);
    const [initialLoaded, setInitialLoaded] = useState(false);

    // ✅ Fetch Sources
    useEffect(() => {
        const fetchSources = async () => {
            try {
                const res = await listSources();
                setSources(res || []);
            } catch (error) {
                console.error("❌ Failed to fetch sources:", error);
            }
        };
        fetchSources();
    }, []);

    // ✅ Handle Search
    // ✅ Search
    const handleSearch = async () => {
        if (!dateRange?.from || !dateRange?.to) {
            toast.warning("Please select a date range before searching.", { duration: 3000 });
            return;
        }

        try {
            setLoading(true); // 🔹 only affects the Search button
            setFiltersApplied(true);
            onSearchTriggered(true);

            const filters = {
                from: format(dateRange.from, "yyyy-MM-dd"),
                to: format(dateRange.to, "yyyy-MM-dd"),
                ownerIds: ownerIds.length > 0 ? ownerIds : undefined,
                sourceIds: sourceIds.length > 0 ? sourceIds : undefined,
            };

            const result = await getLostDealsReport(filters);
            console.log("✅ Lost Deals API Response:", result);
            onDataFetched(result);
        } catch (error) {
            console.error("❌ API Error:", error);
            toast.error("Failed to fetch data. Please try again.", { duration: 4000 });
        } finally {
            setLoading(false);
        }
    };

    // ✅ Clear Filters
    const handleClearFilters = () => {
        setDateRange({ from: undefined, to: undefined });
        setOwnerIds([]);
        setSourceIds([]);
        setFiltersApplied(false);
        onDataFetched([]);
        onSearchTriggered(false);
    };

    // ✅ Backend Excel Export
    // ✅ Export
    const handleExport = async () => {
        if (!dateRange?.from || !dateRange?.to) {
            toast.warning("Please select a date range before exporting.", { duration: 3000 });
            return;
        }

        try {
            setExporting(true); // 🔹 new state used for export only
            toast.info("Preparing Excel file...", { duration: 3000 });

            const payload = {
                from: format(dateRange.from, "yyyy-MM-dd"),
                to: format(dateRange.to, "yyyy-MM-dd"),
                ownerIds: ownerIds.length > 0 ? ownerIds : undefined,
                sourceIds: sourceIds.length > 0 ? sourceIds : undefined,
                export: "excel",
            };

            const response = await axios.post("/reports/lost-opportunities", payload, {
                responseType: "blob",
            });

            const blob = new Blob([response.data], {
                type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "Lost_Deals_Report.xlsx";
            link.click();
            window.URL.revokeObjectURL(url);

            toast.success("Excel downloaded successfully!", { duration: 3000 });
        } catch (error) {
            console.error("❌ Excel Export Error:", error);
            toast.error("Failed to export Excel. Please try again.", { duration: 4000 });
        } finally {
            setExporting(false); // 🔹 reset
            setExportMenuOpen(false);
        }
    };

    // ✅ Close Export Dropdown on outside click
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

    useEffect(() => {
        const loadDefaults = async () => {
            // 1️⃣ Set current month
            const today = new Date();
            const first = new Date(today.getFullYear(), today.getMonth(), 1);
            const last = new Date(today.getFullYear(), today.getMonth() + 1, 0);
            setDateRange({ from: first, to: last });

            // 2️⃣ Load Team Members → auto-select all
            try {
                const res = await listTeamMembers({ page: 1, limit: 500 });
                const members = res?.data || [];
                setOwnerIds(members.map((m: any) => m.id));
            } catch (err) {
                console.error("❌ Error loading team members:", err);
            }

            // 3️⃣ Load Sources → auto-select all ⭐ FIXED HERE
            try {
                const res = await listSources();
                setSources(res || []);
                setSourceIds(res.map((s: any) => s.id));   // ⭐ ADDED LINE
            } catch (error) {
                console.error("❌ Failed to fetch sources:", error);
            }

            // 4️⃣ Ready
            setInitialLoaded(true);
        };

        loadDefaults();
    }, []);

    // ⭐⭐⭐ AUTO SEARCH WHEN DEFAULTS ARE LOADED ⭐⭐⭐
    useEffect(() => {
        if (!initialLoaded) return;
        handleSearch();
    }, [initialLoaded]);

    const hasActiveFilters =
        dateRange?.from || dateRange?.to || ownerIds.length > 0 || sourceIds.length > 0;

    return (
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between w-full gap-4 bg-white mb-3">
            <div className="flex flex-col sm:flex-row flex-wrap gap-2 w-full lg:w-auto items-center">
                {/* 📅 Date Range */}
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

                {/* 👤 Owner */}
                <div className="w-[220px]">
                    <div className="w-[220px]">
                        <TeamMemberMultiSelect
                            value={ownerIds}
                            onValueChange={setOwnerIds}
                            placeholder="Select team members"
                        />
                    </div>
                </div>

                {/* 📊 Source */}
                <div className="w-[220px]">
                    <SourceSelect
                        sources={sources}
                        value={sourceIds}
                        onChange={(vals) => setSourceIds(vals)}
                    />
                </div>

                {/* 🔎 Buttons */}
                <div className="flex items-center gap-2">
                    {/* 🔍 Search Button */}
                    <Button
                        className="h-[36px] flex items-center gap-2 bg-blue-600 text-white hover:bg-blue-700"
                        onClick={handleSearch}
                        disabled={loading || exporting} // 🔹 prevent both actions at once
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

            {/* 📤 Export */}
            <div className="relative w-full sm:w-auto flex justify-end" ref={menuRef}>
                {/* 📤 Export Button */}
                <Button
                    variant="outline"
                    className="flex items-center gap-2 h-[36px] text-sm relative z-10"
                    onClick={() => setExportMenuOpen((prev) => !prev)}
                    disabled={exporting || loading} // 🔹 prevent clicks while working
                >
                    <FileDown className="w-4 h-4" />
                    {exporting ? "Exporting..." : "Export"} {/* 🔹 updated text */}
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

export default LostDealsTableToolbar;
