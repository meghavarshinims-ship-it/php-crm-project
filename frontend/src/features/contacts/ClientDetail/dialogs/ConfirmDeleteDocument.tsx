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
import { deleteDocument } from "@/api/contact"
import { toast } from '@/lib/toast-utils'
import { useState } from "react"
import { Loader2 } from "lucide-react"
import { useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

type Props = {
    open: boolean
    setOpen: React.Dispatch<React.SetStateAction<boolean>>
    deleteDocumentId: number | string
    contactId: number
}

const ConfirmDeleteDocument = ({ open, setOpen, deleteDocumentId, contactId }: Props) => {
    const [loading, setLoading] = useState(false)
    const queryClient = useQueryClient()
    const { t } = useTranslation();


    const handleDelete = async () => {
        setLoading(true)
        try {
            await deleteDocument(contactId, { "media_id": Number(deleteDocumentId) })
            queryClient.invalidateQueries({
                predicate: (query) =>
                    query.queryKey[0] === 'contacts' &&
                    query.queryKey[1] === 'detail' &&
                    query.queryKey[2] === contactId
            });

            queryClient.invalidateQueries({
                predicate: (query) =>
                    query.queryKey[0] === 'contacts' &&
                    query.queryKey[1] === 'activities' &&
                    query.queryKey[2] === contactId
            });
            toast.success(t('contact.details.docs_tab.delete_success'), {
                duration: 3000
            })
        } catch (error) {
            toast.error(t('contact.details.docs_tab.delete_failed'), {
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
                    <DialogTitle>{t('contact.details.docs_tab.delete_title')}</DialogTitle>
                    <DialogDescription>
                        {t('contact.details.docs_tab.delete_confirmation')}
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">{t('common.cancel')}</Button>
                    </DialogClose>
                    <Button onClick={handleDelete} variant="destructive" disabled={loading}>
                        {loading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                {t('common.deleting')}
                            </>
                        ) : (
                            t('common.delete')
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default ConfirmDeleteDocument
