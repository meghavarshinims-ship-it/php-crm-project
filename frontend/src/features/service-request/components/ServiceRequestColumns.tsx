import { useMemo } from 'react'
import { ColumnDef } from '@tanstack/react-table'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'

export function useServiceRequestColumns() {
    const { t } = useTranslation()

    return useMemo<ColumnDef<any>[]>(
        () => [
            {
                accessorKey: 'email',
                header: t('service_request.email'),
            },
            {
                accessorKey: 'summary',
                header: t('service_request.summary'),
            },
            {
                accessorKey: 'description',
                header: t('service_request.description'),
            },
            {
                accessorKey: 'category_name',
                header: t('service_request.category'),
                cell: ({ row }) => row.original.category_name || row.original.category,
            },
            {
                accessorKey: 'priority',
                header: t('service_request.priority'),
                cell: ({ row }) => {
                    const priority = row.original.priority
                    let color = 'bg-gray-500'
                    let label = t('common.low')

                    if (priority === '1') {
                        color = 'bg-blue-500'
                        label = t('common.low')
                    } else if (priority === '2') {
                        color = 'bg-orange-500'
                        label = t('common.medium')
                    } else if (priority === '3') {
                        color = 'bg-red-500'
                        label = t('common.high')
                    }

                    return <Badge className={`${color} text-white`}>{label}</Badge>
                },
            },
        ],
        [t]
    )
}
