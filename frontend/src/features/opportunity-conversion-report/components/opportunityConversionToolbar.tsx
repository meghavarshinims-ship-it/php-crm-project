import React, { useState, useEffect, useRef } from "react";
import { CalendarIcon, Search, ChevronDown, FileDown, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { DateRange } from "react-day-picker";
import { format } from "date-fns";
import { TeamMemberMultiSelect } from "@/components/teamMultiselect";
import { SourceSelect } from "./sourceSelect";
import { listSources } from "../../../api/sourceApi";
import { getOpportunityConversionReport } from "../../../api/opportunityConversionApi";
import { toast } from "sonner";
import axios from "axios";
import { MultiSelectStatus } from "./statusOption";
import { listTeamMembers } from "@/features/calendar/api/list-team-members";

interface OpportunityConversionToolbarProps {
    onDataFetched: (data: any[]) => void;
    onSearchTriggered: (status: boolean) => void;
    tableData: any[];
}

const OpportunityConversionToolbar: React.FC<OpportunityConversionToolbarProps> = ({
    onDataFetched,
    onSearchTriggered,
}) => {

    /** -------------------------------
     *  FILTER STATES
     * -------------------------------- */
    const [dateRange, setDateRange] = useState<DateRange | undefined>({
        from: undefined,
        to: undefined,
    });

    const [ownerIds, setOwnerIds] = useState<number[]>([]);
    const [sources, setSources] = useState<any[]>([]);
    const [selectedSources, setSelectedSources] = useState<number[]>([]);
    const [status, setStatus] = useState<string[]>([]);

    /** -------------------------------
     *  UI STATES
     * -------------------------------- */
    const [loading, setLoading] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [filtersApplied, setFiltersApplied] = useState(false);
    const [exportMenuOpen, setExportMenuOpen] = useState(false);

    const menuRef = useRef<HTMLDivElement | null>(null);

    /** -------------------------------
     *  READY STATES (for auto-search)
     * -------------------------------- */
    const [datesReady, setDatesReady] = useState(false);
    const [ownersReady, setOwnersReady] = useState(false);
    const [sourcesReady, setSourcesReady] = useState(false);
    const [statusReady, setStatusReady] = useState(false);

    /** -------------------------------
     *  1️⃣ SET DEFAULT DATE RANGE (CURRENT MONTH)
     * -------------------------------- */
    useEffect(() => {
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0); // ✔ last date of month

    setDateRange({ from: firstDay, to: lastDay });
    setDatesReady(true);
}, []);

    /** -------------------------------
     *  2️⃣ FETCH TEAM MEMBERS & AUTO SELECT ALL
     * -------------------------------- */
    useEffect(() => {
        const fetchTeamMembers = async () => {
            try {
                const res = await listTeamMembers({ page: 1, limit: 500 });
                const members = res?.data || [];
                const allOwnerIds = members.map((m: any) => m.id);

                setOwnerIds(allOwnerIds);
                setOwnersReady(true);
            } catch (err) {
                console.error("❌ Failed to fetch team members:", err);
            }
        };
        fetchTeamMembers();
    }, []);

    /** -------------------------------
     *  3️⃣ FETCH SOURCES & AUTO SELECT ALL
     * -------------------------------- */
    useEffect(() => {
        const fetchSources = async () => {
            try {
                const res = await listSources();
                setSources(res || []);

                const allSourceIds = (res || []).map((s: any) => s.id);
                setSelectedSources(allSourceIds);

                setSourcesReady(true);
            } catch (error) {
                console.error("❌ Failed to fetch sources:", error);
            }
        };
        fetchSources();
    }, []);

    /** -------------------------------
     *  4️⃣ AUTO SELECT ALL STATUSES
     * -------------------------------- */
    useEffect(() => {
        const allStatuses = ["Converted","Not Converted"];
        setStatus(allStatuses);
        setStatusReady(true);
    }, []);

    /** -------------------------------
     *  5️⃣ AUTO-SEARCH WHEN ALL FILTERS ARE READY
     * -------------------------------- */
    useEffect(() => {
        if (datesReady && ownersReady && sourcesReady && statusReady) {
            handleSearch();
        }
    }, [datesReady, ownersReady, sourcesReady, statusReady]);

    /** -------------------------------
     *  SEARCH FUNCTION
     * -------------------------------- */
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
                ownerIds: ownerIds,
                sourceIds: selectedSources,
                status: status.join(","),
            };

            const result = await getOpportunityConversionReport(filters);
            onDataFetched(result);
        } catch (error) {
            console.error("❌ API Error:", error);
            toast.error("Failed to fetch opportunity conversion data.", { duration: 4000 });
        } finally {
            setLoading(false);
        }
    };

    /** -------------------------------
     *  CLEAR FILTERS
     * -------------------------------- */
    const handleClearFilters = () => {
        setDateRange({ from: undefined, to: undefined });
        setOwnerIds([]);
        setSelectedSources([]);
        setStatus([]);
        setFiltersApplied(false);
        onDataFetched([]);
        onSearchTriggered(false);
    };

    /** -------------------------------
     *  EXCEL EXPORT
     * -------------------------------- */
    const handleExport = async () => {
        if (!dateRange?.from || !dateRange?.to) {
            toast.warning("Please select a date range before exporting.", { duration: 3000 });
            return;
        }

        try {
            setExporting(true);
            toast.info("Preparing Excel file...", { duration: 3000 });

            const payload = {
                from: format(dateRange.from, "yyyy-MM-dd"),
                to: format(dateRange.to, "yyyy-MM-dd"),
                ownerIds,
                sourceIds: selectedSources,
                status,
                export: "excel",
            };

            const response = await axios.post("/reports/contact-conversion", payload, {
                responseType: "blob",
            });

            const blob = new Blob([response.data], {
                type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "Opportunity_Conversion_Report.xlsx";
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

    /** -------------------------------
     * CLOSE EXPORT MENU ON OUTSIDE CLICK
     * -------------------------------- */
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

    const hasActiveFilters =
        dateRange?.from || dateRange?.to || ownerIds.length > 0 || selectedSources.length > 0 || status;

    return (
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between w-full gap-4 bg-white mb-3">
            {/* Filters */}
            <div className="flex flex-col sm:flex-row flex-wrap gap-2 w-full lg:w-auto items-center">

                {/* 📅 DATE RANGE */}
                <Popover>
                    <PopoverTrigger asChild>
                        <Button
                            id="date"
                            variant="outline"
                            className="w-[250px] justify-start text-left text-[#62748e] font-normal text-sm gap-1 bg-white border-[#444ce7] h-[36px]"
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

                {/* 👤 TEAM MEMBERS */}
                <div className="w-[220px]">
                    <TeamMemberMultiSelect
                        value={ownerIds}
                        onValueChange={setOwnerIds}
                        placeholder="Select team members"
                    />
                </div>

                {/* 📊 SOURCE */}
                <div className="w-[220px]">
                    <SourceSelect
                        sources={sources}
                        value={selectedSources}
                        onChange={setSelectedSources}
                    />
                </div>

                {/* 🏷 STATUS */}
                <MultiSelectStatus value={status} onChange={setStatus} />

                {/* 🔎 SEARCH + CLEAR */}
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

            {/* 📤 EXPORT */}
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

export default OpportunityConversionToolbar;
