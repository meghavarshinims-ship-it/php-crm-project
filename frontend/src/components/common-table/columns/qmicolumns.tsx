// qmicolumns.tsx
import type { ColumnDef } from '@tanstack/react-table'
import type { QmiLot as BaseQmiLot } from '@/types/qmi'
//import { pdf } from '@react-pdf/renderer'
import { Eye, Mail } from 'lucide-react'
import { downloadQmiPdf } from '@/api/QMI'
import { formatFloatValue } from '@/utils/numberFormat'
import { Checkbox } from '@/components/ui/checkbox'

//import PdfDocument from '@/features/qmi/components/PdfDocument'

// Define the same extended interface that matches your component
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
      const formattedSize = lotSize
        ? formatFloatValue(parseFloat(lotSize))
        : '-'
      return <div>{formattedSize}</div>
    },
  },
  {
    accessorKey: 'total_price',
    header: () => <div className='w-[130px] font-semibold'>Price</div>,
    cell: ({ row }) => {
      const price = row.original.total_price
      return <div>{price ? `$${parseFloat(price).toLocaleString()}` : '-'}</div>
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
  {
    id: 'action',
    header: () => <div className='font-semibold'>Action</div>,
    cell: ({ row }: { row: { original: QmiLot } }) => {
      const qmi = row.original
      const openPdf = async () => {
        try {
          console.log('Downloading PDF for lot:', qmi.id)
          // Download PDF from backend
          const pdfBlob = await downloadQmiPdf(qmi.id)
          // Create blob URL and open in new tab
          const blobUrl = URL.createObjectURL(pdfBlob)
          // Create a temporary anchor element to trigger download
          const link = document.createElement('a')
          link.href = blobUrl
          link.download = `property-${qmi.lot_number || qmi.id}.pdf`
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
          // Also open in new tab for viewing
          window.open(blobUrl, '_blank')
          // Clean up blob URL after some time
          setTimeout(() => {
            URL.revokeObjectURL(blobUrl)
          }, 1000)
        } catch (error) {
          console.error('Error downloading PDF:', error)
          alert('Failed to generate PDF. Please try again.')
        }
      }
      /*  const openPdf = async () => {
        const blob = await pdf(
          <PdfDocument
            data={{
              skadLogoUrl:
                'data:image/png;base64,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',
              imageLogoUrl:
                'data:image/png;base64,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',
              title: 'North Wood',
              address: '123 North Salt lake, Colony, UT 80002',
              price: '$652,000',
              lotNumber: '15',
              totalSqFt: '1800',
              finishedSqFt: '1800',
              style: 'Two story',
              garages: '2',
              homeDesign: 'Cottages',
              bedBath: '3 / 2.5',
              status: 'Unsold',
              mls: '123456',
              mainImage:
                'https://media.istockphoto.com/id/474917902/photo/modern-architecture-design-100-for-house-bungalow.jpg?s=612x612&w=0&k=20&c=w5sBVyE-1ZmGmLdtK0F808826hMOyeVOiGYN2H17bOg=',
              floorPlans: [
                {
                  label: 'Main Floor',
                  imageUrl:
                    'https://www.smartdraw.com/house-plan/examples/house-plan-contemporary.png',
                },
                {
                  label: 'Second Floor',
                  imageUrl:
                    'https://www.smartdraw.com/floor-plan/img/floor-house-plan.jpg',
                },
                {
                  label: 'Third Floor',
                  imageUrl:
                    'https://www.smartdraw.com/house-plan/examples/house-plan-contemporary.png',
                },
                {
                  label: 'Forth Floor',
                  imageUrl:
                    'https://www.smartdraw.com/floor-plan/img/floor-house-plan.jpg',
                },
              ],
            }}
          />
        ).toBlob()
        const url = URL.createObjectURL(blob)
        // Open in new tab
        window.open(url, '_blank')
      } */
      const onEdit = () => {
        console.log('Edit QMI lot:', qmi.id)
      }
      return (
        <div className='flex items-center gap-3'>
          <button
            onClick={openPdf}
            className='text-black-600 transition-colors hover:text-blue-700'
            title='View PDF'
          >
            <Eye className='h-5 w-5' />
          </button>
          <button
            onClick={onEdit}
            className='cursor-not-allowed opacity-50'
            title='Edit (Not Available)'
          >
            <Mail className='h-5 w-5' />
          </button>
        </div>
      )
    },
  },
]
