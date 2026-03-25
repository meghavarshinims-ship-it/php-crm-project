import React, { useState, useEffect, useRef } from "react";
import { CalendarIcon, Search, ChevronDown, XCircle, FileUp } from "lucide-react";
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
import { useTranslation } from "react-i18next";


interface OpportunityConversionToolbarProps {
    onDataFetched: (rows: any[], total: number, lastPage: number) => void;
    onSearchTriggered: (v: boolean) => void;
    tableData: any[];
    page: number;
    perPage: number;
    sort_by?: string;
    sort_order?: "asc" | "desc";
    setLoading: (v: boolean) => void;
    loading?: Boolean;
}

const OpportunityConversionToolbar: React.FC<OpportunityConversionToolbarProps> = ({
    onDataFetched,
    onSearchTriggered,
    page,
    perPage,
    sort_by,
    sort_order,
    setLoading,
    loading
}) => {

    const [dateRange, setDateRange] = useState<DateRange | undefined>({
        from: undefined,
        to: undefined,
    });
    const { t, i18n } = useTranslation();

    const [ownerIds, setOwnerIds] = useState<number[]>([]);
    const [sources, setSources] = useState<any[]>([]);
    const [selectedSources, setSelectedSources] = useState<number[]>([]);
    const [status, setStatus] = useState<any>([]);

    const [exporting, setExporting] = useState(false);
    const [filtersApplied, setFiltersApplied] = useState(false);
    const [exportMenuOpen, setExportMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement | null>(null);

    const [datesReady, setDatesReady] = useState(false);
    const [ownersReady, setOwnersReady] = useState(false);
    const [sourcesReady, setSourcesReady] = useState(false);
    const [statusReady, setStatusReady] = useState(false);
    const canAutoSearch = useRef(false);
    const [visibleMonth, setVisibleMonth] = useState<Date | undefined>();



    // DEFAULT DATE RANGE
    useEffect(() => {
        const today = new Date();
        const firstDay = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        setDateRange({ from: firstDay, to: lastDay });
        setVisibleMonth(firstDay);
        setDatesReady(true);
    }, []);

    useEffect(() => {
        if (!canAutoSearch.current) return;
        handleSearch();
    }, [sort_by, sort_order, page]);

    useEffect(() => {
        setLoading(true)
        const fetchTeamMembers = async () => {
            try {
                const res = await listTeamMembers({ page: 1, limit: 500, lang: i18n.language });
                const members = res?.data || [];
                const allOwnerIds = members.map((m: any) => m.id);
                setOwnerIds(allOwnerIds);
                setOwnersReady(true);
            } catch (err) {
                console.error("❌ Failed to fetch team members:", err);
            }
        };
        fetchTeamMembers();
    }, [i18n.language]);

    useEffect(() => {
        const fetchSources = async () => {
            try {
                const res = await listSources({ page: 1, limit: 500 }, i18n.language);
                setSources(res || []);

                const allSourceIds = (res || []).map((s: any) => s.id);
                setSelectedSources(allSourceIds);
                setSourcesReady(true);
            } catch (error) {
                console.error("❌ Failed to fetch sources:", error);
            }
        };
        fetchSources();
    }, [i18n.language]);

    useEffect(() => {
        const allStatuses = ["Converted", "Not Converted"];
        setStatus(allStatuses);
        setStatusReady(true);
    }, []);

    // AUTO FETCH WHEN READY
    useEffect(() => {
        if (datesReady && ownersReady && sourcesReady && statusReady) {
            canAutoSearch.current = true;
            handleSearch();
        }
    }, [datesReady, ownersReady, sourcesReady, statusReady, i18n.language]);


    const handleSearch = async () => {
        if (!dateRange?.from || !dateRange?.to) {
            toast.warning(t("opportunity.please_select_date_range_before_searching"), { duration: 3000 });
            return;
        }

        try {
            setLoading(true);
            setFiltersApplied(true);
            onSearchTriggered(true);

            const filters = {
                from: format(dateRange.from, "yyyy-MM-dd"),
                to: format(dateRange.to, "yyyy-MM-dd"),
                ownerIds,
                sourceIds: selectedSources,
                status,
                page,
                limit: perPage,
                sort_by: sort_by || "Contact_Name",
                sort_order,
            };

            const result = await getOpportunityConversionReport(filters, i18n.language);

            onDataFetched(
                result.rows,
                result.total,
                result.lastPage
            );
        } catch (error) {
            console.error("❌ API Error:", error);
            toast.error("Failed to fetch opportunity conversion data.", { duration: 3000 });
        } finally {
            setLoading(false);
        }
    };

    const handleClearFilters = () => {
        setDateRange({ from: undefined, to: undefined });
        setOwnerIds([]);
        setSelectedSources([]);
        setStatus([]);
        setFiltersApplied(false);

        onDataFetched([], 0, 1);
        onSearchTriggered(false);
    };

    const handleExport = async () => {
        if (!dateRange?.from || !dateRange?.to) {
            toast.warning(t("opportunity.please_select_date_range_before_exporting"), { duration: 3000 });
            return;
        }

        try {
            setExporting(true);

            const payload = {
                from: format(dateRange.from, "yyyy-MM-dd"),
                to: format(dateRange.to, "yyyy-MM-dd"),
                ownerIds,
                sourceIds: selectedSources,
                status,
                export: "excel",
                sort_by: sort_by || "Contact_Name",
                sort_order: sort_order || "dsc",
            };

            const response = await axios.post("/reports/contact-conversion", payload, {
                responseType: "blob",
                params: { lang: i18n.language },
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

            toast.success(t("common.excel_dowload_success"));
        } catch (_) {
            toast.error(t("common.excel_dowload_failed"), { duration: 3000 });
        } finally {
            setExporting(false);
            setExportMenuOpen(false);
        }
    };

    // CLOSE EXPORT MENU WHEN CLICKING OUTSIDE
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
        dateRange?.from ||
        dateRange?.to ||
        ownerIds.length > 0 ||
        selectedSources.length > 0 ||
        status.length > 0;
    const dateInfo = dateRange?.from
        ? `${format(dateRange.from, "dd ")}${t(`months.${format(dateRange.from, "MMM").toLowerCase()}`)} ${format(dateRange.from, "yyyy")} - ${format(dateRange.to!, "dd ")}${t(`months.${format(dateRange.to!, "MMM").toLowerCase()}`)} ${format(dateRange.to!, "yyyy")}`
        : t("common.select_date_range");

    return (
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between w-full gap-4 bg-white mb-3">

            {/* LEFT SIDE FILTERS */}
            <div className="flex sm:flex-row flex-wrap gap-[12px] w-full items-center">

                {/* DATE RANGE PICKER */}
                <Popover>
                    {/* <PopoverTrigger asChild>
                        <Button
                            id="date"
                            variant="outline"
                            className="w-[250px] justify-start text-left text-[#62748e] font-normal text-sm gap-1 bg-white border-gray-300 h-[36px]"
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
                    </PopoverTrigger> */}
                    <PopoverTrigger asChild>
                        <Button variant="outline" className="w-[240px] justify-start max-sm:w-full">
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {dateInfo}
                        </Button>
                    </PopoverTrigger>

                    <PopoverContent className="w-auto p-2" align="start">
                        <Calendar
                            mode="range"
                            numberOfMonths={2}
                            selected={dateRange}
                            onSelect={(value) => setDateRange(value || undefined)}
                            month={visibleMonth}
                            onMonthChange={setVisibleMonth}
                            initialFocus
                            showOutsideDays={false}   // ⭐ hides outside days (1–31 only)
                        />
                    </PopoverContent>
                </Popover>

                {/* TEAM MEMBERS */}
                <div className="w-[220px] max-sm:w-full">
                    <TeamMemberMultiSelect
                        value={ownerIds}
                        onValueChange={setOwnerIds}
                        placeholder={t("common.placeholder_employee")}
                    />
                </div>

                {/* SOURCE */}
                <div className="w-[220px] max-sm:w-full">
                    <SourceSelect
                        sources={sources}
                        value={selectedSources}
                        onChange={setSelectedSources}
                    />
                </div>

                {/* STATUS */}
                <div className="w-auto max-sm:w-full">
                    <MultiSelectStatus value={status} onChange={setStatus} />
                </div>

                {/* SEARCH + CLEAR BUTTONS */}
                <div className="flex items-center gap-2">
                    <Button
                        className="h-[36px] flex items-center gap-2 "
                        onClick={handleSearch}

                    >
                        <Search className="w-4 h-4" />
                        {loading ? t("common.searching") : t("common.search")}
                    </Button>

                    {hasActiveFilters && filtersApplied && (
                        <Button
                            variant="outline"
                            className="h-[36px] flex items-center gap-2 text-gray-700 border-gray-300"
                            onClick={handleClearFilters}
                        >
                            <XCircle className="w-4 h-4 text-gray-600" />
                            {t("common.clear")}
                        </Button>
                    )}
                </div>
                {/* EXPORT MENU */}
                <div className="relative w-full sm:w-auto flex justify-end ml-auto" ref={menuRef}>
                    <Button
                        variant="outline"
                        className="flex items-center gap-2 h-[36px] text-sm relative z-10"
                        onClick={() => setExportMenuOpen((prev) => !prev)}

                    >
                        <FileUp className="w-4 h-4" />
                        {exporting ? t("common.exporting") : t("common.label_export")}
                        <ChevronDown className="w-4 h-4 ml-1" />
                    </Button>

                    {exportMenuOpen && (
                        <div className="absolute right-0 top-[calc(100%+6px)] z-20 bg-white rounded-lg shadow-lg border border-gray-100 w-36 py-1">
                            <div
                                className="px-4 py-2 text-sm text-gray-800 cursor-pointer hover:bg-gray-50 transition"
                                onClick={handleExport}
                            >
                                {t("common.label_excel")}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default OpportunityConversionToolbar;
