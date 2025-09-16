import { useState } from "react";
import { Input } from "@/components/ui/input";

type SiteToolbarProps = {
    searchValue: string;
    setSearchValue: (val: string) => void;
    onAddClick: () => void;
    loading?: boolean;
};

const SiteToolbar: React.FC<SiteToolbarProps> = ({
    searchValue,
    setSearchValue,
}) => {
    const [inputVal, setInputVal] = useState(searchValue);

    return (
        <div className="flex justify-end items-center p-3 bg-white">
            <Input
                placeholder="Search by name"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && setSearchValue(inputVal.trim())}
                className="w-64"
            />
        </div>
    );
};

export default SiteToolbar;
