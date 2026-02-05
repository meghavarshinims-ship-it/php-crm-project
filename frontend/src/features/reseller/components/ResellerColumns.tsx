import {
  MoreVertical, Pencil, Trash2,
   //UserCog, Mail, Ban,
    ArrowUpDown
} from 'lucide-react'
import { Button } from '@/components/ui/button'
// import { Checkbox } from '@/components/ui/checkbox'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Dialog, DialogContent, DialogDescription,
  DialogFooter, DialogHeader, DialogTitle, DialogClose
} from '@/components/ui/dialog'
import { useState } from 'react'
import { TFunction } from 'i18next'
import { toast } from 'sonner'
import { ColumnDef } from '@tanstack/react-table'
import { Reseller } from '../api/resellerApi'
import { useNavigate } from '@tanstack/react-router'
import { useDeleteReseller } from '../hooks/useReseller'

const avatarPalette = [
  { bg: "#FEE2E2", text: "#B91C1C" },
  { bg: "#DCFCE7", text: "#166534" },
  { bg: "#DBEAFE", text: "#1E3A8A" },
  { bg: "#FEF9C3", text: "#92400E" },
  { bg: "#EDE9FE", text: "#5B21B6" },
  { bg: "#FCE7F3", text: "#9D174D" },
  { bg: "#FFEDD5", text: "#C2410C" },
  { bg: "#F3F4F6", text: "#111827" },
  { bg: "#CCFBF1", text: "#0F766E" },
  { bg: "#E0E7FF", text: "#3730A3" },
]

