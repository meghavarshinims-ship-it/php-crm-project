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
import { toast } from "@/lib/toast-utils"
import { useState } from "react"
import { useTranslation } from "react-i18next";
import { Trash2 } from "lucide-react";

type Props = {
    open: boolean
    setOpen: (open: boolean) => void
    onConfirm: () => Promise<void>
    count: number
}

const DeleteConfirmDialog = ({ open, setOpen, onConfirm, count }: Props) => {
    const [loading, setLoading] = useState(false)
    const { t } = useTranslation();

    const handleDelete = async () => {
        setLoading(true)
        try {
            await onConfirm()
            setOpen(false)
        } catch (error) {
            console.error("Failed to delete", error)
            toast.error("Failed to delete. Please try again.")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>{t("product_list.delete_confirmation.title") || "Delete Product"}</DialogTitle>
                    <DialogDescription>
                        {count > 1
                            ? `${t("product_list.delete_confirmation.multiple_delete") || "Are you sure you want to delete"} ${count} ${t("product_list.delete_confirmation.multiple_products") || "products"}?`
                            : t("product_list.delete_confirmation.msg") || "Are you sure you want to delete this product?"
                        }
                    </DialogDescription>
                </DialogHeader>

                {loading ? (
                    <div className="text-center py-6">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900 mx-auto"></div>
                        <p className="mt-2 text-gray-600 text-sm">Deleting...</p>
                    </div>
                ) : (
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="outline" onClick={() => setOpen(false)} className="text-sm">
                                {t("product_list.delete_confirmation.cancelButton") || "Cancel"}
                            </Button>
                        </DialogClose>
                        <Button onClick={handleDelete} variant="destructive" className="text-sm">
                            {t("product_list.delete_confirmation.deleteButton") || "Delete"}
                        </Button>
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    )
}

export default DeleteConfirmDialog
