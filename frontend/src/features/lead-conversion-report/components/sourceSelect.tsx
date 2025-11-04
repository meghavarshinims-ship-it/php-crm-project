import { useEffect, useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
    Popover,
    PopoverTrigger,
    PopoverContent,
} from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { ChevronDown, Search } from "lucide-react";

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

    const handleClearAll = () => {
        onChange([]);
    };

    const selectedLabels = localSources
        .filter((src) => value.includes(src.id))
        .map((src) => src.name)
        .join(", ");

    // ✅ Filter sources by search
    const filteredSources = useMemo(() => {
        if (!searchTerm.trim()) return localSources;
        return localSources.filter((src) =>
            src.name.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [localSources, searchTerm]);

    return (
        <div className="space-y-2">
            {/* Multi-select Popover */}
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        className="w-full justify-between text-left h-[36px] bg-white border-[#444ce7] font-normal text-sm text-[#62748e]"
                    >
                        <span className="truncate text-sm">
                            {selectedLabels || "Select Sources"}
                        </span>
                        {/* ✅ Chevron icon with rotation animation */}
                        <ChevronDown
                            className={`w-4 h-4 ml-2 text-[#62748e] transition-transform duration-200 ${open ? "rotate-180" : "rotate-0"
                                }`}
                        />
                    </Button>
                </PopoverTrigger>

                <PopoverContent className="w-[220px] p-2" align="start">
                    {/* ✅ Search Input */}
                    <div className="relative mb-2">
                        <Input
                            placeholder="Search sources..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="mb-2 h-[35px] text-sm shadow-none focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:outline-none !ring-0 !outline-none"
                        />
                    </div>

                    {/* ✅ Clear All Button */}
                    {value.length > 0 && (
                        <div
                            onClick={handleClearAll}
                            className="text-xs text-blue-600 hover:underline cursor-pointer mb-2 px-2"
                        >
                            Clear All
                        </div>
                    )}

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
                                No sources found
                            </p>
                        )}
                    </div>
                </PopoverContent>
            </Popover>
        </div>
    );
}
