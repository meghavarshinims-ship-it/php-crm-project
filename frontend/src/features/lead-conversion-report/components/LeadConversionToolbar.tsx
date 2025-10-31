import React, { useState, useEffect, useRef } from "react";
import { CalendarIcon, Search, ChevronDown, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Popover,
    PopoverTrigger,
    PopoverContent,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { DateRange } from "react-day-picker";
import { format } from "date-fns";
import {
    Select,
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectItem,
} from "@/components/ui/select";

const DocumentListToolbar: React.FC = () => {
    const [searchValue, setSearchValue] = useState("");

    // 📅 Date range picker state
    const [dateRange, setDateRange] = useState<DateRange | undefined>({
        from: undefined,
        to: undefined,
    });

    // 📊 Source Filter
    const [selectedSource, setSelectedSource] = useState("");
    const sources = [
        { label: "Google Ads", value: "google_ads" },
        { label: "LinkedIn", value: "linkedin" },
        { label: "Facebook", value: "facebook" },
        { label: "Email Campaign", value: "email_campaign" },
        { label: "Referral", value: "referral" },
        { label: "Website Form", value: "website_form" },
    ];

    // 👤 Owner Filter
    const [selectedOwner, setSelectedOwner] = useState("");
    const owners = [
        { label: "John Doe", value: "john_doe" },
        { label: "Aisha Khan", value: "aisha_khan" },
        { label: "Michael Smith", value: "michael_smith" },
        { label: "Sara Johnson", value: "sara_johnson" },
        { label: "David Brown", value: "david_brown" },
    ];

    // 📤 Export dropdown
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

    const handleExport = (_type: string) => {
        setExportMenuOpen(false);
        // TODO: Implement export logic here
    };

    return (
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between w-full gap-4 bg-white mb-3">
            {/* 🔍 Filters Row */}
            <div className="flex flex-col sm:flex-row flex-wrap gap-2 w-full lg:w-auto items-center">
                {/* Search Field */}
                <div className="relative w-full sm:w-72">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                    <input
                        type="text"
                        placeholder="Search documents..."
                        value={searchValue}
                        onChange={(e) => setSearchValue(e.target.value)}
                        className="pl-10 pr-4 h-[40px] border border-gray-300 rounded-md w-full text-sm"
                    />
                </div>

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

                {/* 📊 Source Filter */}
                <Select value={selectedSource} onValueChange={setSelectedSource}>
                    <SelectTrigger className="w-[180px] !h-[40px] border border-gray-300 text-sm data-[placeholder]:text-black  ![&>svg]:stroke-black">
                        <SelectValue placeholder="Select Source" />
                    </SelectTrigger>
                    <SelectContent>
                        {sources.map((s) => (
                            <SelectItem key={s.value} value={s.value}>
                                {s.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                {/* 👤 Owner Filter */}
                <Select value={selectedOwner} onValueChange={setSelectedOwner}>
                    <SelectTrigger className="w-[180px] !h-[40px] border border-gray-300 text-sm data-[placeholder]:text-black  ![&>svg]:stroke-black">
                        <SelectValue placeholder="Select Owner" />
                    </SelectTrigger>
                    <SelectContent>
                        {owners.map((o) => (
                            <SelectItem key={o.value} value={o.value}>
                                {o.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* 📤 Export Dropdown */}
            <div className="relative w-full sm:w-auto flex justify-end" ref={menuRef}>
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
    );
};

export default DocumentListToolbar;
