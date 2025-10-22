// EmployeeListView.tsx
import React, { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { CommonTable } from "@/components/common-table/CommonTable";
import { getEmployeeColumns } from "@/components/common-table/columns/employeecolumns";
import EmployeeTableToolbar from "./EmployeeTableToolbar";
import { useEmployeeStore } from '@/stores/employeeStore';
import ExportEmployeeDialog from "./dialog/ExportDialog";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTableNewPagination, MetaShape } from "@/components/common-table/pagination/DataTableNewPagination";
import { ColumnDef, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from "@tanstack/react-table";
import { EmptyCardState } from "../contacts/components/EmptyCard/EmptyState";
import showEmptyIconEmployees from "@/assets/Employee/tableListEmployees.svg"
import { useEmployee } from "@/hooks/useEmployees";
import { useDebounce } from "../media-storage/hooks/useDebounce";
import { useQueryClient } from "@tanstack/react-query";
import { getEmployeesByPage, getEmployeesMetaData } from "@/api/Employee";

type EmployeeApiResponse = {
    id: number;
    employee_id: string;
    first_name: string;
    last_name: string;
    personal_email: string;
    job_title: string;
    city?: { name?: string };
    state?: { name?: string };
    country?: { name?: string };
    profile_picture?: string | null;
    is_active?: boolean | null;
};

type Employee = {
    id: number;
    employeeId: string;
    first_name: string;
    last_name: string;
    personal_email: string;
    job_title: string;
    city: string;
    state: string;
    country: string;
    profile_picture: string | null;
    status: string;
};

const mapEmployeeStatus = (emp: EmployeeApiResponse): Employee => ({
    id: emp.id,
    employeeId: emp.employee_id,
    first_name: emp.first_name,
    last_name: emp.last_name,
    personal_email: emp.personal_email,
    job_title: emp.job_title,
    city: emp.city?.name ?? "-",
    state: emp.state?.name ?? "-",
    country: emp.country?.name ?? "-",
    profile_picture: emp.profile_picture ?? null,
    status: emp.is_active === false ? "Inactive" : "Active",
});

function EmployeeTableSkeleton() {
    return (
        <Card className="w-full rounded-xl shadow-sm bg-white">
            <CardContent className="p-0">
                <div className="flex items-center justify-between p-4 border-b">
                    <Skeleton className="h-8 w-40" />
                    <div className="flex gap-2">
                        <Skeleton className="h-8 w-24" />
                        <Skeleton className="h-8 w-24" />
                    </div>
                </div>

                {/* Table header skeleton */}
                <div className="grid grid-cols-6 gap-4 px-6 py-3 border-b">
                    {[...Array(6)].map((_, i) => (
                        <Skeleton key={i} className="h-4 w-20" />
                    ))}
                </div>

                {/* Table rows skeleton */}
                <div className="divide-y">
                    {[...Array(6)].map((_, row) => (
                        <div key={row} className="grid grid-cols-6 gap-4 px-6 py-4">
                            {[...Array(6)].map((_, col) => (
                                <Skeleton key={col} className="h-4 w-24" />
                            ))}
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}

function EmployeeTableContentSkeleton() {
    return (
        <div className="divide-y">
            {[...Array(6)].map((_, row) => (
                <div key={row} className="grid grid-cols-6 gap-4 px-6 py-4">
                    {[...Array(6)].map((_, col) => (
                        <Skeleton key={col} className="h-4 w-24" />
                    ))}
                </div>
            ))}
        </div>
    );
}

const EmployeeListView = () => {
    const [selectedRows, setSelectedRows] = useState<Record<number, boolean>>({});
    const [employeeData, setEmployeeData] = useState<Employee[]>([]);
    const { searchedValue, statusFilter } = useEmployeeStore();
    // const [loading, setLoading] = useState(true); // Initial loading
    // const [searchLoading, setSearchLoading] = useState(false); // Search-only loading
    const [selectedEmployees, setSelectedEmployees] = useState<Employee[]>([]);
    const [exportDialogOpen, setExportDialogOpen] = useState(false);
    const debouncedSearch = useDebounce(searchedValue, 500);
    const { data, loading } = useEmployee({
        searchedValue: debouncedSearch,
        statusFilter,
    });
    const [page, setPage] = useState(1);
    const [metaData, setMetaData] = useState<{
        meta: any;
        links: any;
    } | null>(null);
    const queryClient = useQueryClient();


    useEffect(() => {
        // Update selected list when selectedRows or employeeData change
        const selected = employeeData.filter(emp => selectedRows[emp.id]);
        setSelectedEmployees(selected);
    }, [selectedRows, employeeData]);

    useEffect(() => {
        if (data) {
            setEmployeeData(data.map(mapEmployeeStatus));
        }
    }, [data]);

    const toggleRow = (e: React.MouseEvent, row: Employee) => {
        e.stopPropagation();
        setSelectedRows(prev => {
            const newRows = { ...prev };
            if (newRows[row.id]) delete newRows[row.id];
            else newRows[row.id] = true;
            return newRows;
        });
    };

    // useEffect(() => {
    //     const fetchEmployees = async () => {
    //         // Only show full skeleton on initial load
    //         if (isInitialLoad) {
    //             setLoading(true);
    //         } else {
    //             // Show search loading for subsequent searches
    //             setSearchLoading(true);
    //         }

    //         try {
    //             // Map status text to is_active param: Active -> 1, Inactive -> 0, All -> undefined
    //             let isActiveParam: number | undefined;
    //             if (statusFilter === "Active") isActiveParam = 1;
    //             else if (statusFilter === "Inactive") isActiveParam = 0;
    //             else isActiveParam = undefined;

    //             // Call API with q and/or is_active as params
    //             const allEmployeesRaw: EmployeeApiResponse[] = await searchEmployees({
    //                 q: searchedValue.trim() || undefined,
    //                 is_active: isActiveParam,
    //             });

    //             const mappedEmployees = allEmployeesRaw.map(mapEmployeeStatus);
    //             setEmployeeData(mappedEmployees);
    //         } catch (error) {
    //             console.error("Failed to fetch employees", error);
    //             setEmployeeData([]);
    //         } finally {
    //             if (isInitialLoad) {
    //                 setLoading(false);
    //                 setIsInitialLoad(false);
    //             } else {
    //                 setSearchLoading(false);
    //             }
    //         }
    //     };

    //     fetchEmployees();
    // }, [searchedValue, statusFilter, isInitialLoad]);

    const onStatusChangeSuccess = (employeeId: number, newStatus: "Active" | "Inactive") => {
        setEmployeeData(prev =>
            prev.map(emp =>
                emp.id === employeeId ? { ...emp, status: newStatus } : emp
            )
        );
    };

    const firstRecord = data.length > 0 && data[data.length - 1]
    const employeeColumns = getEmployeeColumns({ selectedRows, toggleRow, onStatusChangeSuccess, firstRecord }) as ColumnDef<Employee, any>[];


    const table = useReactTable({
        data: employeeData,
        columns: employeeColumns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
    });

    if (loading) return <EmployeeTableSkeleton />;

    const showNotFound = employeeData.length === 0 && searchedValue.trim() !== "";
    const filters = {
        search: debouncedSearch,
        status: statusFilter,
    };
    return (
        <>
            <Card className="w-full rounded-xl shadow-sm bg-white py-0 pt-1">
                <CardContent className="p-0">
                    <EmployeeTableToolbar />
                    {showNotFound ? (
                        <Card>
                            <p className="text-center text-gray-500 py-6">
                                {`No results found for "${searchedValue}"`}
                            </p>
                        </Card>
                    ) : employeeData.length === 0 ? (
                        <Card>
                            {/* <p className="text-center text-gray-500 py-6">No data found</p> */}
                            <EmptyCardState
                                imageSrc={showEmptyIconEmployees}
                                title="No data found"
                            />
                        </Card>
                    ) : loading ? (
                        // Show only table content skeleton during search
                        <div className="border rounded-md">
                            <div className="bg-[#F3F4F8] h-[50px] border-b">
                                <div className="grid grid-cols-6 gap-4 px-6 py-3">
                                    {[...Array(6)].map((_, i) => (
                                        <Skeleton key={i} className="h-4 w-20" />
                                    ))}
                                </div>
                            </div>
                            <EmployeeTableContentSkeleton />
                        </div>
                    ) : (
                        <CommonTable columns={employeeColumns} data={employeeData} disableRowClick={false} />
                    )}
                </CardContent>
            </Card>

            {employeeData.length > 0 && !loading && (
                <DataTableNewPagination
                    table={table}
                    page={page}
                    setPage={(p) => {
                        setPage(p);
                        const lastPage = metaData?.meta?.last_page ?? 1;
                        if (p < lastPage) {
                            queryClient.prefetchQuery({
                                queryKey: ["employees", "page", p + 1, filters],
                                queryFn: () => getEmployeesByPage(p + 1), // Your API should handle filters internally
                            });
                        }
                    }}
                    fetchMeta={async (currentFilters) => {
                        // ✅ Pass filters to meta API call
                        const res = await getEmployeesMetaData({
                            q: currentFilters?.search || undefined,
                            is_active: currentFilters?.status === "Active" ? 1 :
                                currentFilters?.status === "Inactive" ? 0 : undefined,
                        });
                        if (res?.meta) {
                            setMetaData({ meta: res.meta, links: res.links });
                        }
                        return res as MetaShape;
                    }}
                    fetchPage={async (p: number, currentFilters) => {
                        // ✅ Pass filters to page API call
                        const res = await getEmployeesByPage(p, {
                            q: currentFilters?.search || undefined,
                            is_active: currentFilters?.status === "Active" ? 1 :
                                currentFilters?.status === "Inactive" ? 0 : undefined,
                        });
                        setEmployeeData(res.map(mapEmployeeStatus));
                        return res;
                    }}
                    moduleKey="employees"
                    filters={filters} // ✅ Add this
                />
            )}

            <ExportEmployeeDialog
                open={exportDialogOpen}
                setOpen={setExportDialogOpen}
                exportData={selectedEmployees.length > 0 ? selectedEmployees : employeeData}
            />
        </>
    );
};

export default EmployeeListView;