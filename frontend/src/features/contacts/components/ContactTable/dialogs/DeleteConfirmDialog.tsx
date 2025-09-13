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
import { toast } from "sonner"
import { useState } from "react"
import clearSvg from '@/assets/clearFilter.svg'

type Props = {
    open: boolean
    setOpen: React.Dispatch<React.SetStateAction<boolean>>
}

const DeleteConfirmDialog = ({ open, setOpen }: Props) => {
    const [loading, setLoading] = useState(false)
    const selectedContacts = useContactStore((state) => state.selectedRows)

    const handleDelete = async () => {
        setLoading(true)
        try {
            const ids = selectedContacts.map(contact => contact.id)
            await deleteContacts({ ids })
            // console.log("Deleted successfully")

            ids.forEach(id => useContactStore.getState().removeContact(id))
            useContactStore.getState().setSelectedRows([])

            toast.success('Contacts deleted successfully!', { duration: 3000 })
            setOpen(false)
        } catch (error) {
            console.error("Failed to delete contacts", error)
            toast.error("Failed to delete contacts. Please try again.", { duration: 3000 })
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="sm:max-w-[425px] [&>button.absolute.top-4.right-4]:hidden">
                <DialogClose asChild>
                    <Button
                        onClick={() => {
                            setOpen(false)
                        }}
                        className="absolute right-2 top-2 rounded-sm ring-offset-background transition-opacity hover:opacity-100 focus:outline-none"
                        aria-label="Close"
                        variant="ghost"
                    >
                        <img src={clearSvg} alt="" className='h-4 w-4' />
                    </Button>
                </DialogClose>
                <DialogHeader>
                    <DialogTitle>Delete Contact{selectedContacts.length > 1 ? "s" : ""}</DialogTitle>
                    <DialogDescription>
                        Are you sure you want to delete {selectedContacts.length > 1 ? selectedContacts.length : "this"} contact{selectedContacts.length > 1 ? "s" : ""}?
                    </DialogDescription>
                </DialogHeader>

                {loading ? (
                    <div className="text-center py-6">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900 mx-auto"></div>
                        <p className="mt-2 text-gray-600 text-sm">Deleting contact{selectedContacts.length > 1 ? "s" : ""}...</p>
                    </div>
                ) : (
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="outline">Cancel</Button>
                        </DialogClose>
                        <Button onClick={handleDelete} variant="destructive">
                            Delete
                        </Button>
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    )
}

export default DeleteConfirmDialog
