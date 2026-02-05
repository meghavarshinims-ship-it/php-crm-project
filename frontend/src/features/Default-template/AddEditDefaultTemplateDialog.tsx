"use client"

import { useState, useEffect } from "react"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@radix-ui/react-separator"
import { CirclePlus } from "lucide-react"
import { cn } from "@/lib/utils"
import RichTextEditor from "@/components/commonTextEditorToolbar/EmailMarketingRichTextEditor"
import {
    useCreateDefaultEmailTemplate,
    useUpdateDefaultEmailTemplate,
    useDefaultEmailTemplate,
} from "./useDefaultEmailTemplates"

interface Props {
    isEdit?: boolean
    editData?: { id: number; template_name: string; content: string } | null
    onClose?: () => void
    showTrigger?: boolean // 👈 new prop
}

export default function AddEditDefaultTemplateDialog({
    isEdit = false,
    editData = null,
    onClose,
    showTrigger = false,
}: Props) {
    const [open, setOpen] = useState(false)
    const [templateName, setTemplateName] = useState("")
    const [htmlCode, setHtmlCode] = useState("<p>Hello, world!</p>")
    const [errors, setErrors] = useState<Record<string, string>>({})

    const createTemplate = useCreateDefaultEmailTemplate()
    const updateTemplate = useUpdateDefaultEmailTemplate()

    // ✅ Fetch fresh data when editing
    const { data: fetchedTemplate, isLoading: isFetching } = useDefaultEmailTemplate(
        editData?.id || 0
    )

    // ✅ Auto-open when editData changes (and form reset)
    useEffect(() => {
        if (isEdit) {
            setOpen(!!editData) // Open if we have editData
        } else {
            setOpen(false)
        }
    }, [isEdit, editData])

    // ✅ Populate form when fetched data or editData changes
    useEffect(() => {
        if (isEdit && editData) {
            if (fetchedTemplate?.data) {
                setTemplateName(fetchedTemplate.data.template_name)
                setHtmlCode(fetchedTemplate.data.content)
            } else {
                setTemplateName(editData.template_name)
                setHtmlCode(editData.content)
            }
        } else if (!isEdit) {
            resetForm()
        }
    }, [editData?.id, fetchedTemplate, isEdit])

    const validateForm = () => {
        const newErrors: Record<string, string> = {}
        if (!templateName.trim()) newErrors.templateName = "Template Name is required12"
        if (!htmlCode.trim() || htmlCode === "<p><br></p>")
            newErrors.htmlCode = "Template content is required"
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSave = async () => {
        if (!validateForm()) return
        const payload = { template_name: templateName, content: htmlCode }

        try {
            if (isEdit && editData?.id) {
                await updateTemplate.mutateAsync({ id: editData.id, payload })
            } else {
                await createTemplate.mutateAsync(payload)
            }

            setOpen(false)
            resetForm()
            onClose?.()
        } catch (error) {
            console.error("Error saving template:", error)
            alert("Failed to save template.")
        }
    }

    const resetForm = () => {
        setTemplateName("")
        setHtmlCode("<p>Hello, world!</p>")
        setErrors({})
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(isOpen) => {
                setOpen(isOpen)
                if (!isOpen) {
                    resetForm()
                    onClose?.()
                }
            }}
        >
            {showTrigger && !isEdit && (
                <DialogTrigger asChild>
                    <Button className="bg-blue-600 hover:bg-blue-700 text-white flex gap-2">
                        <CirclePlus className="h-4 w-4" /> Add Template
                    </Button>
                </DialogTrigger>
            )}

            <DialogContent className="w-[95vw] md:max-w-[90vw] lg:max-w-[900px] xl:max-w-[1024px] rounded-2xl overflow-hidden p-0">
                <div className="flex flex-col max-h-[95vh]">
                    <div className="px-6 pt-6 pb-5 flex-shrink-0">
                        <DialogHeader>
                            <DialogTitle>
                                {isEdit ? "Edit Default Template" : "New Default Template"}
                            </DialogTitle>
                        </DialogHeader>
                    </div>

                    <Separator className="bg-gray-300 h-[1px]" />

                    {isEdit && isFetching ? (
                        <div className="flex-1 flex items-center justify-center text-gray-500">
                            Loading template...
                        </div>
                    ) : (
                        <div className="pt-4 pb-0 overflow-y-auto px-6">
                            <div className="mb-4">
                                <Label className="mb-3">
                                    Template Name <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    value={templateName}
                                    onChange={(e) => setTemplateName(e.target.value)}
                                    className={cn(errors.templateName && "border-red-500")}
                                    placeholder="Enter template name"
                                />
                                {errors.templateName && (
                                    <p className="text-xs text-red-500 mt-1">{errors.templateName}</p>
                                )}
                            </div>

                            <div>
                                <Label className="mb-3">
                                    HTML Content <span className="text-red-500">*</span>
                                </Label>
                                <RichTextEditor
                                    value={htmlCode}
                                    onChange={(val) => setHtmlCode(val)}
                                    placeholder="Enter email HTML content..."
                                    error={!!errors.htmlCode}
                                />
                                {errors.htmlCode && (
                                    <p className="text-xs text-red-500 mt-1">{errors.htmlCode}</p>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="flex justify-end gap-2 px-6 py-3 border-t border-gray-200">
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setOpen(false)}>
                                Cancel
                            </Button>
                            <Button onClick={handleSave}>
                                {isEdit ? "Update" : "Save"}
                            </Button>
                        </DialogFooter>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
