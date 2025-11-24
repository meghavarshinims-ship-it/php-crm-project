import React, { useState, useEffect, useRef } from "react";
import { CalendarIcon, ChevronDown, FileDown, Search, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Popover,
    PopoverTrigger,
    PopoverContent,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { DateRange } from "react-day-picker";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { getLeadConversionReport } from "../../../api/leadConversionApi";
import { TeamMemberMultiSelect } from "@/components/teamMultiselect";
import { SourceSelect } from "./sourceSelect";
import { listSources } from "../../../api/sourceApi";
import { toast } from "sonner";
import axios from "axios";
import { listTeamMembers } from "@/features/calendar/api/list-team-members";

interface LeadConversionToolbarProps {
    onDataFetched: (data: any[], total: number, lastPage: number) => void;
    onSearchTriggered: (status: boolean) => void;
    page: number;       // ⭐ PAGINATION
    perPage: number;    // ⭐ PAGINATION
}

const LeadConversionToolbar: React.FC<LeadConversionToolbarProps> = ({
    onDataFetched,
    onSearchTriggered,
    page,
    perPage,
}) => {

    const [dateRange, setDateRange] = useState<DateRange | undefined>({
        from: undefined,
        to: undefined,
    });

    const [ownerIds, setOwnerIds] = useState<number[]>([]);
    const [sourceIds, setSourceIds] = useState<number[]>([]);
    const [sources, setSources] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [filtersApplied, setFiltersApplied] = useState(false);
    const [exportMenuOpen, setExportMenuOpen] = useState(false);
    const [initialLoaded, setInitialLoaded] = useState(false);

    const menuRef = useRef<HTMLDivElement | null>(null);

    // ⭐ Load defaults (current month, all owners, all sources)
    useEffect(() => {
        const loadDefaults = async () => {
            const from = startOfMonth(new Date());
            const to = endOfMonth(new Date());
            setDateRange({ from, to });

            try {
                const res = await listTeamMembers({ page: 1, limit: 500 });
                const members = res?.data || [];
                setOwnerIds(members.map((m: any) => m.id));
            } catch {}

            try {
                const res = await listSources();
                setSources(res || []);
                setSourceIds(res.map((s: any) => s.id));
            } catch {}

            setInitialLoaded(true);
        };

        loadDefaults();
    }, []);

    // ⭐ Auto search after defaults load
    useEffect(() => {
        if (initialLoaded) {
            handleSearch();
        }
    }, [initialLoaded]);

    const handleSearch = async () => {
        if (!dateRange?.from || !dateRange?.to) {
            toast.warning("Please select a date range.", { duration: 2000 });
            return;
        }

        try {
            setLoading(true);
            setFiltersApplied(true);
            onSearchTriggered(true);

            // ⭐ INCLUDE PAGINATION
            const filters = {
                from: format(dateRange.from, "yyyy-MM-dd"),
                to: format(dateRange.to, "yyyy-MM-dd"),
                ownerIds: ownerIds.length ? ownerIds : undefined,
                sourceIds: sourceIds.length ? sourceIds : undefined,
                page,
                limit: perPage,
            };

            const res = await getLeadConversionReport(filters);

            // ⭐ Expect API: { data, total, lastPage }
            onDataFetched(res.data ||[], res.total ||0, res.lastPage ||1);

            toast.success("Data fetched successfully!", { duration: 1000 });

        } catch (error) {
            toast.error("Failed to fetch data.", { duration: 1000 });
        } finally {
            setLoading(false);
        }
    };

    // ⭐ Clear filters
    const handleClearFilters = () => {
        setDateRange({ from: undefined, to: undefined });
        setOwnerIds([]);
        setSourceIds([]);
        setFiltersApplied(false);

        // ⭐ MUST SEND 3 VALUES
        onDataFetched([], 0, 1);

        onSearchTriggered(false);
    };

    // ⭐ Export Excel
    const handleExport = async () => {
        if (!dateRange?.from || !dateRange?.to) {
            toast.warning("Please select a date range before exporting.", { duration: 2000 });
            return;
        }

        try {
            setExporting(true);

            const payload = {
                from: format(dateRange.from, "yyyy-MM-dd"),
                to: format(dateRange.to, "yyyy-MM-dd"),
                ownerIds: ownerIds.length ? ownerIds : undefined,
                sourceIds: sourceIds.length ? sourceIds : undefined,
                export: "excel",
            };

            const response = await axios.post("/reports/contacts-opportunities", payload, {
                responseType: "blob",
            });

            const blob = new Blob([response.data], {
                type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            });

            const link = document.createElement("a");
            link.href = window.URL.createObjectURL(blob);
            link.download = "Lead_Conversion_Report.xlsx";
            link.click();

            toast.success("Excel downloaded!", { duration: 2000 });

        } catch {
            toast.error("Failed to export.", { duration: 2000 });
        } finally {
            setExporting(false);
            setExportMenuOpen(false);
        }
    };

    return (
        <div className="flex flex-col lg:flex-row justify-between gap-4 bg-white mb-3">
            {/* LEFT FILTERS */}
            <div className="flex flex-col sm:flex-row flex-wrap gap-2 items-center">
                
                {/* DATE RANGE */}
                <Popover>
                    <PopoverTrigger asChild>
                        <Button variant="outline" className="w-[240px] justify-start">
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {dateRange?.from
                                ? `${format(dateRange.from, "dd MMM yyyy")} - ${format(
                                      dateRange.to!,
                                      "dd MMM yyyy"
                                  )}`
                                : "Select date range"}
                        </Button>
                    </PopoverTrigger>

                    <PopoverContent className="w-auto p-2" align="start">
                        <Calendar
                            mode="range"
                            numberOfMonths={2}
                            selected={dateRange}
                            onSelect={setDateRange}
                        />
                    </PopoverContent>
                </Popover>

                {/* TEAM */}
                <div className="w-[220px]">
                    <TeamMemberMultiSelect value={ownerIds} onValueChange={setOwnerIds} />
                </div>

                {/* SOURCE */}
                <div className="w-[220px]">
                    <SourceSelect sources={sources} value={sourceIds} onChange={setSourceIds} />
                </div>

                {/* SEARCH & CLEAR */}
                <div className="flex gap-2">
                    <Button onClick={handleSearch} disabled={loading}>
                        <Search className="w-4 h-4" />
                        {loading ? "Searching..." : "Search"}
                    </Button>

                    {filtersApplied && (
                        <Button variant="outline" onClick={handleClearFilters}>
                            <XCircle className="w-4 h-4" /> Clear
                        </Button>
                    )}
                </div>
            </div>

            {/* EXPORT */}
            <div className="relative" ref={menuRef}>
                <Button
                    variant="outline"
                    onClick={() => setExportMenuOpen((prev) => !prev)}
                    disabled={exporting}
                >
                    <FileDown className="w-4 h-4" /> Export
                    <ChevronDown className="w-4 h-4 ml-1" />
                </Button>

                {exportMenuOpen && (
                    <div className="absolute right-0 top-full bg-white border rounded-lg shadow-lg w-36 py-1">
                        <div
                            className="px-4 py-2 cursor-pointer hover:bg-gray-50"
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

export default LeadConversionToolbar;