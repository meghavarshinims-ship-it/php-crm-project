import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getServiceRequests } from '@/api/serviceRequest'
import { CommonTable } from '@/components/common-table/CommonTable'
import { ServiceRequestToolbar } from './ServiceRequestToolbar'
import { useServiceRequestColumns } from './ServiceRequestColumns'
import { useTranslation } from 'react-i18next'
import { Card, CardContent } from '@/components/ui/card'
import { EmptyCardState } from '@/features/contacts/components/EmptyCard/EmptyState'
import { useAuth } from '@/context/AuthContext'

export function ServiceRequestTableSkeleton() {
    return (
        <Card className="w-full rounded-none shadow-none border-none mt-4">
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
                </div>
            </CardContent>
        </Card>
    );
}

const extractApiKey = (url?: string) => {
    if (!url || !url.includes('?')) return '';
    try {
        const queryString = url.split('?')[1];
        const searchParams = new URLSearchParams(queryString);
        return searchParams.get('access_key') || '';
    } catch (e) {
        return '';
    }
}

export default function ServiceRequestTable() {
    const { t } = useTranslation()
    const { company, loading: authLoading } = useAuth()
    const [searchValue, setSearchValue] = useState('')
    const columns = useServiceRequestColumns()

    const apiKey = extractApiKey(company?.tickets_url || undefined)

    const { data: response, isLoading, isError, error } = useQuery({
        queryKey: ['serviceRequests', apiKey],
        queryFn: () => getServiceRequests(apiKey),
        // We always enable the query if auth is not loading, 
        // to ensure the API call is visible in the Network tab for debugging.
        enabled: !authLoading
    })

    if (isLoading || authLoading) {
        return <ServiceRequestTableSkeleton />
    }

    // Handing API error or empty data
    if (isError) {
        console.error("Service Request API Error:", error);
    }

    const records = Array.isArray(response) ? response : (response?.data || [])

    const filteredRecords = records.filter((record: any) =>
        (record.email || '').toLowerCase().includes(searchValue.toLowerCase()) ||
        (record.summary || '').toLowerCase().includes(searchValue.toLowerCase()) ||
        (record.description || '').toLowerCase().includes(searchValue.toLowerCase())
    )

    return (
        <div className='flex flex-col h-full bg-white rounded-lg mt-4 px-2 sm:px-4 text-left'>
            <ServiceRequestToolbar
                searchValue={searchValue}
                setSearchValue={setSearchValue}
            />
            <div className='flex-1 overflow-auto'>
                <CommonTable
                    columns={columns}
                    data={filteredRecords}
                    disableRowClick={true}
                    emptyState={
                        <EmptyCardState
                            title={t('common.no_data_found')}
                            description={t('service_request.no_data_description')}
                        />
                    }
                />
            </div>
        </div>
    )
}
