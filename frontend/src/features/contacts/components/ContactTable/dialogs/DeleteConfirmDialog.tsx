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
import { useTranslation } from "react-i18next";
type Props = {
    open: boolean
    setOpen: React.Dispatch<React.SetStateAction<boolean>>
}

const DeleteConfirmDialog = ({ open, setOpen }: Props) => {
    const [loading, setLoading] = useState(false)
    const selectedContacts = useContactStore((state) => state.selectedRows)
    const deleteSingleRow = useContactStore((state) => state.deleteSingleRow)
    const setIsAnyThingChangedInContactDetails = useContactStore((state) => state.setIsAnyThingChangedInContactDetails)
    const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)
    
    const handleDelete = async () => {
        setLoading(true)
        try {
            let ids = [];
            if (deleteSingleRow) {
                ids = [deleteSingleRow]
            } else {
                ids = selectedContacts.map(contact => contact.id)
            }
            await deleteContacts({ ids })
            // console.log("Deleted successfully")

            ids.forEach(id => useContactStore.getState().removeContact(id))
            useContactStore.getState().setSelectedRows([])

            toast.success(t("contact.delete_confirmation.delete_success_toast"), { duration: 3000 })
            setOpen(false)
            setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
        } catch (error) {
            console.error("Failed to delete contacts", error)
            toast.error(t("contact.delete_confirmation.delete_failed_toast"), { duration: 3000 })
        } finally {
            setLoading(false)
            useContactStore.getState().setDeleteSingleRow(null)
        }
    }
    const { t } = useTranslation();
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
                    {deleteSingleRow ?
                        <>
                            <DialogTitle>{ t("contact.delete_confirmation.title") }</DialogTitle>
                            <DialogDescription>
                                { t("contact.delete_confirmation.msg") }
                            </DialogDescription>
                        </>
                        :
                        <>
                            <DialogTitle>{ t("contact.delete_confirmation.title") }{selectedContacts.length > 1 ? "s" : ""}</DialogTitle>
                            <DialogDescription>
                                { t("contact.delete_confirmation.multiple_delete") } {selectedContacts.length > 1 ? selectedContacts.length : "this"} {selectedContacts.length > 1 ? t("contact.delete_confirmation.multiple_contact") : t("contact.delete_confirmation.single_contact")}?
                            </DialogDescription>
                        </>
                    }
                </DialogHeader>

                {loading ? (
                    <div className="text-center py-6">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900 mx-auto"></div>
                        <p className="mt-2 text-gray-600 text-sm">{selectedContacts.length > 1 ?  t("contact.delete_confirmation.deleting_multiple_contacts") : t("contact.delete_confirmation.deleting_single_contacts")}...</p>
                    </div>
                ) : (
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="outline" onClick={() => {
                                useContactStore.getState().setDeleteSingleRow(null)
                                setOpen(false)
                            }}>{t("contact.delete_confirmation.cancelButton")}</Button>
                        </DialogClose>
                        <Button onClick={handleDelete} variant="destructive">
                            {t("contact.delete_confirmation.deleteButton")}
                        </Button>
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    )
}

export default DeleteConfirmDialog
