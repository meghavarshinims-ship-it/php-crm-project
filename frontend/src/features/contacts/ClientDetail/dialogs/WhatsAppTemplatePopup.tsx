import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogClose,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useEffect, useRef, useState } from "react"
import SendIcon from '@/assets/Contact/SendIcon.svg'
import clearSvg from '@/assets/clearFilter.svg'
import { useContactStore } from "@/stores/contactStore"


// export function WhatsAppTemplatePopup({
//     open,
//     setOpen
// }: {
//     open: boolean
//     setOpen: (v: boolean) => void
// }) {
//     const [body, setBody] = useState("")
//     const [headerImage, setHeaderImage] = useState("")
//     const [fileName, setFileName] = useState("")
//     const [buttonText, setButtonText] = useState("Get In Touch")
//     const fileInputRef = useRef<HTMLInputElement | null>(null)
//     const selectedWhatsAppTemplate = useContactStore((state) => state.selectedWhatsAppTemplate)
//     const setSelectedWhatsAppTemplate = useContactStore((state) => state.setSelectedWhatsAppTemplate)


//     const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
//         const file = e.target.files?.[0]
//         if (file) {
//             setHeaderImage(URL.createObjectURL(file))
//             setFileName(file.name)
//         }
//     }


//     useEffect(() => {
//         if (selectedWhatsAppTemplate) {
//             setBody(selectedWhatsAppTemplate.preview_text || "")
//             setButtonText(selectedWhatsAppTemplate.button_text || "Get In Touch")
//         }
//     }, [selectedWhatsAppTemplate])

//     return (
//         <Dialog open={open} onOpenChange={setOpen}>
//             <DialogContent className="flex flex-col max-w-[90vw] md:max-w-4xl [&>button.absolute.top-4.right-4]:hidden">
//                 <DialogHeader>
//                     <DialogTitle>Send WhatsApp Template</DialogTitle>
//                 </DialogHeader>
//                 <DialogClose asChild>
//                     <Button
//                         onClick={() => setOpen(false)}
//                         className="absolute right-2 top-2 rounded-sm"
//                         aria-label="Close"
//                         variant="ghost"
//                     >
//                         <img src={clearSvg} alt="" className="h-4 w-4" />
//                     </Button>
//                 </DialogClose>

//                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6 overflow-y-auto">
//                     {/* Left Editor */}
//                     <div className="flex flex-col gap-4">
//                         {/* Template Name */}
//                         <div>
//                             <label className="block text-sm font-medium mb-1 text-gray-500">
//                                 Selected Template
//                             </label>
//                             <p className="bg-[#EEF0FE] text-[var(--crm-btn-color)] p-2 rounded-lg text-sm pl-4">
//                                 {selectedWhatsAppTemplate?.name || "Unnamed Template"}
//                             </p>
//                         </div>

//                         {/* Header */}
//                         <div className="rounded-lg bg-[#F9F9FF] p-4">
//                             <label className="block text-sm font-medium mb-1">
//                                 Show header
//                             </label>
//                             <div className="flex items-center gap-3 rounded-md p-2 justify-between">
//                                 <div className="flex items-center gap-3">
//                                     {headerImage ? (
//                                         <img
//                                             src={headerImage}
//                                             alt="Header"
//                                             className="w-16 h-16 object-cover rounded"
//                                         />
//                                     ) : (
//                                         <div className="w-16 h-16 bg-gray-200 rounded flex items-center justify-center text-xs text-gray-500">
//                                             No Image
//                                         </div>
//                                     )}
//                                     {fileName && (
//                                         <p className="text-xs text-black mt-2 truncate">
//                                             {fileName}
//                                         </p>
//                                     )}
//                                 </div>
//                                 <input
//                                     type="file"
//                                     accept="image/*"
//                                     ref={fileInputRef}
//                                     className="hidden"
//                                     onChange={handleFileChange}
//                                 />
//                                 <Button
//                                     variant="secondary"
//                                     className="text-xs bg-white text-black"
//                                     onClick={() => fileInputRef.current?.click()}
//                                 >
//                                     {headerImage ? "Replace Image" : "Upload Image"}
//                                 </Button>
//                             </div>
//                         </div>

//                         {/* Body */}
//                         <div>
//                             <label className="block text-sm font-medium mb-1">Body</label>
//                             <Textarea
//                                 rows={6}
//                                 value={body}
//                                 onChange={(e) => setBody(e.target.value)}
//                                 className="resize-none text-[var(--crm-btn-color)] bg-[#EEF0FE] rounded-lg p-2"
//                             />
//                         </div>

