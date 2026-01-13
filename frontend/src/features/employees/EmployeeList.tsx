// EmployeeListView.tsx
import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { CommonTable } from "@/components/common-table/CommonTable";
import { getEmployeeColumns } from "@/components/common-table/columns/employeecolumns";
import EmployeeTableToolbar from "./EmployeeTableToolbar";
import { useEmployeeStore } from '@/stores/employeeStore';
import ExportEmployeeDialog from "./dialog/ExportDialog";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTableNewPagination, MetaShape } from "@/components/common-table/pagination/DataTableNewPagination";
import { ColumnDef, getCoreRowModel, getSortedRowModel, useReactTable } from "@tanstack/react-table";
import { EmptyCardState } from "../contacts/components/EmptyCard/EmptyState";
import showEmptyIconEmployees from "@/assets/Employee/tableListEmployees.svg"
import { useDebounce } from "../media-storage/hooks/useDebounce";
import { useQueryClient } from "@tanstack/react-query";
import { getEmployeesByPage, getEmployeesMetaData } from "@/api/Employee";
import { useTranslation } from "react-i18next";


type EmployeeApiResponse = {
    id: number;
    employee_id: string;
    first_name: string;
    last_name: string;
    work_email: string;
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
    work_email: string;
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
    work_email: emp.work_email,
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
    const [selectedEmployees, setSelectedEmployees] = useState<Employee[]>([]);
    const [exportDialogOpen, setExportDialogOpen] = useState(false);
    const debouncedSearch = useDebounce(searchedValue, 500);

    // ✅ Remove or comment out this hook - it conflicts with pagination
    // const { data, loading } = useEmployee({
    //     searchedValue: debouncedSearch,
    //     statusFilter,
    // });

    const [page, setPage] = useState(1);
    const [_metaData, setMetaData] = useState<{
        meta: any;
        links: any;
    } | null>(null);
    const queryClient = useQueryClient();
    const [loading, setLoading] = useState(false);
    const { i18n } = useTranslation();
    const { t } = useTranslation();
    // ✅ Memoize filters to prevent unnecessary refetches
    const filters = useMemo(() => ({
        search: debouncedSearch,
        status: statusFilter,
    }), [debouncedSearch, statusFilter]);

    // ✅ Invalidate queries when filters change
    useEffect(() => {
        queryClient.invalidateQueries({ queryKey: ["employees"] });
    }, [debouncedSearch, statusFilter, queryClient]);

    useEffect(() => {
        const selected = employeeData.filter(emp => selectedRows[emp.id]);
        setSelectedEmployees(selected);
    }, [selectedRows, employeeData]);

    // ✅ Remove this useEffect - pagination handles fetching
    // useEffect(() => {
    //     if (data) {
    //         setEmployeeData(data.map(mapEmployeeStatus));
    //     }
    // }, [data]);

    const toggleRow = (e: React.MouseEvent, row: Employee) => {
        e.stopPropagation();
        setSelectedRows(prev => {
            const newRows = { ...prev };
            if (newRows[row.id]) delete newRows[row.id];
            else newRows[row.id] = true;
            return newRows;
        });
    };

    const fetchEmployees = async () => {
        setLoading(true);
        try {
            const res = await getEmployeesByPage(page, {
                q: filters?.search || undefined,
                is_active:
                    filters?.status === "Active"
                        ? 1
                        : filters?.status === "Inactive"
                            ? 0
                            : undefined,
                lang: i18n.language,
            });

            setEmployeeData(res.map(mapEmployeeStatus));
        } finally {
            setLoading(false);
        }
    };


    const onStatusChangeSuccess = async (
        employeeId: number,
        newStatus: "Active" | "Inactive"
    ) => {
        setEmployeeData(prev =>
            prev.map(emp =>
                emp.id === employeeId ? { ...emp, status: newStatus } : emp
            )
        );

        await fetchEmployees();
    };
    useEffect(() => {
        fetchEmployees();
    }, [i18n.language]);


    const firstRecord = employeeData.length > 0 && employeeData[employeeData.length - 1];
    const employeeColumns = getEmployeeColumns({
        selectedRows,
        toggleRow,
        onStatusChangeSuccess,
        firstRecord
    }) as ColumnDef<Employee, any>[];

    const table = useReactTable({
        data: employeeData,
        columns: employeeColumns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        manualPagination: true,
    });

    // ✅ Show skeleton only on initial load
    if (loading && employeeData.length === 0) {
        return <EmployeeTableSkeleton />;
    }

    const showNotFound = employeeData.length === 0 && searchedValue.trim() !== "";

    return (
        <>
            <Card className="w-full rounded-none shadow-none border-none bg-white py-0 pt-1">
                <CardContent className="p-0">
                    <EmployeeTableToolbar />
                    {showNotFound ? (
                        <Card>
                            <p className="text-center text-gray-500 py-6">
                                {t('common.no_results_found')} "{searchedValue}"
                            </p>
                        </Card>
                    ) : employeeData.length === 0 && !loading ? (
                        <Card>
                            <EmptyCardState
                                imageSrc={showEmptyIconEmployees}
                                title={t('common.no_data_found')}
                            />
                        </Card>
                    ) : loading ? (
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
                        <CommonTable columns={employeeColumns} data={employeeData} />
                    )}
                </CardContent>
            </Card>

            {/* ✅ Always render pagination, not conditionally employeecolumns*/}
            <DataTableNewPagination
                table={table}
                page={page}
                setPage={(p) => {
                    setPage(p);
                    queryClient.invalidateQueries({
                        queryKey: ["employees", "page", p, filters],
                    });
                    const lastPage = useEmployeeStore.getState().metaData?.meta?.last_page ?? 1;

                    if (p < lastPage) {
                        queryClient.prefetchQuery({
                            queryKey: ["employees", "page", p + 1, filters],
                            queryFn: () => getEmployeesByPage(p + 1, {
                                q: filters.search || undefined,
                                is_active: filters.status === "Active" ? 1 :
                                    filters.status === "Inactive" ? 0 : undefined,

                                lang: i18n.language
                            }),
                        });

                    }
                }}
                fetchMeta={async (currentFilters) => {
                    const res = await getEmployeesMetaData({
                        q: currentFilters?.search || undefined,
                        is_active: currentFilters?.status === "Active" ? 1 :
                            currentFilters?.status === "Inactive" ? 0 : undefined,
                        lang: i18n.language,
                        limit: currentFilters?.limit,
                    });
                    if (res?.meta) {
                        setMetaData({ meta: res.meta, links: res.links });
                    }
                    return res as MetaShape;
                }}
                fetchPage={async (p: number, currentFilters) => {
                    setLoading(true);
                    try {
                        const res = await getEmployeesByPage(p, {
                            q: currentFilters?.search || undefined,
                            is_active: currentFilters?.status === "Active" ? 1 :
                                currentFilters?.status === "Inactive" ? 0 : undefined,
                            lang: i18n.language,
                            limit: currentFilters?.limit,
                        });
                        setEmployeeData(res.map(mapEmployeeStatus));
                        return { data: res, meta: null, links: null };
                    } finally {
                        setLoading(false);
                    }
                }}
                moduleKey="employees"
                filters={filters}
            />

            <ExportEmployeeDialog
                open={exportDialogOpen}
                setOpen={setExportDialogOpen}
                exportData={selectedEmployees.length > 0 ? selectedEmployees : employeeData}
            />
        </>
    );
};

export default EmployeeListView;