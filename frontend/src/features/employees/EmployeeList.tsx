import React, { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { CommonTable, CustomFooter } from "@/components/common-table/CommonTable"
import { getEmployeeColumns } from "@/components/common-table/columns/employeecolumns"
import EmployeeTableToolbar from "./EmployeeTableToolbar"
import { useEmployeeStore } from '@/stores/employeeStore'
import { getEmployees } from "@/api/Opportunity"
import CommonLoader from "@/components/common-table/commonLoader/CommonLoader"
import ExportEmployeeDialog from "./dialog/ExportDialog"
import { searchEmployees } from "@/api/Employee"
import { Skeleton } from "@/components/ui/skeleton"
import { DataTableNewPagination } from "@/components/common-table/pagination/DataTableNewPagination"
import { ColumnDef, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from "@tanstack/react-table"

type Employee = {
    id: number;
    profile_picture: string | null;
    personal_email: string;
    job_title: string;
    first_name: string;
    last_name: string;
    employeeId: string;
    city: string;
    state: string;
    country: string;
    // is_active: string;
    status: string;
};

function EmployeeTableSkeleton() {
    return (
        <Card className="w-full rounded-xl shadow-sm bg-white">
            <CardContent className="p-0">
                {/* Toolbar skeleton */}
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
    )
}

const EmployeeListView = () => {
    const [selectedRows, setSelectedRows] = useState<Record<number, boolean>>({})
    const [employeeData, setEmployeeData] = useState<Employee[]>([]);
    // const setEmployees = useEmployeeStore((state) => state.setEmployees)
    const { searchedValue, statusFilter } = useEmployeeStore()
    const [loading, setLoading] = useState<boolean>(true);
    const [selectedEmployees, setSelectedEmployees] = useState<Employee[]>([]);
    const [exportDialogOpen, setExportDialogOpen] = useState(false);

    useEffect(() => {
        const selected = employeeData.filter(emp => selectedRows[emp.id]);
        setSelectedEmployees(selected);
    }, [selectedRows, employeeData]);

    // const allSelected = employeeData.length > 0 && employeeData.every(emp => selectedRows[emp.id])

    // const toggleSelectAll = () => {
    //     setSelectedRows(allSelected ? {} : Object.fromEntries(employeeData.map(emp => [emp.id, true])))
    // }

    const toggleRow = (e: React.MouseEvent, row: any) => {
        e.stopPropagation();
        setSelectedRows(prev => {
            const newRows = { ...prev }
            if (newRows[row.id]) delete newRows[row.id]
            else newRows[row.id] = true
            return newRows
        })
    }

    useEffect(() => {
        const fetchEmployees = async () => {
            setLoading(true);
            try {
                if (searchedValue.trim() === "") {
                    const allEmployees = await getEmployees();
                    const filtered = allEmployees.filter((emp: any) =>
                        statusFilter === "All" || emp.status === statusFilter
                    );
                    setEmployeeData(filtered);
                } else {
                    const searchedEmployees = await searchEmployees(searchedValue.trim());
                    const mapped = searchedEmployees.map((emp: any) => ({
                        id: emp.id,
                        employeeId: emp.employee_id,
                        first_name: emp.first_name,
                        last_name: emp.last_name,
                        personal_email: emp.personal_email,
                        job_title: emp.job_title,
                        city: emp.city?.name || "-",
                        profile_picture: emp.profile_picture || null,
                        status: emp.is_active === false ? "Inactive" : "Active",
                    })).filter((emp: any) =>
                        statusFilter === "All" || emp.status === statusFilter
                    );
                    setEmployeeData(mapped);
                }
            } catch (error) {
                console.error("Failed to fetch/search employees", error);
                setEmployeeData([]);
            } finally {
                setLoading(false);
            }
        };

        fetchEmployees();
    }, [searchedValue, statusFilter]);

    useEffect(() => {
        const allEmployees = useEmployeeStore.getState().employees;

        const filtered = allEmployees.filter(emp =>
            (statusFilter === "All" || emp.status === statusFilter) &&
            (searchedValue === "" ||
                emp.first_name.toLowerCase().includes(searchedValue.toLowerCase()) ||
                emp.last_name.toLowerCase().includes(searchedValue.toLowerCase()) ||
                emp.employeeId.toLowerCase().includes(searchedValue.toLowerCase()))
        );
        setEmployeeData(filtered);
    }, [searchedValue, statusFilter]);
    // const employeeColumns = getEmployeeColumns({ selectedRows, toggleRow, })
    const employeeColumns = getEmployeeColumns({ selectedRows, toggleRow }) as ColumnDef<Employee, any>[];


    const table = useReactTable({
        data: employeeData,
        columns: employeeColumns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
    })


    if (loading) {
        return <EmployeeTableSkeleton />
    }

    return (
        <>
            <Card className="w-full rounded-xl shadow-sm bg-white py-0 pt-1">
                <CardContent className="p-0">
                    <EmployeeTableToolbar onExportClick={() => setExportDialogOpen(true)} />
                    {employeeData.length === 0 ? (
                        <div className="text-center text-muted-foreground h-[150px] flex items-center justify-center">
                            <p className="text-sm mt-2">No employees found.</p>
                            {loading && <CommonLoader />}
                        </div>
                    ) : (
                        <CommonTable columns={employeeColumns} data={employeeData} />
                    )}
                </CardContent>
            </Card>
            {employeeData.length > 0 && <DataTableNewPagination table={table} children={<CustomFooter />} />}
            <ExportEmployeeDialog
                open={exportDialogOpen}
                // setOpen={setExportDialogOpen}
                setOpen={(value) => {
                    console.log('Dialog open changed:', value);
                    setExportDialogOpen(value);
                }}
                exportData={selectedEmployees.length > 0 ? selectedEmployees : employeeData}
            />
        </>
    )
}
export default EmployeeListView
