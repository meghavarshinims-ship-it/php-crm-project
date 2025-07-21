import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

type Props = {
  openDialog: boolean
  setOpenDialog: React.Dispatch<React.SetStateAction<boolean>>
  selected: string[]
  setSelected: React.Dispatch<React.SetStateAction<string[]>>
}

export function ChangeStatusDialog({ openDialog, setOpenDialog, selected, setSelected }: Props) {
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
          }}>
            Cancel
          </Button>
          <Button onClick={() => {
            // Perform action and close dialog
            // console.log('Confirmed:', selected[0]);
            setOpenDialog(false);
          }}>
            Confirm
          </Button>
        </div>
      </DialogContent>
    </Dialog>

  )
}