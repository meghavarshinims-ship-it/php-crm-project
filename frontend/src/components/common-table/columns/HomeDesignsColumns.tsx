import { useState } from 'react'
// import { useTranslation } from 'react-i18next'
import { DialogClose } from '@radix-ui/react-dialog'
import { useNavigate, useParams } from '@tanstack/react-router'
import { ColumnDef } from '@tanstack/react-table'
import { HomeDesign } from '@/types/homedesign'
import { EllipsisVertical, Loader2, Trash2 } from 'lucide-react'
import { toast } from '@/lib/toast-utils'
import EditIcon from '@/assets/Employee/EditIcon.svg'
import { deleteHomeDesign } from '@/api/HomeDesign'
import { formatFloatValue } from '@/utils/numberFormat'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/AuthContext'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

export const getHomeColumns = ({
  onDeleteSuccess,
  t
}: {
  onDeleteSuccess?: (id: number) => void
  t: any
}): ColumnDef<HomeDesign, any>[] => [
  {
    accessorKey: 'name',
    header: () => (
      <div className='ml-2 w-[140px] pl-4 font-semibold'>
        {t("community.form.homeDesigns")}
      </div>
    ),
    cell: ({ row }) => (
      <div className='ml-2 pl-4 font-medium'>{row.original.name}</div>
    ),
  },

  {
    accessorKey: 'Sq feet',
    header: () => (
      <div className='ml-2 w-[60px] pl-4 font-semibold'>
        {t("community.lot.table.sqFeet")}
      </div>
    ),
    cell: ({ row }) => (
      <div className='ml-2 pl-4 font-medium'>
        {formatFloatValue(row.original.square_footage) || ''}
      </div>
    ),
  },

  {
    accessorKey: 'bedroom',
    header: () => (
      <div className='ml-2 w-[60px] pl-4 font-semibold'>
        {t("homeDesign.beds.label")}
      </div>
    ),
    cell: ({ row }) => (
      <div className='ml-2 pl-4 font-medium'>
        {formatFloatValue(row.original.number_of_bedrooms) || ''}
      </div>
    ),
  },

  {
    accessorKey: 'bathroom',
    header: () => (
      <div className='ml-2 w-[60px] pl-4 font-semibold'>
        {t("homeDesign.baths.label")}
      </div>
    ),
    cell: ({ row }) => (
      <div className='ml-2 pl-4 font-medium'>
        {formatFloatValue(row.original.number_of_bathrooms) || ''}
      </div>
    ),
  },

  {
    accessorKey: 'garages',
    header: () => (
      <div className='ml-2 w-[90px] pl-4 font-semibold'>
        {t("qmi.property_pdf.garages")}
      </div>
    ),
    cell: ({ row }) => (
      <div className='ml-2 pl-4 font-medium'>
        {formatFloatValue(row.original.garage_capacity) || ''}
      </div>
    ),
  },

  {
    accessorKey: 'story',
    header: () => (
      <div className='w-[80px] font-semibold'>
        {t("homeDesign.labels.stories")}
      </div>
    ),
    cell: ({ row }) => (
      <div>{row.original.homeDesignStory?.title || 'N/A'}</div>
    ),
  },

  {
    accessorKey: 'status',
    header: () => (
      <div className='w-[100px] font-semibold'>
        {t("homeDesign.status")}
      </div>
    ),
    cell: ({ row }) => {
      const statusText = row.original.status?.name?.toLowerCase() || 'N/A'
      const translatedStatus = t(`common.${statusText}`)

      let badgeClass = 'bg-gray-200 text-gray-600'
      if (statusText === 'active') {
        badgeClass = 'bg-[#E3F8EA] text-[#2AAE6C]'
      } else if (statusText === 'inactive') {
        badgeClass = 'bg-[#FDE9EA] text-[#ED4C5C]'
      }

      return (
        <div className={`inline-block rounded-sm px-2 py-1 text-xs font-semibold ${badgeClass}`}>
          {translatedStatus}
        </div>
      )
    },
  },

  {
    id: 'action',
    header: () => <div className='font-semibold'>{t("common.action")}</div>,
    cell: ({ row }) => {
      const { user, company } = useAuth()
      const isHomeBuilder = company?.crm_type == "homeBuilder"
      const isPermissionEdit = user?.permissions?.includes('home_builders.home_designs.edit')
      const isPermissionDelete = user?.permissions?.includes('home_builders.home_designs.delete')

      const homedesign = row.original
      const { identifier } = useParams({ strict: false })
      const navigate = useNavigate()
      const [popoverOpen, setPopoverOpen] = useState(false)
      const [dialogOpen, setDialogOpen] = useState(false)
      const [loading, setLoading] = useState(false)

      const onEdit = () => {
        setPopoverOpen(false)
        navigate({ to: `/${identifier}/home-designs/edit/${homedesign.id}` })
      }

      const handleDelete = async () => {
        setLoading(true)
        try {
          const data = await deleteHomeDesign(homedesign.id)
          if (data?.message && data.message.includes('No query results')) {
            throw new Error('No query results')
          }

          onDeleteSuccess?.(homedesign.id)
          toast.success(t("homeDesign.deleted_successfully"), { duration: 3000 })
        } catch (error) {
          toast.error(t("homeDesign.delete_failed"), { duration: 3000 })
        } finally {
          setLoading(false)
          setDialogOpen(false)
          setPopoverOpen(false)
        }
      }

      const onDeleteClick = () => setDialogOpen(true)

      return (
        isHomeBuilder && (isPermissionEdit || isPermissionDelete) ? (
          <div className='relative flex w-full items-center'>
            <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
              <PopoverTrigger asChild>
                <Button size='icon' variant='ghost'>
                  <EllipsisVertical className='h-4 w-4' />
                </Button>
              </PopoverTrigger>

              <PopoverContent className='absolute right-0 w-[155px] p-0' align='end'>
                <div className='flex flex-col gap-2'>
                  {isPermissionEdit && (
                    <button
                      className='flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#64748B] hover:bg-[#F3F4F8]'
                      onClick={onEdit}
                    >
                      <img src={EditIcon} alt='edit' />
                      {t("common.edit")}
                    </button>
                  )}

                  {isPermissionDelete && (
                    <button
                      className='flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#64748B] hover:bg-[#F3F4F8]'
                      onClick={onDeleteClick}
                    >
                      <Trash2 className='h-5 w-5' />
                      {t("common.delete")}
                    </button>
                  )}
                </div>
              </PopoverContent>
            </Popover>

            {/* Delete Dialog */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogContent className='sm:max-w-[425px]'>
                <DialogHeader>
                  <DialogTitle>{t("homeDesign.are_you_sure")}</DialogTitle>
                  <DialogDescription>
                    {t("homeDesign.delete_warning")}
                  </DialogDescription>
                </DialogHeader>

                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant='outline' disabled={loading}>
                      {t("homeDesign.cancel")}
                    </Button>
                  </DialogClose>

                  <Button onClick={handleDelete} variant='destructive' disabled={loading}>
                    {loading ? (
                      <>
                        <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                        {t("homeDesign.deleting")}
                      </>
                    ) : (
                      t("homeDesign.delete")
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        ) : '-'
      )
    },
  },
]
