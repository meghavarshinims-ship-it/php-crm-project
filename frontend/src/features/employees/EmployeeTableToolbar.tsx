import { Button } from "@/components/ui/button";
import { ChevronDown, Download, Search } from "lucide-react";
import React, { useState, useEffect, useRef } from "react";
import { useEmployeeStore } from '@/stores/employeeStore';
import { useNavigate, useParams } from "@tanstack/react-router";
import { usePermissionStore } from "@/stores/permissionStore";
import { handleExport } from "./dialog/ExportDialog";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import ExportImportDialog from "../contacts/components/ContactTable/dialogs/ExportImportDialog";
import { useTranslation } from "react-i18next";


// type Props = {
//     onExportClick?: () => void;
// };

const EmployeeTableToolbar = React.memo(() => {
     const { t } = useTranslation();
     const statusList = [t('common.all'), t('common.active'), t('common.inactive')];
    const permission = usePermissionStore((state) => state.permissions);

    const { searchedValue, setSearchedValue, statusFilter, setStatusFilter } = useEmployeeStore();
    const [searchInput, setSearchInput] = useState(searchedValue);
    const [statusMenuOpen, setStatusMenuOpen] = useState(false);
    const [openImportExport, setOpenImportExport] = useState(false)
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
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between w-full pb-3 bg-white">
            <div className="flex flex-col sm:flex-row gap-2 sm:items-center w-full lg:w-auto">
                {/* Search Field */}
                <div className="relative w-full sm:w-72">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                    <input
                        type="text"
                        placeholder={t('employee.search_employee')}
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
                        className="h-10 w-full sm:w-auto flex items-center justify-between text-sm bg-white"
                        onClick={() => setStatusMenuOpen(prev => !prev)}
                    >
                        {statusFilter === "" ? t('common.status') : statusFilter}
                        <ChevronDown className="h-4 w-4 ml-2" />
                    </Button>

                    {statusMenuOpen && (
                        <div className="absolute mt-2 left-0 z-20 bg-white rounded-md border w-36 shadow-lg">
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
                <TooltipProvider delayDuration={150}>
                    {permission.includes("employees.add") && (
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    className="p-2 bg-[var(--crm-btn-color)] text-white rounded-md"
                                    onClick={handleAddemployee}
                                    variant="default"
                                >
                                    <img src="/images/Employee/AddIcon.svg" alt="AddIcon" />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent side="top" align="center">
                                <p>{t('employee.add_employee')}</p>
                            </TooltipContent>
                        </Tooltip>
                    )}

                    <Tooltip>
                        <TooltipTrigger asChild>
                            <button
                                onClick={() => {
                                    setOpenImportExport(true)
                                }}
                                className="p-2 border border-gray-300 rounded-md hover:bg-gray-50"
                                aria-label="Import employees"
                            >
                                <Download className="w-4 h-4" />
                            </button>
                        </TooltipTrigger>
                        <TooltipContent side="top" align="center">
                            <p>Import Employees</p>
                        </TooltipContent>
                    </Tooltip>
                    
                   <Tooltip>
                        <TooltipTrigger asChild>
                            <button
                                onClick={() => handleExport("CSV",searchInput,statusFilter)}
                                className="p-2 border border-gray-300 rounded-md hover:bg-gray-50"
                                aria-label="Export employees"
                            >
                                <svg
                                    width="16"
                                    height="16"
                                    viewBox="0 0 14 16"
                                    fill="none"
                                    xmlns="http://www.w3.org/2000/svg"
                                >
                                    <path
                                        d="M0.949463 10.4237V13.2131C0.949463 13.6359 1.10883 14.0413 1.3925 14.3402C1.67618 14.6391 2.06092 14.8071 2.4621 14.8071H11.5379C11.9391 14.8071 12.3238 14.6391 12.6075 14.3402C12.8912 14.0413 13.0505 13.6359 13.0505 13.2131V10.4237M7.00056 10.2257L7.00056 1.19336M7.00056 1.19336L3.54311 4.64457M7.00056 1.19336L10.458 4.64457"
                                        stroke="#111322"
                                        strokeWidth="1.3"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    />
                                </svg>
                            </button>
                        </TooltipTrigger>
                        <TooltipContent side="top" align="center">
                            <p>{t('employee.export_employees')}</p>
                        </TooltipContent>
                    </Tooltip>


                    <Tooltip>
                        <TooltipTrigger asChild>
                            <button
                                onClick={() => {
                                    setOpenImportExport(true)
                                }}
                                className="p-2 border border-gray-300 rounded-md hover:bg-gray-50"
                                aria-label={t("employee.import_employees")}
                            >   
                                <Download className="w-4 h-4" />
                            </button>
                        </TooltipTrigger>
                        <TooltipContent side="top" align="center">
                            <p>{t('employee.import_employees')}</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            </div>
            <ExportImportDialog open={openImportExport} setOpen={setOpenImportExport} mode={"import"} moduleName="employees" />
        </div>
    );
});

export default EmployeeTableToolbar;
