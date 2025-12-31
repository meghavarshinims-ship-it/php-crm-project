import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { useTranslation } from "react-i18next"

interface ConfirmDeleteDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onConfirm: () => void
    loading?: boolean
}

export function DeleteTwilioDetails({
    open,
    onOpenChange,
    onConfirm,
    loading = false,
}: ConfirmDeleteDialogProps) {
    const { t } = useTranslation();

    const handleDelete = () => {
        onConfirm()
        onOpenChange(false)
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[400px]">
                <DialogHeader>
                    <DialogTitle>{t('software_integration.common.delete_confirmation')}</DialogTitle>
                    <DialogDescription>
                        {t('software_integration.common.confirm_delete')}
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter className="flex gap-2 justify-end">
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={loading}
                    >
                        {t('software_integration.common.cancel')}
                    </Button>
                    <Button
                        variant="destructive"
                        onClick={handleDelete}
                        disabled={loading}
                    >
                        {loading ? t('software_integration.common.deleting') : t('software_integration.common.delete')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
