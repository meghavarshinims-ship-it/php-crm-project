import { changeStatus } from "@/api/contact"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog"
import { useContactStore } from "@/stores/contactStore"
import { toast } from "sonner"
import clearSvg from '@/assets/clearFilter.svg'
import { useTranslation } from "react-i18next"
import { useQueryClient } from "@tanstack/react-query"

type Props = {
  openDialog: boolean
  setOpenDialog: React.Dispatch<React.SetStateAction<boolean>>
  selected: string[]
  setSelected: React.Dispatch<React.SetStateAction<string[]>>
  setSelectedRows: any
}

const createChangeStatus = async (
  status: string,
  id: number[],
  setSelected: React.Dispatch<React.SetStateAction<string[]>>,
  onSuccess: () => void,
  t: (key: string, params?: Record<string, any>) => string
) => {
  try {
    const res = await changeStatus({ status, ids: id });
    if (res.length === 0) {
      setSelected([])
      onSuccess();
    }
  } catch (error) {
    console.log(error)
    toast.error(t("contact.status_change_failed"), { duration: 3000 });
  }
}

export function ChangeStatusDialog({ openDialog, setOpenDialog, selected, setSelected, setSelectedRows }: Props) {
  const setSelectedStatus = useContactStore((state) => state.setSelectedStatus)
  const selectedRows = useContactStore((state) => state.selectedRows)
  const queryClient = useQueryClient()
  const { t } = useTranslation()

  return (
    <Dialog open={openDialog} onOpenChange={() => {
      setSelected([])
      setOpenDialog(!openDialog)
      setSelectedStatus(null)
    }}>
      <DialogContent className="sm:max-w-[425px] [&>button.absolute.top-4.right-4]:hidden">
        <DialogClose asChild>
          <Button
            onClick={() => {
              setSelected([])
              setOpenDialog(false)
              setSelectedStatus(null)
            }}
            className="absolute right-2 top-2 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none"
            aria-label="Close"
            variant="ghost"
          >
            <img src={clearSvg} alt="" className='h-4 w-4 ' />
          </Button>
        </DialogClose>

        <DialogHeader>
          <DialogTitle>{t("contact.confirm_action")}</DialogTitle>
          <DialogDescription>
            {t("contact.are_you_sure_u_want_to")} <b>{t(`contact.${selected}`)}</b>?
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => {
            setSelected([])
            setOpenDialog(false)
            setSelectedStatus(null)
          }}>
            {t("contact.cancel")}
          </Button>
          <Button
            onClick={() => {
              const status = selected[0].toUpperCase();
              const ids = selectedRows.map((r) => r.id);

              setOpenDialog(false);

              createChangeStatus(
                status,
                ids,
                setSelected,
                () => {
                  toast.success(
                    t("contact.status_change_success", { status }),
                    { duration: 3000 }
                  );
                  setSelectedRows({});
                  queryClient.invalidateQueries({ queryKey: ["contacts"] });
                },
                t
              );

              setSelectedStatus(status);
            }}
            className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]"
          >
            {t("contact.confirm")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}