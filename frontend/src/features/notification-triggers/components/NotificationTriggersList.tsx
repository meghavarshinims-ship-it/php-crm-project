import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { CommonTable } from "@/components/common-table/CommonTable";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTableNewPagination } from "@/components/common-table/pagination/DataTableNewPagination";
import { ColumnDef, getCoreRowModel, getSortedRowModel, useReactTable } from "@tanstack/react-table";
// import { useDebounce } from "@/features/media-storage/hooks/useDebounce";
import { useTranslation } from "react-i18next";
import { getNotificationTriggers } from "@/api/notificationTriggers";
import { getNotificationTriggerColumns, NotificationTrigger } from "@/components/common-table/columns/notificationTriggerColumns";
import NotificationTriggersTableToolbar from "./NotificationTriggersTableToolbar";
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

const NotificationTriggersList = () => {
    const [data, setData] = useState<NotificationTrigger[]>([]);
    // const [search, setSearch] = useState("");
    // const debouncedSearch = useDebounce(search, 500);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(false);
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { identifier } = useParams({ strict: false }) as any;

    // const filters = useMemo(() => ({
    //     search: debouncedSearch,
    // }), [debouncedSearch]);

    const onStatusChangeSuccess = (id: number, newStatus: number | boolean) => {
        setData(prev => prev.map(item => item.id === id ? { ...item, record_status: newStatus } : item));
    };

    const onDeleteSuccess = () => {
        // Trigger a refresh of the page or just filter out. With pagination, better to refresh.
        // We can force a re-render or table fetch by modifying page or a refresh toggle state.
        setPage(1);
    };

    const columns = getNotificationTriggerColumns({
        onStatusChangeSuccess,
        onDeleteSuccess
    }) as ColumnDef<NotificationTrigger, any>[];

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
                    {/* <NotificationTriggersTableToolbar search={search} setSearch={setSearch} /> */}
                    <NotificationTriggersTableToolbar />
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
                            onRowClick={(row) => navigate({ to: `/${identifier}/notification-triggers/edit/${row.id}` })}
                            emptyState={
                                <p className="text-center text-gray-500 py-6 text-[15px]">
                                    {/* {t('common.no_results_found')} {search && `"${search}"`} */}
                                    {t('common.no_results_found')}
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
                moduleKey="notification_triggers"
                filters={{ limit: 25 }}
                usePageMeta={true}
                onLoadingChange={setLoading}
                onPageData={setData}
                fetchPage={async (p, currentFilters) => {
                    const response = await getNotificationTriggers({
                        page: p,
                        q: currentFilters?.search || undefined,
                        limit: currentFilters?.limit,
                    });

                    // Handle different possible API wrapper structures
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

export default NotificationTriggersList;
