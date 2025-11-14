import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Check } from "lucide-react";
import { useState } from "react";

interface ColorPickerPopoverProps {
    colors: string[];
    value?: string;
    onChange: (color: string) => void;
}

export default function ColorPickerPopover({ colors, value, onChange }: ColorPickerPopoverProps) {
    const [selected, setSelected] = useState<string>(value || "");

    const handleSelect = (color: string) => {
        setSelected(color);
        onChange(color);
    };

    return (
        <Popover>
            {/* Thumbnail trigger */}
            <PopoverTrigger asChild>
                <button
                    className="w-8 h-8 rounded-full border shadow cursor-pointer"
                    style={{ backgroundColor: selected || "#ccc" }}
                />
            </PopoverTrigger>

            {/* Popover content */}
            <PopoverContent side="right" align="start" className="rounded-xl p-0 border-0 w-fit">
                <div className="bg-[#1E1F22] p-3 rounded-xl grid grid-rows-2 grid-cols-2 gap-3 w-auto">
                    {colors.map((color) => (
                        <button
                            key={color}
                            onClick={() => handleSelect(color)}
                            className="w-5 h-5 rounded-full flex items-center justify-center"
                            style={{ backgroundColor: color }}
                        >
                            {selected === color && <Check size={16} color="black" strokeWidth={3} />}
                        </button>
                    ))}
                </div>
            </PopoverContent>
        </Popover>
    );
}
