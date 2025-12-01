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
import { deleteNote } from "@/api/contact"
import { toast } from '@/lib/toast-utils'
import { useState } from "react"
import { Loader2 } from "lucide-react"

type Props = {
    open: boolean
    setOpen: React.Dispatch<React.SetStateAction<boolean>>
    deleteNotesId: number | string
    refreshData: () => void
}

const ConfirmDeleteNotes = ({ open, setOpen, deleteNotesId, refreshData }: Props) => {
    const [loading, setLoading] = useState(false)

    const handleDelete = async () => {
        setLoading(true)
        try {
            await deleteNote(deleteNotesId as number)
            refreshData();
            toast.success('Note deleted successfully', {
                duration: 3000
            })
        } catch (error) {
            toast.error('Failed to delete Notes', {
                duration: 3000
            })
        } finally {
            setLoading(false)
            setOpen(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Delete Notes</DialogTitle>
                    <DialogDescription>
                        Are you sure you want to delete this Note?
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">Cancel</Button>
                    </DialogClose>
                    <Button onClick={handleDelete} variant="destructive" disabled={loading}>
                        {loading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Deleting...
                            </>
                        ) : (
                            'Delete'
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default ConfirmDeleteNotes
