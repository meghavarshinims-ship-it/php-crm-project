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
import { listTeamMembers } from "@/features/calendar/api/list-team-members";
import { getLostDealsReport } from "../../../api/lostDealsApi";
import { toast } from "sonner";
import axios from "axios";
import { useTranslation } from "react-i18next";



interface LostDealsTableToolbarProps {
    onDataFetched: (rows: any[], total: number, lastPage: number) => void;
    onSearchTriggered: (status: boolean) => void;
    tableData: any[];
    page: number;
    perPage: number;
    sort_by?: string;
    sort_order?: "asc" | "desc";
    setLoading: (status: boolean) => void;
    loading?: boolean
}

const LostDealsTableToolbar: React.FC<LostDealsTableToolbarProps> = ({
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

    const [ownerIds, setOwnerIds] = useState<number[]>([]);
    const { t, i18n } = useTranslation();

    const [sourceIds, setSourceIds] = useState<number[]>([]);
    const [sources, setSources] = useState<any[]>([]);
    const [exporting, setExporting] = useState(false);
    const [filtersApplied, setFiltersApplied] = useState(false);
    const [exportMenuOpen, setExportMenuOpen] = useState(false);
    const [initialLoaded, setInitialLoaded] = useState(false);
    const [visibleMonth, setVisibleMonth] = useState<Date | undefined>();

    const menuRef = useRef<HTMLDivElement | null>(null);

    /** Load Sources **/
    useEffect(() => {
        setLoading(true)
        const fetchSources = async () => {
            try {
                const res = await listSources({ page: 1, limit: 500 }, i18n.language);
                setSources(res || []);
            } catch (error) {
                console.error("❌ Failed to fetch sources:", error);
            }
        };
        fetchSources();
    }, [i18n.language]);

    /** Search **/
    const handleSearch = async () => {
        if (!dateRange?.from || !dateRange?.to) {
            toast.warning(t("report.placeholder_date_range_warning"));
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
                sourceIds: sourceIds.length > 0 ? sourceIds : undefined,
                page,
                limit: perPage,
                sort_by: sort_by || "Lost_Date",
                sort_order: sort_order || "asc",
            };

            const res = await getLostDealsReport(filters);
            onDataFetched(res.rows, res.total, res.lastPage);

        } catch (error) {
            console.error("❌ API Error:", error);
            toast.error(t("report.fetch_data_fail"), { duration: 3000 });
        } finally {
            setLoading(false);
        }
    };

    /** Clear Filters **/
    const handleClearFilters = () => {
        setDateRange({ from: undefined, to: undefined });
        setOwnerIds([]);
        setSourceIds([]);
        setFiltersApplied(false);
        onSearchTriggered(false);
        onDataFetched([], 0, 1);
    };

    /** Export **/
    const handleExport = async () => {
        if (!dateRange?.from || !dateRange?.to) {
            toast.warning(t("report.placeholder_date_range_warning"));
            return;
        }

        try {
            setExporting(true);

            const payload = {
                from: format(dateRange.from, "yyyy-MM-dd"),
                to: format(dateRange.to, "yyyy-MM-dd"),
                ownerIds: ownerIds.length > 0 ? ownerIds : undefined,
                sourceIds: sourceIds.length > 0 ? sourceIds : undefined,
                sort_by: sort_by || "Lost_Date",
                sort_order: sort_order || "asc",
                export: "excel",
            };

            const response = await axios.post("/reports/lost-opportunities", payload, {
                responseType: "blob",
            });

            const blob = new Blob([response.data], {
                type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            });

            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");

            a.href = url;
            a.download = "Lost_Deals_Report.xlsx";
            a.click();
            window.URL.revokeObjectURL(url);

            toast.success(t("report.downloaded"), { duration: 3000 });

        } catch (error) {
            console.error(error);
            toast.error(t("report.export_failed"), { duration: 3000 });
        } finally {
            setExporting(false);
            setExportMenuOpen(false);
        }
    };

    /** Load Default Filters **/
    useEffect(() => {
        const loadDefaults = async () => {
            const today = new Date();
            const firstDay = new Date(today.getFullYear(), today.getMonth() - 1, 1);
            const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
            setDateRange({ from: firstDay, to: lastDay });
            setVisibleMonth(firstDay);

            const members = (await listTeamMembers({ page: 1, limit: 500, lang: i18n.language }))?.data || [];
            setOwnerIds(members.map((m: any) => m.id));

            const src = await listSources({ page: 1, limit: 500 }, i18n.language);
            setSources(src || []);
            setSourceIds(src.map((s: any) => s.id));

            setInitialLoaded(true);
        };

        loadDefaults();
    }, [i18n.language]);

    useEffect(() => {
        if (initialLoaded) {
            handleSearch();
        }
    }, [initialLoaded, sort_by, sort_order, page]);

    const hasActiveFilters =
        dateRange?.from || ownerIds.length > 0 || sourceIds.length > 0;
    const dateInfo = dateRange?.from
        ? `${format(dateRange.from, "dd ")}${t(`months.${format(dateRange.from, "MMM").toLowerCase()}`)} ${format(dateRange.from, "yyyy")} - ${format(dateRange.to!, "dd ")}${t(`months.${format(dateRange.to!, "MMM").toLowerCase()}`)} ${format(dateRange.to!, "yyyy")}`
        : t("common.select_date_range");

    return (
        <div className="flex flex-col lg:flex-row justify-between w-full gap-4 bg-white mb-3">

            <div className="flex flex-wrap gap-[12px] max-sm:flex-col w-full items-start">

                {/* DATE RANGE */}
                <Popover>
                    <PopoverTrigger asChild>
                        <Button variant="outline" className="w-[240px] h-[36px] max-sm:w-full">
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {dateInfo}
                        </Button>
                    </PopoverTrigger>

                    <PopoverContent className="w-full">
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
                <div className="w-full sm:w-[240px]">
                    <TeamMemberMultiSelect value={ownerIds} onValueChange={setOwnerIds} placeholder={t("common.placeholder_employee")} />
                </div>
                <div className="w-full sm:w-[240px]">
                    <SourceSelect sources={sources} value={sourceIds} onChange={setSourceIds} />
                </div>

                {/* SEARCH */}
                <div className="flex justify-between gap-2">
                    <Button
                        className=" h-[36px]"
                        onClick={handleSearch}
                        disabled={loading || exporting}
                    >
                        <Search className="w-4 h-4 mr-1" />
                        {loading ? t("common.searching") : t("common.search")}
                    </Button>

                    {hasActiveFilters && filtersApplied && (
                        <Button variant="outline" className="h-[36px]" onClick={handleClearFilters}>
                            <XCircle className="w-4 h-4 mr-1" />
                            {t("common.clear")}
                        </Button>
                    )}
                </div>
                {/* EXPORT */}
                <div className="relative ml-auto" ref={menuRef}>
                    <Button
                        variant="outline"
                        className="h-[36px]"
                        onClick={() => setExportMenuOpen((p) => !p)}
                        disabled={loading || exporting}
                    >
                        <FileUp className="w-4 h-4" />
                        {exporting ? t("common.exporting") : t("common.label_export")}
                        <ChevronDown className="w-4 h-4 ml-1" />
                    </Button>

                    {exportMenuOpen && (
                        <div className="absolute right-0 top-[40px] bg-white border shadow rounded w-32">
                            <div
                                className="px-4 py-2 text-sm hover:bg-gray-100 cursor-pointer"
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

export default LostDealsTableToolbar;
