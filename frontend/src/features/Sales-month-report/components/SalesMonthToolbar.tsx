import React, { useState, useRef, useEffect } from "react";
import { CalendarIcon, ChevronDown, FileUp, Search, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { DateRange } from "react-day-picker";
import { format } from "date-fns";
import { TeamMemberMultiSelect } from "@/components/teamMultiselect";
import { getSalesPerformanceReport } from "@/api/salesMonthReportApi";
import { toast } from "sonner";
import { listTeamMembers } from "@/features/calendar/api/list-team-members";
import axios from "axios";
import { useTranslation } from "react-i18next"


interface SalesMonthToolbarProps {
    onDataFetched: (rows: any[], total: number, lastPage: number) => void;
    onSearchTriggered: (v: boolean) => void;
    tableData: any[];
    page: number;
    perPage: number;
    sort_by?: string;
    sort_order?: "asc" | "desc";
    setLoading: (v: boolean) => void;
    loading?: Boolean
}

const SalesMonthToolbar: React.FC<SalesMonthToolbarProps> = ({
    onDataFetched,
    onSearchTriggered,
    page,
    perPage,
    sort_by,
    sort_order,
    setLoading,
    loading

}) => {


    const [exporting, setExporting] = useState(false);
    const [filtersApplied, setFiltersApplied] = useState(false);

    const [dateRange, setDateRange] = useState<DateRange | undefined>({
        from: undefined,
        to: undefined,
    });

    const [ownerIds, setOwnerIds] = useState<number[]>([]);
    const [exportMenuOpen, setExportMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement | null>(null);
    const { t, i18n } = useTranslation();

    const [initialLoaded, setInitialLoaded] = useState(false);
    const [visibleMonth, setVisibleMonth] = useState<Date | undefined>();

    /** Close Export Dropdown */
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

    /** Load Defaults */
    useEffect(() => {
        setLoading(true)
        const loadDefaults = async () => {
            const today = new Date();
            const firstDay = new Date(today.getFullYear(), today.getMonth() - 1, 1);
            const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
            setDateRange({ from: firstDay, to: lastDay });
            setVisibleMonth(firstDay);


            try {
                const res = await listTeamMembers({ page: 1, limit: 500, lang: i18n.language });
                setOwnerIds(res?.data?.map((m: any) => m.id) || []);
            } catch (err) {
                console.error("Team members fetch error:", err);
            }

            setInitialLoaded(true);
        };

        loadDefaults();
    }, [i18n.language]);

    /** Auto Search After Defaults Loaded */
    useEffect(() => {
        if (initialLoaded) {
            handleSearch();
        }
    }, [initialLoaded, sort_by, sort_order, page, i18n.language]);

    /** SEARCH */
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
                sort_by: sort_by || "Salesperson",
                sort_order: sort_order || "dsc",
                page,
                limit: perPage
            };

            const result = await getSalesPerformanceReport(filters, i18n.language);



            onDataFetched(
                result?.data?.data || [],
                result?.data?.pagination?.total || 0,
                result?.data?.pagination?.last_page || 1
            );

        } catch (err) {
            console.error("SEARCH ERROR:", err);
            toast.error(t("report.fetch_data_fail"), { duration: 3000 });
        } finally {
            setLoading(false);
        }
    };

    /** CLEAR FILTERS */
    const handleClearFilters = () => {
        setDateRange({ from: undefined, to: undefined });
        setOwnerIds([]);
        setFiltersApplied(false);

        onDataFetched([], 0, 1);
        onSearchTriggered(false);

        toast.info("Filters cleared.");
    };

    /** EXPORT */
    const handleExport = async () => {
        if (!dateRange?.from || !dateRange?.to) {
            toast.warning(t("report.placeholder_date_range_warning"));
            return;
        }

        try {
            setExporting(true);

            const filters = {
                from: format(dateRange.from, "yyyy-MM-dd"),
                to: format(dateRange.to, "yyyy-MM-dd"),
                ownerIds: ownerIds.length > 0 ? ownerIds : undefined,
                sort_by: sort_by || "Salesperson",
                sort_order: sort_order || "dsc",
                export: "excel",
            };

            const response = await axios.post(
                "/reports/sales-performance",
                filters,
                {
                    responseType: "blob",
                    params: { lang: i18n.language },
                    headers: {
                        Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    },
                }
            );
            console.log("response=======", response)

            // 🛑 Check content type
            if (response.data.type === "application/json") {
                const reader = new FileReader();
                reader.onload = () => {
                    console.error("Server returned JSON instead of Excel:", reader.result);
                };
                reader.readAsText(response.data);

                toast.error(t("report.excel_error"), { duration: 3000 });
                return;
            }

            // Download
            const blob = new Blob([response.data], {
                type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            });

            const url = window.URL.createObjectURL(blob);
            console.log("url====", url)
            const a = document.createElement("a");
            a.href = url;
            a.download = "Sales_Performance_Report.xlsx";
            a.click();
            window.URL.revokeObjectURL(url);

            toast.success(t("report.excel_download"), { duration: 3000 });
        } catch (err) {
            toast.error(t("report.excel_export_fail"), { duration: 3000 });
        } finally {
            setExporting(false);
            setExportMenuOpen(false);
        }
    };



    const hasActiveFilters = dateRange?.from || dateRange?.to || ownerIds.length > 0;
    const dateInfo = dateRange?.from
        ? `${format(dateRange.from, "dd ")}${t(`months.${format(dateRange.from, "MMM").toLowerCase()}`)} ${format(dateRange.from, "yyyy")} - ${format(dateRange.to!, "dd ")}${t(`months.${format(dateRange.to!, "MMM").toLowerCase()}`)} ${format(dateRange.to!, "yyyy")}`
        : t("common.select_date_range");

    return (
        <div className="flex flex-col lg:flex-row lg:items-top lg:justify-between w-full gap-4 bg-white mb-3">

            {/* FILTER SECTION */}
            <div className="flex sm:flex-row flex-wrap gap-[12px] items-center w-full">

                {/* Date Range Picker */}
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

                {/* Team Members */}
                <div className="w-[220px] max-sm:w-full">
                    <TeamMemberMultiSelect
                        value={ownerIds}
                        onValueChange={setOwnerIds}
                        placeholder={t("common.placeholder_employee")}
                    />
                </div>

                {/* Search */}
                <Button className="" onClick={handleSearch}>
                    <Search className="w-4 h-4" />
                    {loading ? t("common.searching") : t("common.search")}
                </Button>

                {/* Clear Filters */}
                {filtersApplied && hasActiveFilters && (
                    <Button variant="outline" onClick={handleClearFilters}>
                        <XCircle className="w-4 h-4" /> {t("common.clear")}
                    </Button>
                )}
                {/* EXPORT SECTION */}
                <div className="relative ml-auto" ref={menuRef}>
                    <Button variant="outline" className="h-[36px]" onClick={() => setExportMenuOpen(!exportMenuOpen)}>
                        <FileUp className="w-4 h-4" />
                        {exporting ? t("common.exporting") : t("common.label_export")}
                        <ChevronDown className="w-4 h-4" />
                    </Button>



                    {exportMenuOpen && (
                        <div className="absolute right-0 top-[42px] w-36 bg-white border rounded shadow">
                            <div
                                className="px-4 py-2 cursor-pointer hover:bg-gray-50"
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

export default SalesMonthToolbar;
