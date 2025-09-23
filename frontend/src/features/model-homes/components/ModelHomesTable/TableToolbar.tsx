import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";
import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "@tanstack/react-router";
import { SingleSelectDropdown } from "@/components/common-table/selectDropDown/SingleSelectDropdown";

type Props = {
    onExportClick?: () => void;
};


const TableToolbar = React.memo(({ onExportClick }: Props) => {
    const [searchInput, setSearchInput] = useState('');
    const [statusMenuOpen, setStatusMenuOpen] = useState(false);
    const menuRef = useRef(null);
    const navigate = useNavigate();
    const { identifier } = useParams({ strict: false });

    const handleAddHomes = () => {
        navigate({ to: `/${identifier}/model-homes/add/` });
    };

    useEffect(() => {
        if (!statusMenuOpen) return;
        const handler = (e: MouseEvent) => {
            if (menuRef.current && !(menuRef.current as any).contains(e.target)) setStatusMenuOpen(false);
        };
        window.addEventListener("mousedown", handler);
        return () => window.removeEventListener("mousedown", handler);
    }, [statusMenuOpen]);

    useEffect(() => {
        const handler = setTimeout(() => {
            setSearchInput(searchInput.trim());
        }, 500);

        return () => clearTimeout(handler);
    }, [searchInput]);

    return (
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between w-full p-4 bg-white rounded-xl">
            <div className="flex flex-col sm:flex-row gap-2 sm:items-center w-full lg:w-auto">
                {/* Search Field */}
                <div className="relative w-full sm:w-72">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                    <input
                        type="text"
                        placeholder="Search Homes"
                        value={searchInput}
                        // onChange={e => {
                        //     const value = e.target.value;
                        //     setSearchInput(value);
                        //     if (value === "") {
                        //         setSearchedValue("");
                        //     }
                        // }}
                        // onKeyDown={e => {
                        //     if (e.key === "Enter") setSearchedValue(searchInput);
                        // }}
                        onChange={e => setSearchInput(e.target.value)}
                        className="pl-10 pr-4 h-10 border border-gray-300 rounded-md w-full text-sm"
                    />
                </div>

                {/* Status Filter Button */}
                {/* <div className="relative w-full sm:w-auto" ref={menuRef}>
                    <Button
                        variant="outline"
                        className="h-10 w-full sm:w-auto flex items-center justify-between text-sm"
                        onClick={() => setStatusMenuOpen(prev => !prev)}
                    >
                        {statusFilter === "" ? "Status" : statusFilter}
                        <ChevronDown className="h-4 w-4 ml-2" />
                    </Button>

                    {statusMenuOpen && (
                        <div className="absolute mt-2 left-0 z-20 bg-white rounded-lg border w-36 shadow-lg">
                            {statusList.map(status => (
                                <div
                                    key={status}
                                    className="px-4 py-2 text-sm cursor-pointer hover:bg-gray-100"
                                    onClick={() => {
                                        setStatusFilter(status);
                                        setStatusMenuOpen(false);
                                    }}
                                >
                                    {status}
                                </div>
                            ))}
                        </div>
                    )}
                </div> */}
                <div className="flex gap-4">
                    <SingleSelectDropdown
                        label="Community"
                        placeholder="Community"
                        options={[
                            { label: "Greenwood", value: "greenwood" },
                            { label: "Riverbend", value: "riverbend" },
                            { label: "Hilltop", value: "hilltop" },
                        ]}
                        onChange={(opt) => console.log("Community selected:", opt)}
                        clearTrigger={true}
                    />

                    <SingleSelectDropdown
                        label="Home Design"
                        placeholder="Design"
                        options={[
                            { label: "Modern", value: "modern" },
                            { label: "Colonial", value: "colonial" },
                            { label: "Ranch", value: "ranch" },
                        ]}
                        onChange={(opt) => console.log("Design selected:", opt)}
                    />

                    <SingleSelectDropdown
                        label="Status"
                        placeholder="Status"
                        options={[
                            { label: "Active", value: "active" },
                            { label: "Inactive", value: "inactive" },
                        ]}
                        onChange={(opt) => console.log("Status selected:", opt)}
                    />
                </div>
            </div>


            {/* Buttons Section */}
            <div className="flex gap-2 items-center w-full sm:w-auto justify-end">
                <Button
                    className="p-2 bg-[var(--crm-btn-color)] text-white rounded-lg"
                    onClick={handleAddHomes}
                    variant={"default"}
                >
                    <img src="/images/Employee/AddIcon.svg" alt="AddIcon" />
                </Button>

                <button
                    onClick={() => {
                        onExportClick && onExportClick();
                    }}
                    className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                    aria-label="Export employees"
                    title="Export employees"
                >
                    <img src="/images/Employee/exportArrow.svg" alt="ExportIcon" />
                </button>
            </div>
        </div>
    );
});

export default TableToolbar;
