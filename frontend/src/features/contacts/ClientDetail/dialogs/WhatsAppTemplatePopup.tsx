import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogClose,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
// import { Input } from "@/components/ui/input"
// import { Textarea } from "@/components/ui/textarea"
import { useEffect, useState } from "react"
import SendIcon from '@/assets/Contact/SendIcon.svg'
import clearSvg from '@/assets/clearFilter.svg'
import { useContactStore } from "@/stores/contactStore"
import { getApprovedWhatsAppTemplates, getApprovedWhatsAppTemplatesById } from "@/api/contact"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"


const handleSetTemplateData = async (template: any, setTemplateData: any, setHeaderImage: any, setFileName: any) => {
    try {
        const response = await getApprovedWhatsAppTemplatesById(template)
        setTemplateData(response)
        const urlObj = response?.media_urls
        setHeaderImage(urlObj || '')
        setFileName(response?.name || '')
    } catch (error) {
        console.log(error)
    }
}

export function WhatsAppTemplatePopup({
    open,
    setOpen,
    setTemplateList,
    templateList,
    setTemplateSend
}: {
    open: boolean
    setOpen: (v: boolean) => void
    setTemplateList: (v: any) => void
    templateList: any
    setTemplateSend: (v: boolean) => void
}) {
    const [template, setTemplate] = useState('')
    const [body, setBody] = useState("")
    const [headerImage, setHeaderImage] = useState<any>("")
    const [fileName, setFileName] = useState("")
    const [buttonText, setButtonText] = useState("Get In Touch")
    const [headerFile, setHeaderFile] = useState<File | null>(null)
    // const fileInputRef = useRef<HTMLInputElement | null>(null)
    const [templateData, setTemplateData] = useState<any>({})

    const selectedWhatsAppTemplate = useContactStore((state) => state.selectedWhatsAppTemplate)
    const setSelectedWhatsAppTemplate = useContactStore((state) => state.setSelectedWhatsAppTemplate)

    useEffect(() => {
        const fetchAllWhatsAppTemplates = async () => {
            try {
                const response = await getApprovedWhatsAppTemplates();
                setTemplateList(response.templates)
            } catch (error) {
                console.log(error)
            }
        }
        fetchAllWhatsAppTemplates()
    }, [])

    useEffect(() => {
        if (selectedWhatsAppTemplate) {
            setBody(selectedWhatsAppTemplate.preview_text || "")
            setButtonText(selectedWhatsAppTemplate.button_text || "Get In Touch")
            if (selectedWhatsAppTemplate.id !== 0) {
                handleSetTemplateData(selectedWhatsAppTemplate.id, setTemplateData, setHeaderImage, setFileName)
            }
            setHeaderFile(null)
        }
    }, [selectedWhatsAppTemplate])

    const prepareFinalData = async () => {
        if (!selectedWhatsAppTemplate) {
            console.error("No template selected");
            return null;
        }

        let headerImageBase64 = null;
        let headerPayload = null;

        // CASE 1: New image uploaded by user
        if (headerFile) {
            try {
                headerImageBase64 = await fileToBase64(headerFile);
                headerPayload = {
                    type: "image",
                    image: {
                        data: headerImageBase64,
                        filename: fileName,
                        mimeType: headerFile?.type || "image/jpeg",
                    },
                    text: null,
                };
            } catch (error) {
                console.error("Error converting image to base64:", error);
            }
        }

        // CASE 2: Existing image from server (no new file)
        else if (templateData?.media_urls?.IMAGE?.url) {
            headerPayload = {
                type: "image",
                image: {
                    url: templateData.media_urls.IMAGE.url,
                },
                text: null,
            };
        }

        // CASE 3: No image, fallback to text header
        else {
            headerPayload = {
                type: "text",
                text: selectedWhatsAppTemplate?.header?.text || null,
                image: null,
            };
        }

        const finalTemplateData = {
            ...selectedWhatsAppTemplate,
            preview_text: body.trim(),
            button_text: buttonText.trim(),
            header: headerPayload,
            modified_at: new Date().toISOString(),
            is_customized: true,
            customizations: {
                body_modified:
                    body.trim() !== (selectedWhatsAppTemplate.preview_text || ""),
                button_modified:
                    buttonText.trim() !==
                    (selectedWhatsAppTemplate.button_text || "Get In Touch"),
                header_image_added: !!headerFile,
            },
        };

        return finalTemplateData;
    };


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
        setSelectedWhatsAppTemplate({ id: 0, name: '', preview_text: '', button_text: '', image: '', header: { type: '', text: '', image: '' } })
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
                        <div className="flex flex-col gap-2 items-center w-full justify-center">
                            <Select onValueChange={(value) => {
                                setSelectedWhatsAppTemplate(templateList.find((item: any) => item.id === value));
                                setTemplate(value)
                            }}>
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Select a template" />
                                </SelectTrigger>
                                <SelectContent className="w-full">
                                    {templateList?.length > 0 && templateList.map((item: any) => (
                                        <SelectItem value={item.id}>{item.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Header */}
                        <div className="rounded-lg bg-[#F9F9FF] p-4">
                            <label className="block text-sm font-medium mb-1">
                                Show header
                            </label>
                            <div className="flex items-center gap-3 rounded-md p-2 justify-between">
                                <div className="flex items-center gap-3">
                                    {(() => {
                                        if (headerImage?.IMAGE) {
                                            return (
                                                <img
                                                    src={headerImage.IMAGE.url}
                                                    alt="Header"
                                                    className="w-16 h-16 object-cover rounded"
                                                />
                                            );
                                        } else if (headerImage?.VIDEO) {
                                            return (
                                                <video
                                                    controls
                                                    className="w-16 h-16 object-cover rounded"
                                                >
                                                    <source src={headerImage.VIDEO.url} type="video/mp4" />
                                                    Your browser does not support the video tag.
                                                </video>
                                            );
                                        } else if (headerImage?.PDF) {
                                            return (
                                                <a
                                                    href={headerImage.PDF.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="w-16 h-16 flex items-center justify-center bg-gray-100 border rounded text-xs text-blue-600 hover:underline"
                                                >
                                                    📄 View PDF
                                                </a>
                                            );
                                        } else if (headerImage?.LOCATION) {
                                            const { latitude, longitude, name, address } = headerImage.LOCATION;
                                            const mapUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;
                                            return (
                                                <a
                                                    href={mapUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="w-16 h-16 flex flex-col items-center justify-center bg-gray-100 border rounded text-xs text-center"
                                                >
                                                    📍 {name || 'Location'}
                                                    <span className="text-[10px] text-gray-500">
                                                        {address || `${latitude}, ${longitude}`}
                                                    </span>
                                                </a>
                                            );
                                        } else {
                                            return (
                                                <div className="w-16 h-16 bg-gray-200 rounded flex items-center justify-center text-xs text-gray-500">
                                                    No Preview
                                                </div>
                                            );
                                        }
                                    })()}


                                    {fileName && (
                                        <p className="text-xs text-black mt-2 truncate">
                                            {fileName}
                                        </p>
                                    )}
                                </div>
                                {/* <input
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
                                </Button> */}
                            </div>
                        </div>

                        {/* Body */}
                        <div>
                            <label className="block text-sm font-medium mb-1">Body</label>
                            {/* <Textarea
                                rows={6}
                                value={body}
                                onChange={(e) => setBody(e.target.value)}
                                className="resize-none text-[var(--crm-btn-color)] bg-[#EEF0FE] rounded-lg p-2"
                            /> */}
                            <p className="bg-[#EEF0FE] text-[var(--crm-btn-color)] p-2 rounded-lg text-sm pl-4 whitespace-pre-line">
                                {body}
                            </p>
                        </div>

                        {/* Button */}
                        <div>
                            <label className="block text-sm font-medium mb-1">Button</label>
                            {/* <Input
                                value={buttonText}
                                onChange={(e) => setButtonText(e.target.value)}
                                className="text-[var(--crm-btn-color)] bg-[#EEF0FE] rounded-lg p-2"
                            /> */}
                            <p className="bg-[#EEF0FE] text-[var(--crm-btn-color)] p-2 rounded-lg text-sm pl-4">
                                {buttonText}
                            </p>
                        </div>
                    </div>

                    {/* Right Preview */}
                    <div className="flex flex-col gap-4 justify-center items-center bg-[#F9F9FF] p-4">
                        <div className="border rounded-lg p-4 bg-white shadow-sm">
                            {headerImage && (
                                (() => {
                                    if (headerImage?.IMAGE) {
                                        return (
                                            <img
                                                src={headerImage.IMAGE.url}
                                                alt="Preview Header"
                                                className="w-full h-40 object-cover rounded-lg mb-4"
                                            />
                                        );
                                    } else if (headerImage?.VIDEO) {
                                        return (
                                            <video
                                                controls
                                                className="w-full h-40 object-cover rounded-lg mb-4"
                                            >
                                                <source src={headerImage.VIDEO.url} type="video/mp4" />
                                            </video>
                                        );
                                    } else if (headerImage?.PDF) {
                                        return (
                                            <a
                                                href={headerImage.PDF.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="w-full h-40 bg-gray-100 rounded-lg mb-4 flex items-center justify-center text-blue-600 font-medium hover:underline"
                                            >
                                                📄 Open PDF
                                            </a>
                                        );
                                    } else if (headerImage?.LOCATION) {
                                        const { latitude, longitude, name } = headerImage.LOCATION;
                                        return (
                                            <iframe
                                                src={`https://maps.google.com/maps?q=${latitude},${longitude}&z=15&output=embed`}
                                                className="w-full h-40 rounded-lg mb-4"
                                                title={name || "Map Preview"}
                                            ></iframe>
                                        );
                                    }
                                })()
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
                        disabled={template === '' ? true : false}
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
