import React, { useState } from 'react'
import { MoreVertical, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Dialog, DialogContent, DialogDescription,
  DialogFooter, DialogHeader, DialogTitle, DialogClose
} from '@/components/ui/dialog'
import { TFunction } from 'i18next'
import { toast } from 'sonner'
import { Row } from '@tanstack/react-table'
import { useNavigate } from '@tanstack/react-router'
import { useDeleteReseller } from '../hooks/useReseller'
import { Reseller } from '../api/resellerApi'

interface ResellerActionCellProps {
  row: Row<Reseller>
  setPage: (page: number) => void
  t: TFunction
}

const ResellerActionCell = ({ row, setPage, t }: ResellerActionCellProps) => {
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
      onError: (err: { response?: { data?: { message?: string } } }) => {
        toast.error(err?.response?.data?.message || 'Delete failed', { duration: 3000 })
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
}

export default React.memo(ResellerActionCell)
