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
import { deleteCallLog } from "@/api/contact"
import { toast } from '@/lib/toast-utils'
import { useState } from "react"
import { Loader2 } from "lucide-react"
import { useContactStore } from "@/stores/contactStore"

type Props = {
    open: boolean
    setOpen: React.Dispatch<React.SetStateAction<boolean>>
    deleteCallLogId: number | string
    refreshData: () => void
}

const ConfirmDeleteCallLog = ({ open, setOpen, deleteCallLogId, refreshData }: Props) => {
    const [loading, setLoading] = useState(false)
    const setIsAnyThingChangedInContactDetails = useContactStore((state) => state.setIsAnyThingChangedInContactDetails)
    const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)

    const handleDelete = async () => {
        setLoading(true)
        try {
            await deleteCallLog(deleteCallLogId as number)
            refreshData();
            setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
            toast.success('call log deleted successfully', {
                duration: 3000
            })
        } catch (error) {
            toast.error('Failed to delete call log', {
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
                    <DialogTitle>Delete call log</DialogTitle>
                    <DialogDescription>
                        Are you sure you want to delete this call log?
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

export default ConfirmDeleteCallLog
