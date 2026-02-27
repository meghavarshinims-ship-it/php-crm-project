import { useMemo } from 'react'
import { ColumnDef } from '@tanstack/react-table'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'

const avatarPalette = [
    'bg-[#F5F8FF] text-[var(--crm-btn-color)]',
    'bg-[#FAFAFF] text-[#5925DC]',
    'bg-[#FFFAF5] text-[#C4320A]',
    'bg-[#F6FEF9] text-[#027A48]',
    'bg-[#FFF6FB] text-[#C11574]',
    'bg-[#FFF8E7] text-[#B54708]',
    'bg-[#F4F8FF] text-[#1D4ED8]'
]

export function useServiceRequestColumns() {
    const { t } = useTranslation()

    return useMemo<ColumnDef<any>[]>(
        () => [
            // {
            //     accessorKey: 'ticket_no',
            //     header: () => <div className="text-black font-bold cursor-pointer flex items-center gap-1 mb-1">{t('service_request.ticket_no', 'Ticket No')}</div>,
            // },
            {
                accessorKey: 'contact',
                header: () => <div className='text-black font-bold cursor-pointer flex items-center gap-1 mb-1'>{t('service_request.contact', 'Contact')}</div>,
                cell: ({ row }) => {
                    const contact = row.original.contact
                    const ticketNo = parseInt(row.original.ticket_no) || 0
                    const paletteIndex = ticketNo % avatarPalette.length
                    const colorClasses = avatarPalette[paletteIndex]

                    return (
                        <div className='flex items-center gap-2'>
                            <Avatar>
                                <AvatarFallback className={cn("font-normal", colorClasses)}>
                                    {contact?.charAt(0).toUpperCase()}
                                </AvatarFallback>
                            </Avatar>
                            <span className="text-xs font-semibold text-[#64676E]">{contact}</span>
                        </div>
                    )
                }
            },
            {
                accessorKey: 'summary',
                header: () => <div className='text-black font-bold cursor-pointer flex items-center gap-1 mb-1'>{t('service_request.summary', 'Summary')}</div>,
            },
            {
                accessorKey: 'assignee',
                header: () => <div className='text-black font-bold cursor-pointer flex items-center gap-1 mb-1'>{t('service_request.assignee', 'Assignee')}</div>,
            },
            {
                accessorKey: 'organization',
                header: () => <div className='text-black font-bold cursor-pointer flex items-center gap-1 mb-1'>{t('service_request.organization', 'Organization')}</div>,
            },
            {
                accessorKey: 'category',
                header: () => <div className='text-black font-bold cursor-pointer flex items-center gap-1 mb-1'>{t('service_request.category', 'Category')}</div>,
                cell: ({ row }) => row.original.category_name || row.original.category,
            },
            {
                accessorKey: 'priority',
                header: () => <div className='text-black font-bold cursor-pointer flex items-center gap-1 mb-1'>{t('service_request.priority', 'Priority')}</div>,
                cell: ({ row }) => {
                    const priority = row.original.priority?.toString().toLowerCase()

                    let colorClasses = 'bg-gray-100 text-gray-700'
                    let label = row.original.priority || t('common.low')

                    if (priority === '1' || priority === 'low') {
                        colorClasses = 'bg-blue-100 text-blue-700'
                        label = t('common.low')
                    } else if (priority === '2' || priority === 'medium') {
                        colorClasses = 'bg-yellow-100 text-yellow-700'
                        label = t('common.medium')
                    } else if (priority === '3' || priority === 'high') {
                        colorClasses = 'bg-red-100 text-red-700'
                        label = t('common.high')
                    }

                    return (
                        <Badge
                            className={cn(
                                'border-none shadow-none font-bold px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-wider',
                                colorClasses
                            )}
                        >
                            {label}
                        </Badge>
                    )
                },
            },
            {
                accessorKey: 'due_date',
                header: () => <div className='text-black font-bold cursor-pointer flex items-center gap-1 mb-1'>{t('service_request.due_date', 'Due Date')}</div>,
            },
            {
                accessorKey: 'status',
                header: () => <div className='text-black font-bold cursor-pointer flex items-center gap-1 mb-1'>{t('service_request.status', 'Status')}</div>,
                cell: ({ row }) => {
                    const status = row.original.status?.toString().toLowerCase()

                    let colorClasses = 'bg-gray-100 text-gray-700'

                    if (status === 'open') {
                        colorClasses = 'bg-blue-100 text-blue-700'
                    } else if (status === 'closed' || status === 'resolved') {
                        colorClasses = 'bg-green-100 text-green-700'
                    } else if (status === 'pending' || status === 'in progress') {
                        colorClasses = 'bg-yellow-100 text-yellow-700'
                    }

                    return (
                        <Badge
                            className={cn(
                                'rounded-md text-[10px] px-2 py-1 min-w-fit border-none shadow-none',
                                colorClasses
                            )}
                        >
                            {row.original.status}
                        </Badge>
                    )
                },
            },
            {
                accessorKey: 'last_updated',
                header: () => <div className='text-black font-bold cursor-pointer flex items-center gap-1 mb-1'>{t('service_request.last_updated', 'Last Updated')}</div>,
            },
        ],
        [t]
    )
}
