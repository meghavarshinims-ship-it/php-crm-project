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
import { deleteMailLog } from "@/api/contact"
import { toast } from '@/lib/toast-utils'
import { useState } from "react"
import { Loader2 } from "lucide-react"
import { useContactStore } from "@/stores/contactStore"

type Props = {
    open: boolean
    setOpen: React.Dispatch<React.SetStateAction<boolean>>
    deleteMailId: number | string
    refreshData: () => void
}

const ConfirmDeleteMailLog = ({ open, setOpen, deleteMailId, refreshData }: Props) => {
    const [loading, setLoading] = useState(false)
    const setIsAnyThingChangedInContactDetails = useContactStore((state) => state.setIsAnyThingChangedInContactDetails)
    const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)

    const handleDelete = async () => {
        setLoading(true)
        try {
            await deleteMailLog(deleteMailId as number)
            setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
            toast.success('Mail log deleted successfully', {
                duration: 3000
            })
            refreshData();
        } catch (error) {
            toast.error('Failed to delete mail log', {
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
                    <DialogTitle>Delete Mail Log</DialogTitle>
                    <DialogDescription>
                        Are you sure you want to delete this mail log?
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

export default ConfirmDeleteMailLog
