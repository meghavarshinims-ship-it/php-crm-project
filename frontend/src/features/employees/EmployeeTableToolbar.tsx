import { Button } from "@/components/ui/button";
import { ChevronDown, Search } from "lucide-react";
import React, { useState, useEffect, useRef } from "react";
import { useEmployeeStore } from '@/stores/employeeStore';
import { useNavigate, useParams } from "@tanstack/react-router";
import { usePermissionStore } from "@/stores/permissionStore";

const statusList = ["All", "Active", "Inactive"];

type Props = {
    onExportClick?: () => void;
};

const EmployeeTableToolbar = React.memo(({ onExportClick }: Props) => {
    const permission = usePermissionStore((state) => state.permissions);
    console.log(permission)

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

    useEffect(() => {
        const handler = setTimeout(() => {
            setSearchedValue(searchInput.trim());
        }, 500);

        return () => clearTimeout(handler);
    }, [searchInput]);

    return (
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between w-full p-4 bg-white">
            <div className="flex flex-col sm:flex-row gap-2 sm:items-center w-full lg:w-auto">
                {/* Search Field */}
                <div className="relative w-full sm:w-72">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                    <input
                        type="text"
                        placeholder="Search Employee"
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
                <div className="relative w-full sm:w-auto" ref={menuRef}>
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
                </div>
            </div>


            {/* Buttons Section */}

            <div className="flex gap-2 items-center w-full sm:w-auto justify-end">
                {permission.includes('employees.add') &&
                    <Button
                        className="p-2 bg-[var(--crm-btn-color)] text-white rounded-lg"
                        onClick={handleAddemployee}
                        variant={"default"}
                    >

                        <img src="/images/Employee/AddIcon.svg" alt="AddIcon" />
                    </Button>
                }
                <button
                    onClick={() => {
                        onExportClick && onExportClick();
                    }}
                    className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                    aria-label="Export employees"
                    title="Export employees"
                >
                    {/* <img src="/images/Employee/exportArrow.svg" alt="ExportIcon" /> */}
                    <svg width="14" height="15" viewBox="0 0 14 15" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M1 9.81428L1 12.4779C1 12.8816 1.15804 13.2687 1.43934 13.5542C1.72064 13.8396 2.10218 14 2.5 14H11.5C11.8978 14 12.2794 13.8396 12.5607 13.5542C12.842 13.2687 13 12.8816 13 12.4779V9.81428M7.00084 1V9.62511M7.00084 9.62511L10.4294 6.32949M7.00084 9.62511L3.57227 6.32949" stroke="#111322" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                </button>
            </div>

        </div>
    );
});

export default EmployeeTableToolbar;
