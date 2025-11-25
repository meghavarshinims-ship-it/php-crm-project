import React, { useState, useEffect } from "react";
import { CalendarIcon, Search, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { DateRange } from "react-day-picker";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { getLeadConversionReport } from "../../../api/leadConversionApi";
import { TeamMemberMultiSelect } from "@/components/teamMultiselect";
import { SourceSelect } from "./sourceSelect";
import { listSources } from "../../../api/sourceApi";
import { toast } from "sonner";
import { listTeamMembers } from "@/features/calendar/api/list-team-members";

interface LeadConversionToolbarProps {
    onDataFetched: (rows: any[], total: number, lastPage: number) => void;
    onSearchTriggered: (status: boolean) => void;
    page: number;
    perPage: number;
    searchSignal: number;
     sort_by?: string;
    sort_order?: "asc" | "desc";
}

const LeadConversionToolbar: React.FC<LeadConversionToolbarProps> = ({
    onDataFetched,
    onSearchTriggered,
    page,
    perPage,
    searchSignal,
    sort_by,
    sort_order
}) => {

    const [dateRange, setDateRange] = useState<DateRange | undefined>({
        from: undefined,
        to: undefined,
    });

    const [ownerIds, setOwnerIds] = useState<number[]>([]);
    const [sourceIds, setSourceIds] = useState<number[]>([]);
    const [sources, setSources] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [filtersApplied, setFiltersApplied] = useState(false);
    const [initialLoaded, setInitialLoaded] = useState(false);

    // ⭐ Load defaults on first load
    useEffect(() => {
        const loadDefaults = async () => {
            const from = startOfMonth(new Date());
            const to = endOfMonth(new Date());
            setDateRange({ from, to });

            // Load Team Members
            try {
                const res = await listTeamMembers({ page: 1, limit: 500 });
                setOwnerIds(res?.data?.map((m: any) => m.id) || []);
            } catch {}

            // Load Sources + Select ALL
            try {
                const res = await listSources();
                setSources(res || []);
                setSourceIds(res?.map((s: any) => s.id) || []);  // ⬅⬅⬅ AUTO SELECT ALL SOURCES
            } catch {}

            setTimeout(() => setInitialLoaded(true), 0);
        };

        loadDefaults();
    }, []);

    // ⭐ Auto search once defaults loaded
    useEffect(() => {
        if (initialLoaded) {
            handleSearch();
        }
    }, [initialLoaded,sort_by, sort_order, searchSignal]);

    // ⭐ SEARCH FUNCTION
    const handleSearch = async () => {
        if (!dateRange?.from || !dateRange?.to) return;

        try {
            setLoading(true);
            onSearchTriggered(true);

            const filters = {
                from: format(dateRange.from, "yyyy-MM-dd"),
                to: format(dateRange.to, "yyyy-MM-dd"),
                ownerIds: ownerIds.length ? ownerIds : undefined,
                sourceIds: sourceIds.length ? sourceIds : undefined,
                page,
                limit: perPage,
                sort_by: sort_by || "Total_Opportunities",
                sort_order: sort_order || "asc",
            };

            console.log("Filters sent:", filters);

            const res = await getLeadConversionReport(filters);

            onDataFetched(
                Array.isArray(res.data) ? res.data : [],
                res.pagination?.total ?? 0,
                res.pagination?.last_page ?? 1
            );

        } catch {
            toast.error("Failed to fetch data.");
        } finally {
            setLoading(false);
            setFiltersApplied(true);
        }
    };

    const handleClearFilters = () => {
        setDateRange({ from: undefined, to: undefined });
        setOwnerIds([]);
        setSourceIds([]); 
        onDataFetched([], 0, 1);
        onSearchTriggered(false);
        setFiltersApplied(false);
    };

    return (
        <div className="flex flex-col lg:flex-row justify-between gap-4 bg-white mb-3">
            <div className="flex flex-col sm:flex-row flex-wrap gap-2 items-center">

                {/* DATE RANGE PICKER */}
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

                {/* TEAM MULTISELECT */}
                <div className="w-[220px]">
                    <TeamMemberMultiSelect value={ownerIds} onValueChange={setOwnerIds} />
                </div>

                {/* SOURCE SELECT — NOW AUTO SELECTS ALL */}
                <div className="w-[220px]">
                    <SourceSelect sources={sources} value={sourceIds} onChange={setSourceIds} />
                </div>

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
        </div>
    );
};

export default LeadConversionToolbar;
