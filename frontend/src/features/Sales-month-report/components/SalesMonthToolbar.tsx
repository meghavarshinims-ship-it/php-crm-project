import React, { useState, useRef, useEffect } from "react";
import { CalendarIcon, ChevronDown, FileDown, Search } from "lucide-react";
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

interface SalesMonthToolbarProps {
    onDataFetched: (data: any[]) => void;
}

const SalesMonthToolbar: React.FC<SalesMonthToolbarProps> = ({ onDataFetched }) => {
    const [loading, setLoading] = useState(false);

    const [dateRange, setDateRange] = useState<DateRange | undefined>({
        from: undefined,
        to: undefined,
    });

    const [formData, setFormData] = useState({
        ownerIds: [] as number[],
        sourceIds: null as number[] | null,
    });

    const [exportMenuOpen, setExportMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement | null>(null);
    const exportOptions = ["PDF", "Excel"];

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

    const handleExport = (type: string) => {
        setExportMenuOpen(false);
        console.log("Exporting as:", type);
    };

    const handleSearch = async () => {
        try {
            setLoading(true);
            const filters = {
                from: dateRange?.from ? format(dateRange.from, "yyyy-MM-dd") : undefined,
                to: dateRange?.to ? format(dateRange.to, "yyyy-MM-dd") : undefined,
                ownerIds: formData.ownerIds.length ? formData.ownerIds : [],
                sourceIds: formData.sourceIds ?? null,
            };

            const result = await getSalesPerformanceReport(filters);
            console.log("✅ API Response:", result);
            onDataFetched(result);
        } catch (error) {
            console.error("❌ API Error:", error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex w-full gap-4 bg-white mb-3">
            <div className="flex flex-wrap gap-2 w-full items-center">
                {/* 📅 Date Range Picker */}
                <Popover>
                    <PopoverTrigger asChild>
                        <Button
                            id="date"
                            variant="outline"
                            className="w-[230px] justify-start text-left font-normal border-gray-300 h-[40px]"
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
                        hideLabel={true} // 👈 Hide label ONLY here
                    />
                </div>

                {/* 🔎 Search Button */}
                <Button
                    className="h-[40px] flex items-center gap-2 bg-blue-600 text-white hover:bg-blue-700"
                    onClick={handleSearch}
                    disabled={loading}
                >
                    <Search className="w-4 h-4" />
                    {loading ? "Searching..." : "Search"}
                </Button>
                {/* 📤 Export Dropdown */}
                <div className="relative w-full sm:w-auto flex justify-end ml-auto" ref={menuRef}>
                    <Button
                        variant="outline"
                        className="flex items-center gap-2 h-[40px] text-sm relative z-10"
                        onClick={() => setExportMenuOpen((prev) => !prev)}
                    >
                        <FileDown className="w-4 h-4" />
                        Export
                        <ChevronDown className="w-4 h-4 ml-1" />
                    </Button>

                    {exportMenuOpen && (
                        <div className="absolute right-0 top-[calc(100%+6px)] z-20 bg-white rounded-lg shadow-lg border border-gray-100 w-36 py-1">
                            {exportOptions.map((type) => (
                                <div
                                    key={type}
                                    className="px-4 py-2 text-sm text-gray-800 cursor-pointer hover:bg-gray-50 transition"
                                    onClick={() => handleExport(type)}
                                >
                                    {type}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

        </div>
    );
};

export default SalesMonthToolbar;
