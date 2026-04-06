import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { CommonTable } from "@/components/common-table/CommonTable";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTableNewPagination } from "@/components/common-table/pagination/DataTableNewPagination";
import { ColumnDef, getCoreRowModel, getSortedRowModel, useReactTable } from "@tanstack/react-table";
import { useTranslation } from "react-i18next";
import { getReportSchedules } from "@/api/reportScheduleApi";
import { getReportScheduleColumns, ReportSchedule } from "@/components/common-table/columns/reportScheduleColumns";
import ReportSchedulesTableToolbar from "./ReportSchedulesTableToolbar";
import { useNavigate, useParams } from "@tanstack/react-router";

function TableContentSkeleton() {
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

const ReportSchedulesList = () => {
    const [data, setData] = useState<ReportSchedule[]>([]);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { identifier } = useParams({ strict: false }) as any;

    React.useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1); // Reset page on new search
        }, 500);
        return () => clearTimeout(handler);
    }, [search]);

    const onStatusChangeSuccess = (id: number, newStatus: boolean) => {
        setData(prev => prev.map(item => item.id === id ? { ...item, is_active: newStatus } : item));
    };

    const onDeleteSuccess = () => {
        setPage(1);
    };

    const columns = getReportScheduleColumns({
        onStatusChangeSuccess,
        onDeleteSuccess
    }) as ColumnDef<ReportSchedule, any>[];

    const table = useReactTable({
        data,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        manualPagination: true,
    });

    return (
        <React.Fragment>
            <Card className="w-full rounded-none shadow-none border-none bg-white py-0 pt-1">
                <CardContent className="p-0">
                    <ReportSchedulesTableToolbar search={search} setSearch={setSearch} />
                    {loading ? (
                        <div className="border rounded-md">
                            <div className="bg-[#F3F4F8] h-[50px] border-b">
                                <div className="grid grid-cols-6 gap-4 px-6 py-3">
                                    {[...Array(6)].map((_, i) => (
                                        <Skeleton key={i} className="h-4 w-20" />
                                    ))}
                                </div>
                            </div>
                            <TableContentSkeleton />
                        </div>
                    ) : (
                        <CommonTable 
                            columns={columns} 
                            data={data} 
                            onRowClick={(row) => navigate({ to: `/${identifier}/report-schedules/edit/${row.id}` })}
                            emptyState={
                                <p className="text-center text-gray-500 py-6 text-[15px]">
                                    {t("common.no_results_found", "No results found")} {search && `"${search}"`}
                                </p>
                            }
                        />
                    )}
                </CardContent>
            </Card>

            <DataTableNewPagination
                table={table}
                page={page}
                setPage={setPage}
                moduleKey="report_schedules"
                filters={{ limit: 25, search: debouncedSearch }}
                usePageMeta={true}
                onLoadingChange={setLoading}
                onPageData={setData}
                fetchPage={async (p, currentFilters) => {
                    const response = await getReportSchedules({
                        page: p,
                        q: currentFilters?.search || undefined,
                        limit: currentFilters?.limit,
                    });

                    const isDirectArray = Array.isArray(response);
                    
                    return {
                        data: isDirectArray ? response : (response?.data || []),
                        meta: isDirectArray ? undefined : (response?.meta || response?.pagination),
                        links: isDirectArray ? undefined : response?.links,
                    };
                }}
            />
        </React.Fragment>
    );
};

export default ReportSchedulesList;
