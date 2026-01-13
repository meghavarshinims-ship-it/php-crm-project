import React, { useState, useEffect, useRef } from "react";
import { CalendarIcon, ChevronDown, FileUp, Search, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { DateRange } from "react-day-picker";
import { format } from "date-fns";
import { getLeadConversionReport } from "../../../api/leadConversionApi";
import { TeamMemberMultiSelect } from "@/components/teamMultiselect";
import { SourceSelect } from "./sourceSelect";
import { listSources } from "../../../api/sourceApi";
import { toast } from "sonner";
import { listTeamMembers } from "@/features/calendar/api/list-team-members";
import axios from "axios";
import { useTranslation } from "react-i18next";


interface LeadConversionToolbarProps {
    onDataFetched: (rows: any[], total: number, lastPage: number) => void;
    onSearchTriggered: (status: boolean) => void;
    page: number;
    perPage: number;
    searchSignal: number;
    sort_by?: string;
    sort_order?: "asc" | "desc";
    setLoading: (status: boolean) => void;
    loading?: boolean
}

const LeadConversionToolbar: React.FC<LeadConversionToolbarProps> = ({
    onDataFetched,
    onSearchTriggered,
    page,
    perPage,
    searchSignal,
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
    const [sourceIds, setSourceIds] = useState<number[]>([]);
    const [sources, setSources] = useState<any[]>([]);
    const [filtersApplied, setFiltersApplied] = useState(false);
    const [initialLoaded, setInitialLoaded] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [exportMenuOpen, setExportMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement | null>(null);
    const [visibleMonth, setVisibleMonth] = useState<Date | undefined>();

    useEffect(() => {
        setLoading(true)
        const loadDefaults = async () => {
            // const from = startOfMonth(new Date());
            // const to = endOfMonth(new Date());
            // setDateRange({ from, to });
            const today = new Date();
            const firstDay = new Date(today.getFullYear(), today.getMonth() - 1, 1);
            const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
            setDateRange({ from: firstDay, to: lastDay });
            setVisibleMonth(firstDay);

            try {
                const res = await listTeamMembers({ page: 1, limit: 500, lang:i18n.language}, );
                setOwnerIds(res?.data?.map((m: any) => m.id) || []);
            } catch { }

            try {
                const res = await listSources({ page: 1, limit: 500},  i18n.language );
                setSources(res || []);
                setSourceIds(res?.map((s: any) => s.id) || []);
            } catch { }

            setTimeout(() => setInitialLoaded(true), 0);
        };

        loadDefaults();
    }, [i18n.language]);

    useEffect(() => {
        if (initialLoaded) handleSearch();
    }, [initialLoaded, sort_by, sort_order, searchSignal, i18n.language]);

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
                sort_by: sort_by || "Source",
                sort_order: sort_order || "asc",
            };

            const res = await getLeadConversionReport(filters, i18n.language);

            onDataFetched(
                Array.isArray(res.data) ? res.data : [],
                res.pagination?.total ?? 0,
                res.pagination?.last_page ?? 1
            );

        } catch {
            toast.error( t("report.fetch_data_fail"));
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
    const handleExport = async () => {
        if (!dateRange?.from || !dateRange?.to) {
            toast.warning( t("report.placeholder_date_range_warning"));
            return;
        }

        try {
            setExporting(true);

            const filters = {
                from: format(dateRange.from, "yyyy-MM-dd"),
                to: format(dateRange.to, "yyyy-MM-dd"),
                ownerIds: ownerIds.length ? ownerIds : undefined,
                sourceIds: sourceIds.length ? sourceIds : undefined,
                sort_by: sort_by || "Source",
                sort_order: sort_order || "asc",
                export: "excel",
            };

            const response = await axios.post(
                "/reports/contacts-opportunities",
                filters,
                {
                    responseType: "blob",
                    headers: {
                        Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    },
                }
            );


            // 🛑 Check content type
            if (response.data.type === "application/json") {
                const reader = new FileReader();
                reader.onload = () => {
                    console.error("Server returned JSON instead of Excel:", reader.result);
                };
                reader.readAsText(response.data);

                toast.error( t("report.excel_error"));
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
            a.download = "Lead_Conversion_Report.xlsx";
            a.click();
            window.URL.revokeObjectURL(url);

            toast.success(t("report.excel_download"));
        } catch (err) {
            toast.error(t("report.excel_export_fail"));
        } finally {
            setExporting(false);
            setExportMenuOpen(false);
        }
    };

    const dateInfo = dateRange?.from
        ? `${format(dateRange.from, "dd ")}${t(`months.${format(dateRange.from, "MMM").toLowerCase()}`)} ${format(dateRange.from, "yyyy")} - ${format(dateRange.to!, "dd ")}${t(`months.${format(dateRange.to!, "MMM").toLowerCase()}`)} ${format(dateRange.to!, "yyyy")}`
        : t("common.select_date_range");

    return (
        <div className="flex flex-col lg:flex-row justify-between gap-4 bg-white mb-3">
            <div className="flex sm:flex-row flex-wrap gap-[12px] items-center w-full">

                <Popover>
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

                <div className="w-[220px] max-sm:w-full">
                    <TeamMemberMultiSelect value={ownerIds} onValueChange={setOwnerIds} placeholder={t("common.placeholder_employee")}/>
                </div>

                <div className="w-[220px] max-sm:w-full">
                    <SourceSelect sources={sources} value={sourceIds} onChange={setSourceIds} />
                </div>

                <div className="flex gap-2">
                    <Button onClick={handleSearch} disabled={loading}>
                        <Search className="w-4 h-4" />
                        {loading ? t("common.searching"):  t("common.search")}
                    </Button>

                    {filtersApplied && (
                        <Button variant="outline" onClick={handleClearFilters}>
                            <XCircle className="w-4 h-4" />  {t("common.clear")}
                        </Button>
                    )}
                </div>
                <div className="relative ml-auto" ref={menuRef}>
                    <Button variant="outline" className="h-[36px]" onClick={() => setExportMenuOpen(!exportMenuOpen)}>
                        <FileUp  className="w-4 h-4"/>
                        {exporting ? t("common.exporting"):  t("common.label_export")}
                        <ChevronDown className="w-4 h-4" />
                    </Button>

                    {exportMenuOpen && (
                        <div className="absolute right-0 top-[42px] w-36 bg-white border rounded shadow">
                            <div
                                className="px-4 py-2 cursor-pointer hover:bg-gray-50"
                                onClick={handleExport}
                            >
                                { t("common.label_excel")}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>

    );
};

export default LeadConversionToolbar;
