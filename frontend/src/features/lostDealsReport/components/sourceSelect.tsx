import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Popover,
    PopoverTrigger,
    PopoverContent,
} from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";


const formatSourceName = (sourceArray: any[]) => {
    return sourceArray.map((item) => ({
        id: item.id ?? item.source_id ?? item.value ?? item._id,
        name: item.name ?? item.source_name ?? item.label ?? "Unnamed Source",
    }));
};

export function SourceSelect({
    value = [],
    onChange,
    sources = [],
}: {
    value: number[];
    onChange: (val: number[]) => void;
    sources: any[];
}) {
    const [open, setOpen] = useState(false);
    const [localSources, setLocalSources] = useState<any[]>([]);
    const [searchTerm, setSearchTerm] = useState("");
    const { t } = useTranslation();


    useEffect(() => {
        if (sources && sources.length > 0) {
            setLocalSources(formatSourceName(sources));
        } else {
            setLocalSources([]);
        }
    }, [sources]);

    const handleToggle = (id: number) => {
        if (value.includes(id)) {
            onChange(value.filter((v) => v !== id));
        } else {
            onChange([...value, id]);
        }
    };

    // ⚡ NEW: Select All / Clear All Handler
    const handleSelectAll = () => {
        if (value.length === localSources.length) {
            // all selected → clear all
            onChange([]);
        } else {
            // select all
            onChange(localSources.map((src) => src.id));
        }
    };

    // ✅ Clear All Button (manual clear)
    // const handleClearAll = () => {
    //     onChange([]);
    //     setSearchTerm("");
    // };

    // ✅ Filter by search term
    const filteredSources = localSources.filter((src) =>
        src.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
    const allSelected =
        value.length === localSources.length && localSources.length > 0;

    // ✅ Determine selected labels
    // const selectedLabels = allSelected
    // ? "All"
    // : localSources
    //       .filter((src) => value.includes(src.id))
    //       .map((src) => src.name)
    //       .join(", ");

    // ✅ selected sources based on value
    const selectedSources = localSources.filter(src =>
        value.includes(src.id)
    );

    // ✅ label logic: max 2 + ...
    const selectedLabels = allSelected
        ? t("report.all")
        : selectedSources.length > 2
            ? `${selectedSources
                .slice(0, 2)
                .map(src => src.name)
                .join(", ")}...`
            : selectedSources.map(src => src.name).join(", ");


    return (
        <div className="space-y-2">
            {/* Multi-select Popover */}
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        className="w-full justify-between text-left h-[36px] bg-white border-gray-300 font-normal text-sm text-[#62748e]"
                    >
                        <span className="truncate text-sm">
                            {selectedLabels || t("report.select_sources")}
                        </span>
                        {/* Chevron icon */}
                        <ChevronDown
                            className={`w-4 h-4 ml-2 transition-transform duration-200 opacity-100 text-black ${open ? "rotate-180" : "rotate-0"
                                }`}
                        />
                    </Button>
                </PopoverTrigger>

                <PopoverContent className="w-[220px] p-2" align="start">
                    {/* 🔍 Search Field */}
                    <Input
                        placeholder={t("report.placeholder_search_sources")}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="mb-2 h-[35px] text-sm shadow-none focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:outline-none"
                    />

                    {/* ⚡ NEW: Select All / Clear All Toggle */}
                    {localSources.length > 0 && (
                        <div
                            className="flex items-center gap-2 px-2 py-1 mb-1 hover:bg-gray-50 rounded cursor-pointer"
                            onClick={handleSelectAll}
                        >
                            <Checkbox checked={allSelected} />
                            <span className="text-sm font-medium text-blue-600">
                                {allSelected ? t("report.clear_all") : t("report.select_all")}
                            </span>
                        </div>
                    )}

                    {/* ✅ Clear All Button (only visible when some selected) */}
                    {/* {value.length > 0 && !allSelected && (
                        <div
                            onClick={handleClearAll}
                            className="text-xs text-blue-600 hover:underline cursor-pointer mb-2 px-2"
                        >
                            Clear Selection
                        </div>
                    )} */}

                    {/* ✅ Source List */}
                    <div className="max-h-56 overflow-y-auto space-y-1">
                        {filteredSources.length > 0 ? (
                            filteredSources.map((src) => (
                                <div
                                    key={src.id}
                                    className="flex items-center gap-2 px-2 py-1 hover:bg-gray-50 rounded cursor-pointer"
                                    onClick={() => handleToggle(src.id)}
                                >
                                    <Checkbox checked={value.includes(src.id)} />
                                    <span className="text-sm">{src.name}</span>
                                </div>
                            ))
                        ) : (
                            <p className="text-sm text-muted-foreground text-center py-3">
                                {t("report.no_sources_found")}
                            </p>
                        )}
                    </div>
                </PopoverContent>
            </Popover>
        </div>
    );
}
