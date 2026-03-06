import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getServiceRequests } from '@/api/serviceRequest'
import { CommonTable } from '@/components/common-table/CommonTable'
import { ServiceRequestToolbar } from './ServiceRequestToolbar'
import { useServiceRequestColumns } from './ServiceRequestColumns'
import { useTranslation } from 'react-i18next'
import { Card, CardContent } from '@/components/ui/card'
import { EmptyCardState } from '@/features/contacts/components/EmptyCard/EmptyState'
import { useAuth } from '@/context/AuthContext'
import { useServiceRequestStore } from '@/stores/serviceRequestStore'
import { DataTableNewPagination } from '@/features/contacts/components/ContactTable/TableToolbar/DataTableNewPagination'
import { getCoreRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table'
import { Skeleton } from '@/components/ui/skeleton'
import NoDataFound from "@/assets/dashboard_emptyactivitites.svg"

export function ServiceRequestTableSkeleton() {
    return (
        <Card className="w-full rounded-none shadow-none border-none">
            <CardContent className="pl-1 md:pl-3 pr-0">
                <div className="space-y-4 animate-pulse">
                    <div className="flex justify-between items-center">
                        <div className="h-8 w-48 bg-gray-200 rounded" />
                        <div className="flex gap-2">
                            <div className="h-8 w-20 bg-gray-200 rounded" />
                        </div>
                    </div>
                    <div className="border rounded-lg overflow-hidden">
                        <div className="flex justify-between bg-gray-50 p-3">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <div key={i} className="h-4 w-28 bg-gray-200 rounded" />
                            ))}
                        </div>
                        {Array.from({ length: 6 }).map((_, rowIdx) => (
                            <div
                                key={rowIdx}
                                className="flex justify-between items-center p-3 border-t"
                            >
                                {Array.from({ length: 5 }).map((_, colIdx) => (
                                    <div
                                        key={colIdx}
                                        className="h-4 w-28 bg-gray-200 rounded"
                                    />
                                ))}
                            </div>
                        ))}
                    </div>
                    <div className="flex justify-between items-center mt-3">
                        <div className="h-4 w-32 bg-gray-200 rounded" />
                        <div className="flex gap-2">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <div
                                    key={i}
                                    className="h-8 w-8 bg-gray-200 rounded-md"
                                />
                            ))}
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

function ServiceRequestContentSkeleton() {
    return (
        <div className="divide-y pr-2 md:pr-3">
            <div className="border rounded-md">
                <div className="bg-[#F3F4F8] h-[50px] border-b">
                    <div className="grid grid-cols-6 gap-4 px-6 py-3">
                        {[...Array(6)].map((_, i) => (
                            <Skeleton key={i} className="h-4 w-20" />
                        ))}
                    </div>
                </div>
                {[...Array(6)].map((_, row) => (
                    <div key={row} className="grid grid-cols-6 gap-4 px-6 py-4">
                        {[...Array(6)].map((_, col) => (
                            <Skeleton key={col} className="h-4 w-24 bg-gray-200 rounded" />
                        ))}
                    </div>
                ))}
            </div>
        </div>
    );
}

const extractApiKey = (url?: string) => {
    if (!url || !url.includes('?')) return '';
    try {
        const queryString = url.split('?')[1];
        const searchParams = new URLSearchParams(queryString);
        return searchParams.get('access_key') || '';
        // return "uK8Z57pYE3rC9aXPbhijsdHqRTUNfAlOWv6c0zVI";
    } catch (e) {
        return '';
    }
}

export default function ServiceRequestTable() {
    const { t, i18n } = useTranslation()
    const { company, loading: authLoading } = useAuth()
    const {
        searchValue,
        cursor,
        setCursor,
        offset,
        setOffset,
        limit,
        setLimit,
        resetState
    } = useServiceRequestStore()

    const columns = useServiceRequestColumns()
    const apiKey = extractApiKey(company?.tickets_url || undefined)
    const isFirstRender = useRef(true)

    const [debouncedSearchValue, setDebouncedSearchValue] = useState(searchValue)

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchValue(searchValue)
        }, 500)
        return () => clearTimeout(timer)
    }, [searchValue])

    const currentPage = Math.floor(offset / limit) + 1;

    const { data: response, isLoading, isFetching, isError, error } = useQuery({
        queryKey: ['serviceRequests', apiKey, cursor, currentPage, limit, debouncedSearchValue, i18n.language],
        queryFn: () => getServiceRequests(apiKey, {
            search: debouncedSearchValue,
            cursor: cursor,
            page: currentPage,
            limit: limit,
            lang: i18n.language
        }),
        enabled: !authLoading && !!apiKey,
        placeholderData: (previousData) => previousData,
    })

    // Reset pagination when search changes
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }
        setCursor(null);
        setOffset(0);
    }, [searchValue, setCursor, setOffset]);

    // Reset store when unmounting
    useEffect(() => {
        return () => {
            if (!window.location.pathname.includes('/service-request')) {
                resetState();
            }
        };
    }, [resetState]);

    const records = useMemo(() => {
        return Array.isArray(response) ? response : (response?.data || [])
    }, [response])

    const meta = response?.meta || {
        total: records.length,
        per_page: limit,
        current_page: currentPage
    }

    const table = useReactTable({
        data: records,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        manualPagination: true,
    })

    if (isLoading && !records.length) {
        return <ServiceRequestTableSkeleton />
    }

    if (isError) {
        console.error("Service Request API Error:", error);
    }

    return (
        <Card className="w-full rounded-none shadow-none border-none py-0">
            <CardContent className="pl-1 md:pl-3 pr-0">
                <ServiceRequestToolbar />

                {isFetching && records.length > 0 ? (
                    <ServiceRequestContentSkeleton />
                ) : (
                    <div className='pr-2 md:pr-3'>
                        <CommonTable
                            columns={columns}
                            data={records}
                            disableRowClick={true}
                            emptyState={
                                <EmptyCardState
                                    title={t('common.no_data_found')}
                                    imageSrc={NoDataFound}
                                    description={t('service_request.no_data_description')}
                                />
                            }
                        />
                    </div>
                )}

                <DataTableNewPagination
                    table={table}
                    cursor={cursor}
                    setCursor={setCursor}
                    offset={offset}
                    setOffset={setOffset}
                    meta={meta}
                    isLoading={isLoading || isFetching}
                    limit={limit}
                    setLimit={setLimit}
                />
            </CardContent>
        </Card>
    )
}
