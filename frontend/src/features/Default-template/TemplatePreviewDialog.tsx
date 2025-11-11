"use client"

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

interface TemplatePreviewDialogProps {
    open: boolean
    onClose: () => void
    title?: string
    htmlContent?: string
}

export default function TemplatePreviewDialog({
    open,
    onClose,
    title,
    htmlContent,
}: TemplatePreviewDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="w-[95vw] md:max-w-[90vw] lg:max-w-[900px] xl:max-w-[1024px] max-h-[95vh] p-0 overflow-hidden rounded-2xl">
                <DialogHeader className="px-6 pt-6 pb-2">
                    <DialogTitle>Preview: {title}</DialogTitle>
                </DialogHeader>

                <Separator className="bg-gray-300 h-[1px]" />

                <div className="overflow-y-auto max-h-[75vh] px-6 pb-6">
                    <div
                        className="border rounded-md p-4 bg-white"
                        dangerouslySetInnerHTML={{ __html: htmlContent || "<p>No content</p>" }}
                    />
                </div>

                <DialogFooter className="px-6 py-3 border-t">
                    <Button variant="outline" onClick={onClose}>
                        Close
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
