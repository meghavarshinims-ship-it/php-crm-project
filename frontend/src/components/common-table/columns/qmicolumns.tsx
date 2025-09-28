import { useNavigate, useParams } from '@tanstack/react-router'
import type { ColumnDef } from '@tanstack/react-table'
import { pdf } from '@react-pdf/renderer'
import { Eye } from 'lucide-react'
import EditIcon from '@/assets/Employee/EditIcon.svg'
import { Checkbox } from '@/components/ui/checkbox'
import PdfDocument from '@/features/qmi/components/PdfDocument'

export interface Employee {
  id: number
  employeeId: string
  first_name: string
  last_name: string
  personal_email: string
  job_title: string
  city: string
  profile_picture?: string
  status?: string
}

export const getQmiColumns = ({
  selectedRows,
  toggleRow,
}: any): ColumnDef<Employee, any>[] => [
  {
    accessorKey: 'id',
    header: () => (
      <div className='w-[120px] pl-2 font-semibold'>Community Name</div>
    ),
    cell: ({ row }) => {
      const emp = row.original
      return (
        <div className='flex items-center gap-4 pl-2'>
          <Checkbox
            checked={!!selectedRows[emp.id]}
            onClick={(e) => {
              e.stopPropagation()
              toggleRow(e, emp)
            }}
            className='scale-125 border-[1.5px] border-gray-300 bg-white shadow-none'
          />
          {/* <span className="font-bold text-[#64748B]">{`ID ${emp.id}`}</span> */}
          <span className='font-bold text-[#64748B]'>{emp.employeeId}</span>
        </div>
      )
    },
    // size: 80,
  },
  {
    accessorKey: 'Name',
    header: () => <div className='w-[100px] font-semibold'>Lot Number</div>,
    cell: ({ row }) => {
      const emp = row.original
      function capitalize(str: string | undefined) {
        if (!str) return ''
        return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
      }
      return (
        <div className='flex items-center gap-3'>
          {/* <Avatar>
                            <AvatarImage src={emp?.profile_picture || ''} />
                            <AvatarFallback className="font-bold">
                                {emp?.first_name ? emp.first_name.charAt(0).toUpperCase() : "?"}
                            </AvatarFallback>
                        </Avatar> */}
          <div>
            <div className='font-bold'>
              {`${capitalize(emp?.first_name)} ${capitalize(emp?.last_name)}`}
            </div>
            {/* <div className="text-muted-foreground text-sm break-all">
                                {emp.personal_email}
                            </div> */}
          </div>
        </div>
      )
    },
    size: 180,
  },
  {
    accessorKey: 'job_title',
    header: () => <div className='w-[100px] font-semibold'>Craftsman</div>,
    cell: ({ row }) => <div>{row.original.job_title}</div>,
  },
  {
    accessorKey: 'city',
    header: () => <div className='w-[60px] font-semibold'>Sq Feet</div>,
    // cell: ({ row }) => <div>{row?.original?.city?.name ?? ''}</div>,
    cell: ({ row }) => <div>{row?.original?.city || '-'}</div>,
  },
  {
    accessorKey: 'city',
    header: () => (
      <div className='w-[130px] font-semibold'>Square Footage (Sqft) </div>
    ),
    // cell: ({ row }) => <div>{row?.original?.city?.name ?? ''}</div>,
    cell: ({ row }) => <div>{row?.original?.city || '-'}</div>,
  },
  {
    accessorKey: 'status',
    header: () => <div className='w-[70px] font-semibold'>Status</div>,
    cell: ({ row }) => {
      const status = row.original.status ?? 'Sold'
      const isActive = status.toLowerCase() === 'unsold' // <-- fixed
      return (
        <div
          className={`inline-block rounded-sm px-2 py-1 text-xs font-semibold ${
            isActive
              ? 'bg-[#FDE9EA] text-[#ED4C5C]'
              : 'bg-[#FFF7E8] text-[#F5A524]'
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
    cell: ({ row }: any) => {
      const emp = row.original
      const { identifier } = useParams({ strict: false })
      const navigate = useNavigate()

      const openPdf = async () => {
        const blob = await pdf(
          <PdfDocument
            data={{
              skadLogoUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzv1zSFKYoR3vegKX1XYzMxViw5HxQVNSNXA&s',
              imageLogoUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzv1zSFKYoR3vegKX1XYzMxViw5HxQVNSNXA&s',
              title: 'Amberly Place 14 Pasadena',
              address: '967 N Amberly Drive, North Salt Lake, UT 84054',
              price: '$652,000',
              lotNumber: '15',
              totalSqFt: '1800',
              finishedSqFt: '1800',
              style: 'Two story',
              garages: '2',
              homeDesign: 'Carson',
              bedBath: '3 / 2.5',
              status: 'Unsold',
              mls: '123456',
              mainImage:
                'https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg?cs=srgb&dl=pexels-binyaminmellish-1396122.jpg&fm=jpg',
             floorPlans: [
              { label: 'Main Floor', imageUrl: 'https://media.istockphoto.com/id/175259322/photo/front-view-of-a-traditional-american-home-with-wrapped-porch.jpg?s=612x612&w=0&k=20&c=q0ygZoCN8BbEHoX4NyfttOeBR2yzMvjnAL_J61ywFJU=' },
              { label: 'Second Floor', imageUrl: 'https://thumbs.dreamstime.com/b/modern-house-interior-exterior-design-46517595.jpg' },
              { label: 'Second Floor', imageUrl: 'https://media.istockphoto.com/id/175259322/photo/front-view-of-a-traditional-american-home-with-wrapped-porch.jpg?s=612x612&w=0&k=20&c=q0ygZoCN8BbEHoX4NyfttOeBR2yzMvjnAL_J61ywFJU=' },
              { label: 'Third Floor', imageUrl: 'https://thumbs.dreamstime.com/b/modern-house-interior-exterior-design-46517595.jpg' },
            ],
            }}
          />
        ).toBlob()
        const url = URL.createObjectURL(blob)

        // Open in new tab
        window.open(url, '_blank')
      }

      const onEdit = () => {
        navigate({ to: `/${identifier}/employees/edit/${emp.id}` })
      }

      return (
        <div className='flex items-center gap-3'>
          {/* View */}
          <button onClick={openPdf} className='text-black-600' title='View'>
            <Eye className='h-5 w-5' />
          </button>

          {/* Edit */}
          <button onClick={onEdit} className='' title='Edit'>
            <img src={EditIcon} alt='edit' className='h-5 w-5' />
          </button>
        </div>
      )
    },
  },
]
