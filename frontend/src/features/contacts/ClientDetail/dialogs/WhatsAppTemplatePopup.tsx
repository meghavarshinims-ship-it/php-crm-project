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
import { Info } from "lucide-react"
import { useContactStore } from "@/stores/contactStore"
import { getApprovedWhatsAppTemplates, getApprovedWhatsAppTemplatesById } from "@/api/contact"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@radix-ui/react-separator"
import WhatsAppIconSvg from "@/assets/WhatsAppIcon.png"
import { useTranslation } from "react-i18next"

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
    const { t, i18n } = useTranslation()
    const [template, setTemplate] = useState('')
    const [body, setBody] = useState("")
    const [headerImage, setHeaderImage] = useState<any>("")
    const [fileName, setFileName] = useState("")
    const [buttonText, setButtonText] = useState(t("whatsapp.default_button"))
    const [headerFile, setHeaderFile] = useState<File | null>(null)
    const [templateData, setTemplateData] = useState<any>({})
    const [isMediaLoading, setIsMediaLoading] = useState(false)

    const selectedWhatsAppTemplate = useContactStore((state) => state.selectedWhatsAppTemplate)
    const setSelectedWhatsAppTemplate = useContactStore((state) => state.setSelectedWhatsAppTemplate)

    useEffect(() => {
        const fetchAllWhatsAppTemplates = async () => {
            try {
                const response = await getApprovedWhatsAppTemplates(i18n.language);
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
            setButtonText(selectedWhatsAppTemplate.button_text || t("whatsapp.default_button"))
            if (selectedWhatsAppTemplate.id !== 0) {
                setIsMediaLoading(true)
                handleSetTemplateData(selectedWhatsAppTemplate.id, setTemplateData, setHeaderImage, setFileName)
                    .finally(() => setIsMediaLoading(false))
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
                    (selectedWhatsAppTemplate.button_text || t("whatsapp.default_button")),
                header_image_added: !!headerFile,
            },
        };

        return finalTemplateData;
    };


    const handleSend = async () => {
        try {
            const finalData = await prepareFinalData()

            if (!finalData) {
                alert(t("whatsapp.error_prepare"))
                return
            }

            // Validate required fields
            if (!finalData.preview_text.trim()) {
                alert(t("whatsapp.body_required"))
                return
            }

            if (!finalData.button_text.trim()) {
                alert(t("whatsapp.button_required"))
                return
            }

            // Update the store with the final prepared data
            setSelectedWhatsAppTemplate(finalData as any)

            console.log("Final template data prepared:", finalData)

            setTemplateSend(true)
            setOpen(false)
        } catch (error) {
            console.error("Error in handleSend:", error)
            alert(t("whatsapp.error_generic"))
        }
    }

    const handleDiscard = () => {
        // Reset form to original template values
        if (selectedWhatsAppTemplate) {
            setBody(selectedWhatsAppTemplate.preview_text || "")
            setButtonText(selectedWhatsAppTemplate.button_text || t("whatsapp.default_button"))
        }

        // Clear header image
        setHeaderImage("")
        setFileName("")
        setHeaderFile(null)

        // Close popup
        setOpen(false)
        setSelectedWhatsAppTemplate({ id: 0, name: '', preview_text: '', button_text: '', image: '', header: { type: '', text: '', image: '' } })
    }

    const renderPreviewHeader = () => {
        if (isMediaLoading) {
            return (
                <div className="w-full h-40 bg-gray-200 rounded-lg mb-4 animate-pulse" />
            )
        }

        if (headerImage?.IMAGE) {
            return (
                <img
                    src={headerImage.IMAGE.url}
                    alt="Preview Header"
                    className="w-full h-40 object-cover rounded-lg mb-4"
                    onLoad={() => setIsMediaLoading(false)}
                />
            );
        } else if (headerImage?.VIDEO) {
            return (
                <video
                    controls
                    className="w-full h-40 object-cover rounded-lg mb-4"
                    onLoadedData={() => setIsMediaLoading(false)}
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
                    onLoad={() => setIsMediaLoading(false)}
                ></iframe>
            );
        }

        return null;
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="flex flex-col max-w-[90vw] md:max-w-[90%] lg:max-w-[900px] xl:max-w-[900px] [&>button.absolute.top-4.right-4]:hidden bg-white overflow-hidden p-3 md:p-5">
                <div className="grid grid-rows-[auto,1fr,auto] ">
                    <div className="pb-2">
                        <DialogHeader className="text-left">
                            <DialogTitle className="text-md md:text-lg">{t("whatsapp.send_template")}</DialogTitle>
                        </DialogHeader>
                        <DialogClose asChild className="py-0 md:py-2 h-6 md:h-9 mt-1 md:mt-2 px-2 md:px-4">
                            <Button
                                onClick={handleDiscard}
                                className="absolute right-2 top-2 rounded-sm"
                                aria-label="Close"
                                variant="ghost"
                            >
                                <img src={clearSvg} alt="" className="h-4 w-4" />
                            </Button>
                        </DialogClose>
                    </div>
                    <Separator className="bg-gray-300 h-[1px]" />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-6 overflow-y-auto pt-4 pb-0">
                        {/* Left Editor */}
                        <div className="flex flex-col gap-2">
                            {/* Template Name */}
                            <div className="flex flex-col gap-2 items-center w-full justify-center">
                                {/* Info Message */}
                                <div className="bg-blue-50 border-1 border-blue-200 p-2 rounded w-full flex items-start gap-2">
                                    <Info className="w-4 h-4 text-blue-500 mt-0.5" />
                                    <p className="text-xs text-blue-700">
                                        {t("whatsapp.utility_template_required_msg", "Please select a 'UTILITY' category template to initiate the conversation.")}
                                    </p>
                                </div>

                                <Select onValueChange={(value) => {
                                    setSelectedWhatsAppTemplate(templateList.find((item: any) => item.id === value));
                                    setTemplate(value)
                                }}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder={t("whatsapp.select_a_template")} />
                                    </SelectTrigger>
                                    <SelectContent className="w-full">
                                        {templateList?.length > 0 && templateList.map((item: any) => (
                                            <SelectItem value={item.id} key={item.id}>
                                                <div className="flex items-center justify-between w-full gap-2">
                                                    <span className="truncate">{item.name}</span>
                                                    {item.category === 'UTILITY' && (
                                                        <span className="bg-blue-100 text-blue-800 text-[10px] px-2 py-0.5 rounded-full uppercase whitespace-nowrap font-medium border border-blue-200">
                                                            {item.category}
                                                        </span>
                                                    )}
                                                </div>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="flex flex-col items-start justify-between h-full bg-[#F9F9FF] p-3 rounded-md">
                                <div className="flex flex-col gap-2">
                                    <h3 className="block text-sm md:text-lg font-medium pt-1">
                                        {t("whatsapp.configure_message")}
                                    </h3>
                                    <p className="text-xs md:text-md text-gray-500">
                                        {t("whatsapp.select_template_hint")}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs md:text-md pb-2 text-gray-500">
                                        {t("whatsapp.button_predefined")}
                                    </p>
                                </div>
                            </div>

                            {/* <div className="hidden md:flex flex-col items-start justify-between h-full ">
                                <div className="h-full flex flex-col gap-2 w-full">
                                    <div className="rounded-lg">
                                        <label className="block text-sm font-medium">
                                            Header
                                        </label>
                                        <div className="flex items-center gap-3 rounded-md justify-between bg-[#F9F9FF] p-3">
                                            <div className="flex items-center gap-3 w-full">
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
                                                            <div className="flex items-center justify-center gap-2 w-full">
                                                                <div className="w-16 h-16 bg-gray-200 rounded flex items-center justify-center text-xs text-gray-500 text-center">
                                                                    No Preview
                                                                </div>
                                                                <div className="w-full p-2 rounded text-sm text-[var(--crm-btn-color)]">
                                                                    &lt;&lt; Title appears here &gt;&gt;
                                                                </div>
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
                                        </div>
                                    </div>

                                    <div className="h-[170px] w-full">
                                        <label className="block text-sm font-medium">Body</label>
                                        <p className="bg-[#F9F9FF] text-[var(--crm-btn-color)] p-2 rounded-md text-sm pl-4 whitespace-pre-line h-full overflow-y-auto">
                                            {body?.trim() ? (
                                                <div>
                                                    {body}
                                                </div>
                                            ) : (
                                                <div className="flex items-center justify-center h-full">
                                                    <div className="w-full p-2 rounded flex items-center justify-center text-sm text-[var(--crm-btn-color)] text-center">
                                                        &lt;&lt; Body content appears here &gt;&gt;
                                                    </div>
                                                </div>
                                            )}
                                        </p>
                                    </div>
                                </div>

                                <div className="w-full">
                                    <label className="block text-sm font-medium mb-1">Button</label>
                                    <p className="bg-[#F9F9FF] text-[var(--crm-btn-color)] p-2 rounded-md text-sm pl-4 text-center">
                                        {buttonText}
                                    </p>
                                </div>
                            </div> */}
                        </div>

                        {/* Right Preview */}
                        <div>
                            <div className="block text-md md:text-lg font-medium text-center text-[var(--crm-btn-color)] bg-[#F9F9FF] p-1 rounded-md mb-1">
                                {t("whatsapp.template_preview")}
                            </div>
                            <div className="flex flex-col gap-4 justify-start items-center bg-[#F9F9FF] p-4 h-[180px] md:h-[420px] overflow-y-auto rounded-md">
                                {template ? (
                                    <div className="border rounded-lg p-4 bg-white shadow-sm h-auto">
                                        {headerImage && renderPreviewHeader()}

                                        <div className="text-sm whitespace-pre-line" dangerouslySetInnerHTML={{ __html: body }} />
                                        <Button className="mt-4 w-full bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]">
                                            {buttonText}
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="flex flex-col gap-2 h-full w-[50%] items-center justify-center">
                                        <img src={WhatsAppIconSvg} alt="" className="w-12 h-12" />
                                        <p className="text-xs md:text-md pb-2 text-center text-[var(--crm-btn-color)]">
                                            {t("whatsapp.preview_hint")}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="flex justify-end gap-2 mt-2">
                        <Button variant="outline" onClick={handleDiscard}>
                            {t("common.discard")}
                        </Button>
                        <Button
                            onClick={handleSend}
                            className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] flex items-center gap-2"
                            disabled={template === '' ? true : false}
                        >
                            <img src={SendIcon} alt="" className="w-4 h-4" />
                            <span> {t("common.send")}</span>
                        </Button>
                    </DialogFooter>
                </div>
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
