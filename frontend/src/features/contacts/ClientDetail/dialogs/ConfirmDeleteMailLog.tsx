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
import { useTranslation } from "react-i18next"

type Props = {
    open: boolean
    setOpen: React.Dispatch<React.SetStateAction<boolean>>
    deleteMailId: number | string
    refreshData: () => void
}

const ConfirmDeleteMailLog = ({ open, setOpen, deleteMailId, refreshData }: Props) => {
    const [loading, setLoading] = useState(false)
    const { t } = useTranslation();

    const handleDelete = async () => {
        setLoading(true)
        try {
            await deleteMailLog(deleteMailId as number)
            toast.success(t('contact.details.email_box.mail_log_delete_success'), {
                duration: 3000
            })
            refreshData();
        } catch (error) {
            toast.error(t('contact.details.email_box.mail_log_delete_failed'), {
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
                    <DialogTitle>{t('common.delete_mail_log')}</DialogTitle>
                    <DialogDescription>
                        {t('common.delete_mail_log_confirmation')}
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

export default ConfirmDeleteMailLog
