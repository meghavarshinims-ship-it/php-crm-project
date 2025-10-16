import { useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import type { QmiLot as BaseQmiLot } from '@/types/qmi'
import { Eye, Mail, Loader2 } from 'lucide-react'
// Added Mail import
import { downloadQmiPdf } from '@/api/QMI'
import { toast } from '@/lib/toast-utils'
import { formatFloatValue } from '@/utils/numberFormat'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { MailDialog } from '@/features/qmi/components/MailDialog'

export interface Employee {
  id: number
}

export interface QmiLot extends BaseQmiLot {
  employeeId: string
  first_name: string
  job_title: string
  city: string
  state?: string
  country?: string
  status?: string
}

interface GetQmiColumnsProps {
  selectedRows: Record<number, boolean>
  toggleRow: (e: React.MouseEvent, row: QmiLot) => void
  onStatusChangeSuccess?: (
    qmiId: number,
    newStatus: 'Available' | 'Sold'
  ) => void
}

export const getQmiColumns = ({
  selectedRows,
  toggleRow,
}: GetQmiColumnsProps): ColumnDef<QmiLot, any>[] => [
  {
    accessorKey: 'community.name',
    header: () => (
      <div className='w-[120px] pl-2 font-semibold'>Community Name</div>
    ),
    cell: ({ row }) => {
      const qmi = row.original
      return (
        <div className='flex items-center gap-4 pl-2'>
          <Checkbox
            checked={!!selectedRows[qmi.id]}
            onClick={(e) => {
              e.stopPropagation()
              toggleRow(e, qmi)
            }}
            className='scale-125 border-[1.5px] border-gray-300 bg-white shadow-none'
          />
          <span className='font-bold text-[#64748B]'>
            {qmi.community?.name || 'N/A'}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: 'lot_number',
    header: () => <div className='w-[100px] font-semibold'>Lot Number</div>,
    cell: ({ row }) => {
      const qmi = row.original
      return (
        <div className='flex items-center gap-3'>
          <div>
            <div className='font-bold'>{qmi.lot_number || 'N/A'}</div>
          </div>
        </div>
      )
    },
    size: 180,
  },
  {
    accessorKey: 'home_design.name',
    header: () => <div className='w-[100px] font-semibold'>Home Design</div>,
    cell: ({ row }) => <div>{row.original.home_design?.name || 'N/A'}</div>,
  },
  {
    accessorKey: 'lot_size',
    header: () => <div className='w-[60px] font-semibold'>Sq Feet</div>,
    cell: ({ row }) => {
      const lotSize = row.original.lot_size
      console.log(lotSize)
      const formattedSize =
        lotSize != '' &&
        lotSize != null &&
        lotSize != '0' &&
        lotSize != '0.0' &&
        lotSize != '0.00'
          ? formatFloatValue(parseFloat(lotSize))
          : 'N/A'
      return <div>{formattedSize}</div>
    },
  },
  {
    accessorKey: 'total_price',
    header: () => <div className='w-[130px] font-semibold'>Price</div>,
    cell: ({ row }) => {
      const price = row.original.base_price
      return (
        <div>
          {price != '' &&
          price != null &&
          price != '0' &&
          price != '0.0' &&
          price != '0.00'
            ? `$${parseFloat(price).toLocaleString()}`
            : 'N/A'}
        </div>
      )
    },
  },
  {
    accessorKey: 'lot_status.name',
    header: () => <div className='w-[70px] font-semibold'>Status</div>,
    cell: ({ row }) => {
      const status = row.original.lot_status?.name ?? 'Available'
      const isAvailable = status.toLowerCase() === 'available'
      return (
        <div
          className={`inline-block rounded-sm px-2 py-1 text-xs font-semibold ${
            isAvailable
              ? 'bg-[#E3F8EA] text-[#2AAE6C]'
              : 'bg-[#FDE9EA] text-[#ED4C5C]'
          }`}
        >
          {status}
        </div>
      )
    },
    size: 100,
  },
  // In qmicolumns.tsx - Fix the action cell
  {
    id: 'action',
    header: () => <div className='font-semibold'>Action</div>,
    cell: ({ row }: { row: { original: QmiLot } }) => {
      const qmi = row.original
      const [isLoading, setIsLoading] = useState(false)

      const openPdf = async (e: React.MouseEvent) => {
        e.stopPropagation()
        if (isLoading) return // Prevent multiple clicks

        try {
          setIsLoading(true)
          console.log('Downloading PDF for lot:', qmi.id)
          const pdfBlob = await downloadQmiPdf(qmi.id)
          const blobUrl = URL.createObjectURL(pdfBlob)

          // Open in new tab
          window.open(blobUrl, '_blank')

          // Also create download link
          const link = document.createElement('a')
          link.href = blobUrl
          link.download = `QMI-${qmi.community?.name}-${qmi.lot_number || qmi.id}.pdf`
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)

          // Clean up
          setTimeout(() => {
            URL.revokeObjectURL(blobUrl)
          }, 1000)
        } catch (error) {
          console.error('Error downloading PDF:', error)
          toast.error('Failed to generate PDF. Please try again.', {
            duration: 3000,
          })
        } finally {
          setIsLoading(false)
        }
      }

      return (
        <div className='flex items-center gap-3'>
          <button
            onClick={openPdf}
            className=''
            title='View PDF'
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className='h-5 w-5 animate-spin' />
            ) : (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Eye className='h-5 w-5' />
                  </TooltipTrigger>
                  <TooltipContent>View PDF</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </button>
          {/* Email icon - uses individual lot PDFs (generatePdfForEmail) */}
          <MailDialog
            qmiLot={qmi}
            trigger={
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button className='flex items-center' title='Send Email'>
                      <Mail className='h-5 w-5' />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>Send Mail</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            }
          />
        </div>
      )
    },
  },
]
