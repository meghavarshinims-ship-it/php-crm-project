import { changeStatus, getContacts } from "@/api/contact"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useContactStore } from "@/stores/contactStore"
import { useEffect } from "react"
import { transformContactData } from "../table"
import { FormattedContact, RawContact } from "@/types/contact"

type Props = {
  openDialog: boolean
  setOpenDialog: React.Dispatch<React.SetStateAction<boolean>>
  selected: string[]
  setSelected: React.Dispatch<React.SetStateAction<string[]>>
}

const createChangeStatus = async (status: string, id: number[]) => {
  try {
    const res = await changeStatus({ status, ids: id });
    if (res.length === 0) {
      const response = await getContacts();

      const data: FormattedContact[] = transformContactData(response as unknown as RawContact[]);
      useContactStore.setState({ contacts: data })
    }
  } catch (error) {
    console.log(error)
  }
}

export function ChangeStatusDialog({ openDialog, setOpenDialog, selected, setSelected }: Props) {
  const setSelectedStatus = useContactStore((state) => state.setSelectedStatus)
  const selectedStatus = useContactStore((state) => state.selectedStatus)
  const selectedRows = useContactStore((state) => state.selectedRows)

  useEffect(() => {
    if (selected.length === 0) return
    const ids = selectedRows.map((r) => r.id)
    if (Array.isArray(ids) && ids.length > 0) {
      const status = selected[0].toUpperCase()
      createChangeStatus(status, ids)
    }
  }, [selectedStatus])

  return (
    <Dialog open={openDialog} onOpenChange={setOpenDialog}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Confirm Action</DialogTitle>
          <DialogDescription>
            Are you sure you want to <b>{selected}</b>?
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => {
            setSelected([])
            setOpenDialog(false)
            setSelectedStatus(null)
          }}>
            Cancel
          </Button>
          <Button onClick={() => {
            setSelectedStatus(selected[0])
            setOpenDialog(false)
          }}>
            Confirm
          </Button>
        </div>
      </DialogContent>
    </Dialog>

  )
}