export const getResellerColumns = ({ setPage, t }: { setPage: (page: number) => void; t: TFunction }): ColumnDef<Reseller>[] => [
  // {
  //   id: 'select',
  //   header: ({ table }) => (
  //     <Checkbox
  //       checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && 'indeterminate')}
  //       onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
  //       aria-label="Select all"
  //       className="scale-125 border-gray-300"
  //     />
  //   ),
  //   cell: ({ row }) => (
  //     <Checkbox
  //       checked={row.getIsSelected()}
  //       onCheckedChange={(v) => row.toggleSelected(!!v)}
  //       aria-label="Select row"
  //       className="scale-125 border-gray-300"
  //     />
  //   ),
  //   enableSorting: false,
  //   enableHiding: false,
  //   size: 40,
  // },

  {
    accessorKey: 'name',
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0"
        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
      >
        {t("reseller.columns.name", { defaultValue: "Reseller Name" })}
        <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
      </Button>
    ),
    cell: ({ row }) => {
      const reseller = row.original
      const name = reseller.name || '—'
      const logo = reseller.reseller_logo || null
      const firstLetter = name !== '—' ? name.charAt(0).toUpperCase() : '?'
      const paletteIndex = row.index % avatarPalette.length
      const { bg, text } = avatarPalette[paletteIndex]

      return (
        <div className="flex items-center gap-2">
          {logo ? (
            <img
              src={
                logo.startsWith('http')
                  ? logo
                  : `${import.meta.env.VITE_API_BASE_URL}/storage/${logo}`
              }
              alt={name}
              onError={(e) => {
                e.currentTarget.style.display = 'none'
                e.currentTarget.nextElementSibling?.classList.remove('hidden')
              }}
              className="w-8 h-8 rounded-full object-cover border border-gray-200"
            />
          ) : null}

          {!logo && (
            <div
              className="w-8 h-8 flex items-center justify-center rounded-full font-normal border border-gray-200"
              style={{ backgroundColor: bg, color: text }}
            >
              {firstLetter}
            </div>
          )}

          <span className="text-gray-800 font-medium capitalize">{name}</span>
        </div>
      )
    },
  },

  {
    accessorKey: 'contact_person',
    header: () => <div className="font-semibold">{t("reseller.columns.contact_person", { defaultValue: "Contact Person" })}</div>,
    cell: ({ row }) => <div className="text-gray-600 capitalize">{row.original.contact_person}</div>,
  },

  {
    accessorKey: 'email',
    header: () => <div className="font-semibold">{t("reseller.columns.email", { defaultValue: "Email" })}</div>,
    cell: ({ row }) => <div className="text-gray-600">{row.original.email}</div>,
  },

  {
    accessorKey: 'phone_number',
    header: () => <div className="font-semibold">{t("reseller.columns.phone", { defaultValue: "Phone" })}</div>,
    cell: ({ row }) => <div className="text-gray-600">{row.original.phone_number}</div>,
  },

  {
    accessorKey: 'created_at',
    header: () => <div className="font-semibold">{t("reseller.columns.created_at", { defaultValue: "Created At" })}</div>,
    cell: ({ row }) => {
      const date = new Date(row.original.created_at)
      return <div className="text-gray-600">{date.toLocaleDateString()}</div>
    },
  },

  {
    id: 'action',
    header: () => <div className="font-semibold">{t("reseller.columns.action", { defaultValue: "Action" })}</div>,
    cell: ({ row }) => {
      const reseller = row.original
      const navigate = useNavigate()
      const [deleteDialog, setDeleteDialog] = useState(false)
      const [deactivateDialog, setDeactivateDialog] = useState(false)
      const [loading, setLoading] = useState(false)
      const deleteResellerMutation = useDeleteReseller((page) => setPage(page))

      const handleEdit = () => navigate({ to: `/admin/reseller/${reseller.id}` })

      const handleDelete = async () => {
        setLoading(true)
        deleteResellerMutation.mutate(reseller.id, {
          onSuccess: () => {
            setDeleteDialog(false)
            setLoading(false)
          },
          onError: (err: any) => {
            toast.error(err?.response?.data?.message || 'Delete failed')
            setLoading(false)
          },
        })
      }

      const handleDeactivate = () => {
        setLoading(true)
        setTimeout(() => {
          toast.warning(`${reseller.name} has been deactivated`)
          setDeactivateDialog(false)
          setLoading(false)
        }, 800)
      }

      return (
        <>
          <Popover>
            <PopoverTrigger asChild onClick={(e) => e.stopPropagation()}>
              <Button size="icon" variant="ghost">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[160px] p-0 right-0 absolute">
              <div className="flex flex-col">
                <div onClick={handleEdit} className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4">
                  <Pencil className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm font-semibold text-muted-foreground">
                    {t("common.edit", { defaultValue: "Edit" })}
                  </span>
                </div>
                {/*<div onClick={() => setDeactivateDialog(true)} className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4">
                  <Ban className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm font-semibold text-muted-foreground">Deactivate</span>
                </div>
                <div onClick={() => toast.info(`Manage user access for ${reseller.name}`)} className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4">
                  <UserCog className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm font-semibold text-muted-foreground">User Access</span>
                </div>
                <div onClick={() => toast.success(`Welcome mail sent to ${reseller.email}`)} className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4">
                  <Mail className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm font-semibold text-muted-foreground">Send Welcome Mail</span>
                </div>*/}
                <div onClick={() => setDeleteDialog(true)} className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4">
                  <Trash2 className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm font-semibold text-muted-foreground">
                    {t("common.delete", { defaultValue: "Delete" })}
                  </span>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <Dialog open={deleteDialog} onOpenChange={setDeleteDialog}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>{t("reseller.delete.title", { defaultValue: "Delete Reseller" })}</DialogTitle>
                <DialogDescription>
                  {t("reseller.delete.description", {
                    name: reseller.name,
                    defaultValue: "Are you sure you want to delete {{name}}? This action cannot be undone.",
                  })}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline" disabled={loading}>
                    {t("common.cancel", { defaultValue: "Cancel" })}
                  </Button>
                </DialogClose>
                <Button variant="destructive" onClick={handleDelete} disabled={loading}>
                  {loading
                    ? t("common.deleting", { defaultValue: "Deleting..." })
                    : t("common.delete", { defaultValue: "Delete" })}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={deactivateDialog} onOpenChange={setDeactivateDialog}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>
                  {t("reseller.deactivate.title", { defaultValue: "Deactivate Reseller" })}
                </DialogTitle>
                <DialogDescription>
                  {t("reseller.deactivate.description", {
                    name: reseller.name,
                    defaultValue: "Are you sure you want to deactivate {{name}}?",
                  })}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline" disabled={loading}>
                    {t("common.cancel", { defaultValue: "Cancel" })}
                  </Button>
                </DialogClose>
                <Button variant="destructive" onClick={handleDeactivate} disabled={loading}>
                  {loading
                    ? t("reseller.deactivate.loading", { defaultValue: "Deactivating..." })
                    : t("reseller.deactivate.action", { defaultValue: "Deactivate" })}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )
    },
  },
]