//                         {/* Button */}
//                         <div>
//                             <label className="block text-sm font-medium mb-1">Button</label>
//                             <Input
//                                 value={buttonText}
//                                 onChange={(e) => setButtonText(e.target.value)}
//                                 className="text-[var(--crm-btn-color)] bg-[#EEF0FE] rounded-lg p-2"
//                             />
//                         </div>
//                     </div>

//                     {/* Right Preview */}
//                     <div className="flex flex-col gap-4 justify-center items-center bg-[#F9F9FF] p-4">
//                         <div className="border rounded-lg p-4 bg-white shadow-sm">
//                             {headerImage && (
//                                 <img
//                                     src={headerImage}
//                                     alt="Preview Header"
//                                     className="w-full h-40 object-cover rounded-lg mb-4"
//                                 />
//                             )}
//                             <div className="text-sm whitespace-pre-line">{body}</div>
//                             <Button className="mt-4 w-full bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]">
//                                 {buttonText}
//                             </Button>
//                         </div>
//                     </div>
//                 </div>

//                 <DialogFooter className="flex justify-end gap-2 mt-4">
//                     <Button variant="outline" onClick={() => setOpen(false)}>
//                         Discard
//                     </Button>
//                     <Button
//                         onClick={() => alert("Send action")}
//                         className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] flex items-center gap-2"
//                     >
//                         <img src={SendIcon} alt="" className="w-4 h-4" />
//                         <span>Send</span>
//                     </Button>
//                 </DialogFooter>
//             </DialogContent>
//         </Dialog>
//     )
// }
export function WhatsAppTemplatePopup({
    open,
    setOpen,
    setTemplateSend
}: {
    open: boolean
    setOpen: (v: boolean) => void
    setTemplateSend: (v: boolean) => void
}) {
    const [body, setBody] = useState("")
    const [headerImage, setHeaderImage] = useState("")
    const [fileName, setFileName] = useState("")
    const [buttonText, setButtonText] = useState("Get In Touch")
    const [headerFile, setHeaderFile] = useState<File | null>(null)
    const fileInputRef = useRef<HTMLInputElement | null>(null)

    const selectedWhatsAppTemplate = useContactStore((state) => state.selectedWhatsAppTemplate)
    const setSelectedWhatsAppTemplate = useContactStore((state) => state.setSelectedWhatsAppTemplate)

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            setHeaderImage(URL.createObjectURL(file))
            setFileName(file.name)
            setHeaderFile(file) // Store the actual file for later use
        }
    }

    useEffect(() => {
        if (selectedWhatsAppTemplate) {
            setBody(selectedWhatsAppTemplate.preview_text || "")
            setButtonText(selectedWhatsAppTemplate.button_text || "Get In Touch")

            // Reset header image when template changes
            setHeaderImage("")
            setFileName("")
            setHeaderFile(null)
        }
    }, [selectedWhatsAppTemplate])

    const prepareFinalData = async () => {
        if (!selectedWhatsAppTemplate) {
            console.error("No template selected")
            return null
        }

        // Convert file to base64 if header image exists
        let headerImageBase64 = null
        if (headerFile) {
            try {
                headerImageBase64 = await fileToBase64(headerFile)
            } catch (error) {
                console.error("Error converting image to base64:", error)
            }
        }

        // Prepare the final template data
        const finalTemplateData = {
            ...selectedWhatsAppTemplate, // Keep original template properties
            preview_text: body.trim(),
            button_text: buttonText.trim(),
            header: {
                type: headerFile ? "image" : "text",
                image: headerImageBase64 ? {
                    data: headerImageBase64,
                    filename: fileName,
                    mimeType: headerFile?.type || "image/jpeg"
                } : null,
                text: headerFile ? null : selectedWhatsAppTemplate?.header?.text || null
            },
            // Add metadata for tracking modifications
            modified_at: new Date().toISOString(),
            is_customized: true,
            customizations: {
                body_modified: body.trim() !== (selectedWhatsAppTemplate.preview_text || ""),
                button_modified: buttonText.trim() !== (selectedWhatsAppTemplate.button_text || "Get In Touch"),
                header_image_added: !!headerFile
            }
        }

        return finalTemplateData
    }

    const handleSend = async () => {
        try {
            const finalData = await prepareFinalData()

            if (!finalData) {
                alert("Error preparing template data")
                return
            }

            // Validate required fields
            if (!finalData.preview_text.trim()) {
                alert("Body text is required")
                return
            }

            if (!finalData.button_text.trim()) {
                alert("Button text is required")
                return
            }

            // Update the store with the final prepared data
            setSelectedWhatsAppTemplate(finalData as any)

            console.log("Final template data prepared:", finalData)

            setTemplateSend(true)
            setOpen(false)
        } catch (error) {
            console.error("Error in handleSend:", error)
            alert("An error occurred while preparing the template")
        }
    }

    const handleDiscard = () => {
        // Reset form to original template values
        if (selectedWhatsAppTemplate) {
            setBody(selectedWhatsAppTemplate.preview_text || "")
            setButtonText(selectedWhatsAppTemplate.button_text || "Get In Touch")
        }

        // Clear header image
        setHeaderImage("")
        setFileName("")
        setHeaderFile(null)

        // Close popup
        setOpen(false)
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="flex flex-col max-w-[90vw] md:max-w-4xl [&>button.absolute.top-4.right-4]:hidden">
                <DialogHeader>
                    <DialogTitle>Send WhatsApp Template</DialogTitle>
                </DialogHeader>
                <DialogClose asChild>
                    <Button
                        onClick={handleDiscard}
                        className="absolute right-2 top-2 rounded-sm"
                        aria-label="Close"
                        variant="ghost"
                    >
                        <img src={clearSvg} alt="" className="h-4 w-4" />
                    </Button>
                </DialogClose>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 overflow-y-auto">
                    {/* Left Editor */}
                    <div className="flex flex-col gap-4">
                        {/* Template Name */}
                        <div>
                            <label className="block text-sm font-medium mb-1 text-gray-500">
                                Selected Template
                            </label>
                            <p className="bg-[#EEF0FE] text-[var(--crm-btn-color)] p-2 rounded-lg text-sm pl-4">
                                {selectedWhatsAppTemplate?.name || "Unnamed Template"}
                            </p>
                        </div>

                        {/* Header */}
                        <div className="rounded-lg bg-[#F9F9FF] p-4">
                            <label className="block text-sm font-medium mb-1">
                                Show header
                            </label>
                            <div className="flex items-center gap-3 rounded-md p-2 justify-between">
                                <div className="flex items-center gap-3">
                                    {headerImage ? (
                                        <img
                                            src={headerImage}
                                            alt="Header"
                                            className="w-16 h-16 object-cover rounded"
                                        />
                                    ) : (
                                        <div className="w-16 h-16 bg-gray-200 rounded flex items-center justify-center text-xs text-gray-500">
                                            No Image
                                        </div>
                                    )}
                                    {fileName && (
                                        <p className="text-xs text-black mt-2 truncate">
                                            {fileName}
                                        </p>
                                    )}
                                </div>
                                <input
                                    type="file"
                                    accept="image/*"
                                    ref={fileInputRef}
                                    className="hidden"
                                    onChange={handleFileChange}
                                />
                                <Button
                                    variant="secondary"
                                    className="text-xs bg-white text-black"
                                    onClick={() => fileInputRef.current?.click()}
                                >
                                    {headerImage ? "Replace Image" : "Upload Image"}
                                </Button>
                            </div>
                        </div>

                        {/* Body */}
                        <div>
                            <label className="block text-sm font-medium mb-1">Body</label>
                            <Textarea
                                rows={6}
                                value={body}
                                onChange={(e) => setBody(e.target.value)}
                                className="resize-none text-[var(--crm-btn-color)] bg-[#EEF0FE] rounded-lg p-2"
                            />
                        </div>

                        {/* Button */}
                        <div>
                            <label className="block text-sm font-medium mb-1">Button</label>
                            <Input
                                value={buttonText}
                                onChange={(e) => setButtonText(e.target.value)}
                                className="text-[var(--crm-btn-color)] bg-[#EEF0FE] rounded-lg p-2"
                            />
                        </div>
                    </div>

                    {/* Right Preview */}
                    <div className="flex flex-col gap-4 justify-center items-center bg-[#F9F9FF] p-4">
                        <div className="border rounded-lg p-4 bg-white shadow-sm">
                            {headerImage && (
                                <img
                                    src={headerImage}
                                    alt="Preview Header"
                                    className="w-full h-40 object-cover rounded-lg mb-4"
                                />
                            )}
                            <div className="text-sm whitespace-pre-line">{body}</div>
                            <Button className="mt-4 w-full bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]">
                                {buttonText}
                            </Button>
                        </div>
                    </div>
                </div>

                <DialogFooter className="flex justify-end gap-2 mt-4">
                    <Button variant="outline" onClick={handleDiscard}>
                        Discard
                    </Button>
                    <Button
                        onClick={handleSend}
                        className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] flex items-center gap-2"
                    >
                        <img src={SendIcon} alt="" className="w-4 h-4" />
                        <span>Send</span>
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

// Utility function to convert file to base64
const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.readAsDataURL(file)
        reader.onload = () => {
            if (typeof reader.result === 'string') {
                // Remove the data:image/jpeg;base64, prefix to get just the base64 string
                const base64String = reader.result.split(',')[1]
                resolve(base64String)
            } else {
                reject(new Error('Failed to convert file to base64'))
            }
        }
        reader.onerror = (error) => reject(error)
    })
}
