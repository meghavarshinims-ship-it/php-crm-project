import React, { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { CommonTable } from "@/components/common-table/CommonTable"
import { getEmployeeColumns } from "@/components/common-table/columns/employeecolumns"
import EmployeeTableToolbar from "./EmployeeTableToolbar"
import { useEmployeeStore } from '@/stores/employeeStore'
import { getEmployees } from "@/api/Opportunity"
import CommonLoader from "@/components/common-table/commonLoader/CommonLoader"
import ExportEmployeeDialog from "./dialog/ExportDialog"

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

const EmployeeListView = () => {
    const [selectedRows, setSelectedRows] = useState<Record<number, boolean>>({})
    const [employeeData, setEmployeeData] = useState<Employee[]>([]);
    const setEmployees = useEmployeeStore((state) => state.setEmployees)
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
            try {
                setLoading(true);
                const apiData = await getEmployees();
                // console.log(apiData, "apiData");

                const mappedData = apiData
                    .filter((emp: any) => emp != null)
                    .map((emp: any) => ({
                        id: emp.id,
                        employeeId: emp.employee_id || "",
                        first_name: emp.first_name || "",
                        last_name: emp.last_name || "",
                        personal_email: emp.personal_email || "",
                        job_title: emp.job_title || "",
                        city: emp.city?.name || "-",
                        profile_picture: emp.profile_picture || null,
                        status: emp.is_active === false ? "Inactive" : "Active",
                    }))
                    .filter((emp: any) => emp.first_name && emp.last_name && emp.employeeId);

                setEmployees(mappedData);
                setEmployeeData(mappedData);
            } catch (error) {
                console.error("Failed to fetch employees:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchEmployees();
    }, [setEmployees]);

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
    const employeeColumns = getEmployeeColumns({ selectedRows, toggleRow, })

    return (
        <>
            <Card className="w-full rounded-xl shadow-sm bg-white">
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
