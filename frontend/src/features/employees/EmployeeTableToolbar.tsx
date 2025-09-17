import { Button } from "@/components/ui/button";
import { ChevronDown, Search } from "lucide-react";
import React, { useState, useEffect, useRef } from "react";
import { useEmployeeStore } from '@/stores/employeeStore';
import { useNavigate, useParams } from "@tanstack/react-router";

const statusList = ["All", "Active", "Inactive"];

type Props = {
    onExportClick?: () => void;
};

const EmployeeTableToolbar = React.memo(({ onExportClick }: Props) => {
    const { searchedValue, setSearchedValue, statusFilter, setStatusFilter } = useEmployeeStore();
    const [searchInput, setSearchInput] = useState(searchedValue);
    const [statusMenuOpen, setStatusMenuOpen] = useState(false);
    const menuRef = useRef(null);
    const navigate = useNavigate();
    const { identifier } = useParams({ strict: false });

    const handleAddemployee = () => {
        navigate({ to: `/${identifier}/employees/Addemployee/add` });
    };

    useEffect(() => {
        if (!statusMenuOpen) return;
        const handler = (e: MouseEvent) => {
            if (menuRef.current && !(menuRef.current as any).contains(e.target)) setStatusMenuOpen(false);
        };
        window.addEventListener("mousedown", handler);
        return () => window.removeEventListener("mousedown", handler);
    }, [statusMenuOpen]);

    return (
        <div className="flex justify-between items-center w-full p-3 flex-col lg:flex-row gap-3 lg:gap-0 bg-white">
            <div className="flex items-center gap-2">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" />
                    <input
                        type="text"
                        placeholder="Search Employee"
                        value={searchInput}
                        onChange={e => {
                            const value = e.target.value;
                            setSearchInput(value);
                            if (value === "") {
                                setSearchedValue("");
                            }
                        }}
                        onKeyDown={e => {
                            if (e.key === "Enter") setSearchedValue(searchInput);
                        }}
                        className="pl-10 pr-4 py-2 border border-gray-300 rounded-md w-64"
                    />
                </div>
                <div className="relative" ref={menuRef}>
                    <Button
                        variant="outline"
                        className="flex items-center"
                        onClick={() => setStatusMenuOpen(prev => !prev)}
                    >
                        {statusFilter === "All" ? "Status" : statusFilter}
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
                </div>
            </div>
            <div className="flex gap-2 items-center">
                <Button
                    className="p-2 border bg-[var(--crm-btn-color)] text-white rounded-lg"
                    onClick={handleAddemployee}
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
                {/* <button className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                    <IconFilter2 className="h-4 w-4" />
                </button> */}
            </div>
        </div>
    );
});

export default EmployeeTableToolbar;
