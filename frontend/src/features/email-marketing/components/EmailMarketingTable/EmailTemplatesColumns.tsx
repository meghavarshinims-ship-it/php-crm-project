import { useState, useRef } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { MoreVertical, Trash2, PencilLine, Eye } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, } from "@/components/ui/dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useEmailTemplateById } from "../../hooks/useEmailTemplates"

// ===== Type =====
export interface DocumentItem {
    id: number
    title: string
    name: string
    updated_at: string
    updated_by: {
        first_name: string
        profile_picture?: string
    }
}

// ===== Main Component =====
export const getDocumentColumns = (
    onDelete?: (id: number) => void
): ColumnDef<DocumentItem, any>[] => [
    {
        accessorKey: "name",
        header: () => <div className="font-semibold">Title</div>,
        cell: ({ row }) => (
            <div className="font-semibold text-gray-700">
                <div className="flex gap-2 items-center">
                    <PencilLine className="h-4 w-4" />
                    {row.original.name}
                </div>
            </div>
        ),
    },
    {
        accessorKey: "updated_at",
        header: () => <div className="font-semibold">Updated On</div>,
        cell: ({ row }) => (
            <div className="text-gray-600 font-semibold">{row.original.updated_at}</div>
        ),
    },
    {
        accessorKey: "updated_by.first_name",
        header: () => <div className="font-semibold">Updated By</div>,
        cell: ({ row }) => (
            <div className="text-gray-600 font-semibold">
                <div className="flex gap-2 items-center">
                    <Avatar>
                        <AvatarImage src={row.original.updated_by?.profile_picture || ''} />
                        <AvatarFallback className="font-bold">
                            {row.original.updated_by?.first_name
                                ? row.original.updated_by?.first_name.charAt(0).toUpperCase()
                                : "?"}
                        </AvatarFallback>
                    </Avatar>
                    <div>{row.original.updated_by?.first_name}</div>
                </div>
            </div>
        ),
    },
    {
        id: "action",
        header: () => <div className="font-semibold">Action</div>,
        cell: ({ row }) => {
            const item = row.original
            const [openPreview, setOpenPreview] = useState(false)
            // const [openEdit, setOpenEdit] = useState(false)
            // const [setHtmlCode] = useState("<p>This is sample content.</p>")
            // const [templateName, setTemplateName] = useState(item.title)
            const textRef = useRef<HTMLDivElement>(null)
            const [selectedId, setSelectedId] = useState<number | null>(null)
            const { data: templateData, isLoading: loadingTemplate } = useEmailTemplateById(selectedId ?? undefined, !!selectedId)

            return (
                <>
                    {/* ===== Action Menu ===== */}
                    <Popover>
                        <PopoverTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button size="icon" variant="ghost">
                                <MoreVertical className="w-4 h-4" />
                            </Button>
                        </PopoverTrigger>

                        <PopoverContent className="w-[150px] p-0 right-0 absolute">
                            <div className="flex flex-col">
                                {/* ===== Preview ===== */}
                                <div
                                    className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4"
                                    onClick={(event) => {
                                        event.stopPropagation()
                                        setSelectedId(item.id) // fetch this template
                                        setOpenPreview(true)
                                    }}
                                >
                                    <Eye className="w-5 h-5 text-muted-foreground" />
                                    <span className="text-md text-muted-foreground font-medium">Preview</span>
                                </div>

                                {/* ===== Edit ===== */}
                                <div
                                    className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4"
                                    // onClick={(event) => {
                                    //     event.stopPropagation()
                                    //     setOpenEdit(true)
                                    // }}
                                >
                                    <PencilLine className="w-5 h-5 text-muted-foreground" />
                                    <span className="text-md text-muted-foreground font-medium">Edit</span>
                                </div>

                                {/* ===== Delete ===== */}
                                <div
                                    className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4"
                                    onClick={(event) => {
                                        event.stopPropagation()
                                        onDelete?.(item.id)
                                    }}
                                >
                                    <Trash2 className="w-5 h-5 text-muted-foreground" />
                                    <span className="text-md text-muted-foreground font-medium">Delete</span>
                                </div>
                            </div>
                        </PopoverContent>
                    </Popover>

                    {/* ===== Preview Dialog ===== */}
                    <Dialog open={openPreview} onOpenChange={setOpenPreview}>
                        <DialogContent className="w-[95vw] rounded-2xl p-0 md:max-w-[70%] lg:max-w-[900px] xl:max-w-[1024px] overflow-hidden">
                            <div className="grid h-[95vh] md:h-[560px] lg:h-[560px] xl:h-[75vh] 2xl:h-[70vh] grid-rows-[auto,1fr,auto]">
                                <div className="px-6 pt-6 pb-2">
                                    <DialogHeader>
                                        <DialogTitle className="mb-2">Preview</DialogTitle>
                                    </DialogHeader>
                                </div>
                                <div className="pb-0 overflow-y-auto px-6">
                                    <div className="grid gap-4 pb-4 overflow-y-auto pr-2 pl-1">
                                        <div className="border border-gray-300 rounded-md p-3">
                                            {/* <h2 className="text-lg font-semibold mb-3">
                                                {loadingTemplate ? "Loading..." : templateData?.name || "Untitled Template"}
                                            </h2> */}
                                            <div
                                                ref={textRef}
                                                className="w-full min-h-[16rem] font-mono outline-none text-gray-800"
                                                dangerouslySetInnerHTML={{
                                                    __html: loadingTemplate
                                                    ? "<p>Loading content...</p>"
                                                    : templateData?.html_content || "<p>No content available</p>",
                                                }}
                                            />
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-background flex w-full flex-col justify-end gap-2 px-6 py-2 sm:flex-row">
                                    <DialogFooter className="flex  justify-end gap-2 pt-2">
                                        <Button variant="outline" onClick={() => setOpenPreview(false)}>
                                            Close
                                        </Button>
                                    </DialogFooter>
                                </div>
                            </div>
                        </DialogContent>
                    </Dialog>

                    {/* ===== Edit Dialog ===== */}
                    {/* <Dialog open={openEdit} onOpenChange={setOpenEdit}>
                        <DialogContent className="w-[95vw] overflow-hidden rounded-2xl p-0 md:max-w-[70%] lg:max-w-[900px] xl:max-w-[1024px]">
                            <div className="grid grid-rows-[auto,1fr,auto]">
                                <div className="px-6 pt-6 pb-2">
                                    <DialogHeader>
                                        <DialogTitle className="mb-2">Edit Template</DialogTitle>
                                    </DialogHeader>

                                    <div className="border border-gray-300 rounded-md p-3"> */}
                                        {/* Template Name */}
                                        {/* <div className="mb-3">
                                            <Label className="pb-2 gap-0" htmlFor="templateName">
                                                Template Name <span className="text-red-500">*</span>
                                            </Label>
                                            <Input
                                                id="templateName"
                                                placeholder="Enter template name"
                                                value={templateName}
                                                onChange={(e) => setTemplateName(e.target.value)}
                                            />
                                        </div> */}
                                        {/* Subject */}
                                        {/* <div className="mb-3">
                                            <Label className="pb-2 gap-0" htmlFor="subject">
                                                Subject <span className="text-red-500">*</span>
                                            </Label>
                                            <Input
                                                id="subject"
                                                placeholder="Enter email subject"
                                                value={subject}
                                                onChange={(e) => setSubject(e.target.value)}
                                            />
                                        </div> */}
                                        {/* Editor */}
                                        {/* <div>
                                            <Label className="pb-2" htmlFor="editor">
                                                Main Content
                                            </Label>
                                            <div
                                                className="border border-gray-300
                                                        focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500
                                                        focus-within:bg-blue-50 rounded-md p-2"
                                            >
                                                <div
                                                    ref={textRef}
                                                    contentEditable
                                                    suppressContentEditableWarning
                                                    className="w-full min-h-[8rem] p-2 font-funnel outline-none 
                                                                empty:before:content-[attr(data-placeholder)]
                                                                empty:before:text-gray-400"
                                                    data-placeholder="Enter Description"
                                                    onInput={(e) => setHtmlCode(e.currentTarget.innerHTML)}
                                                />
                                                <TextEditorToolbar targetRef={textRef} />
                                            </div>
                                        </div> */}
                                        {/* <input
                                        type="text"
                                        value={templateName}
                                        onChange={(e) => setTemplateName(e.target.value)}
                                        className="w-full mb-3 p-2 border rounded-md font-medium outline-none focus:ring-2 focus:ring-blue-500"
                                        placeholder="Template Name"
                                        />
                                        <div
                                        ref={textRef}
                                        contentEditable
                                        suppressContentEditableWarning
                                        className="w-full min-h-[16rem] font-mono outline-none border border-gray-200 rounded-md p-3 text-gray-800 empty:before:content-[attr(data-placeholder)] empty:before:text-gray-400"
                                        data-placeholder="Edit your template content..."
                                        dangerouslySetInnerHTML={{ __html: htmlCode }}
                                        onInput={(e) => setHtmlCode(e.currentTarget.innerHTML)}
                                        /> */}
                                    {/* </div>

                                    <DialogFooter className="mt-4 flex gap-2">
                                        <Button
                                            variant="outline"
                                            onClick={() => setOpenEdit(false)}
                                        >
                                            Cancel
                                        </Button>
                                        <Button
                                            onClick={() => {
                                                alert(`Saved changes for: ${templateName}`)
                                                setOpenEdit(false)
                                            }}
                                        >
                                            Save
                                        </Button>
                                    </DialogFooter>
                                </div>
                            </div>
                        </DialogContent>
                    </Dialog> */}
                </>
            )
        },
    },
]