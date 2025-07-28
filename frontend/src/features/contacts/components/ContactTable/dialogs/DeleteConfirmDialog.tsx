import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { useContactStore } from "@/stores/contactStore"
import { deleteContacts } from "@/api/contact"

type Props = {
    open: boolean
    setOpen: React.Dispatch<React.SetStateAction<boolean>>
}

const DeleteConfirmDialog = ({ open, setOpen }: Props) => {
    const selectedContacts = useContactStore((state) => state.selectedRows)

    const handleDelete = async () => {
        try {
            const ids = selectedContacts.map(contact => contact.id)
            await deleteContacts({ ids })
            // console.log("Deleted successfully")

            ids.forEach(id => useContactStore.getState().removeContact(id))
            useContactStore.getState().setSelectedRows([])

            setOpen(false)
        } catch (error) {
            console.error("Failed to delete contacts", error)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Delete Contact{selectedContacts.length > 1 ? "s" : ""}</DialogTitle>
                    <DialogDescription>
                        Are you sure you want to delete {selectedContacts.length > 1 ? selectedContacts.length : "this"} contact{selectedContacts.length > 1 ? "s" : ""}?
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">Cancel</Button>
                    </DialogClose>
                    <Button onClick={handleDelete} variant="destructive">
                        Delete
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default DeleteConfirmDialog
