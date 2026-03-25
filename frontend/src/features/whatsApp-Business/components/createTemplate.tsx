import { useEffect, useRef, useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
// import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FileText, Image as ImageIcon, Video, File, MapPin, ChevronLeft } from "lucide-react"
import { updateTemplateById, getAllWhatsappTemplatesPost, getEditTemplateById } from "@/api/whatsAppBusiness";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useParams } from "@tanstack/react-router"
import { TextEditorToolbar } from "@/components/commonTextEditorToolbar/RichTextEditor"
import { useTranslation } from "react-i18next"
import {
    Dialog,
    DialogContent,
    DialogFooter,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PageHeader } from '@/components/ui/page-header'

export default function CreateTemplate(type: any) {
    const { t } = useTranslation();
    const textRef = useRef<HTMLDivElement | null>(null)
    let params: any;
    let templateId: any;
    if (type?.type === "edit") {
        params = useParams({ from: "/$identifier/_authenticated/create-template/edit/$templateEditId" });
        templateId = params.templateEditId ? Number(params.templateEditId) : null;
    }
    const [showHeader, setShowHeader] = useState(true)
    const [headerText, setHeaderText] = useState("")
    const [titleText, setTitleText] = useState("")
    const [bodyText, setBodyText] = useState("")
    const [footerText, setFooterText] = useState("")
    const [files, setFiles] = useState<File[]>([])
    const [activeTab, setActiveTab] = useState("text")
    const [activeTab1, setActiveTab1] = useState("location")
    const [showInputs, setShowInputs] = useState(false)
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<{ [key: string]: string }>({})
    const [buttonText, setButtonText] = useState("");
    const [buttonLink, setButtonLink] = useState("");
    const [imageUrl, setImageUrl] = useState("");
    const [videoUrl, setVideoUrl] = useState("");
    const [documentUrl, setDocumentUrl] = useState("");
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [category, setCategory] = useState("MARKETING");

    const extractApiErrorMessage = (resOrErr: any): string => {
        const data = resOrErr?.data ?? resOrErr?.response?.data ?? resOrErr;

        // Laravel validation errors: { code:422, data: { errors: { field: ["msg"] } } }
        const errors = data?.errors ?? data?.data?.errors;
        if (errors && typeof errors === "object") {
            const firstKey = Object.keys(errors)[0];
            const firstVal = errors[firstKey];
            if (Array.isArray(firstVal) && firstVal.length) return String(firstVal[0]);
            if (typeof firstVal === "string") return firstVal;
        }

        // WhatsApp error shapes
        const wa =
            data?.error?.error_user_msg ||
            data?.error?.message ||
            data?.data?.error?.error_user_msg ||
            data?.data?.error?.message ||
            data?.data?.error?.error?.error_user_msg ||
            data?.data?.error?.error?.message;
        if (typeof wa === "string" && wa.trim()) return wa;

        // Generic message fields
        const msg = data?.message || resOrErr?.message;
        if (typeof msg === "string" && msg.trim()) return msg;

        const status = resOrErr?.status || resOrErr?.response?.status;
        return status ? `Request failed with status ${status}` : t("whatsapp_business.failed_to_save_template");
    };

    const validateForm = () => {
        let newErrors: { [key: string]: string } = {}

        if (activeTab === "text" && !headerText.trim()) {
            newErrors.headerText = t('whatsapp.header_text_required')
        }
        if (!bodyText.trim()) {
            newErrors.bodyText = t('whatsapp.body_text_required')
        }
        if (activeTab === "location") {
            if (!form.latitude.trim()) newErrors.latitude = t('whatsapp.latitude_required')
            if (!form.longitude.trim()) newErrors.longitude = t('whatsapp.longitude_required')
            if (!form.name.trim()) newErrors.name = t('whatsapp.location_name_required')
            if (!form.address.trim()) newErrors.address = t('whatsapp.location_address_required')
        }
        if (buttonText.trim() || buttonLink.trim()) {
            if (!buttonText.trim()) {
                newErrors.buttonText = t('whatsapp.button_text_required')
            }
            if (!buttonLink.trim()) {
                newErrors.url = t('whatsapp.url_required')
            }
        }
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }
    const handleBack = () => {
        return window.history.back()
    }
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files) return;
        const selectedFile = e.target.files[0];
        if (selectedFile && validateFile(selectedFile)) {
            setFiles([selectedFile]);
        }
    };
    const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault();
        const droppedFile = e.dataTransfer.files[0];
        if (droppedFile && validateFile(droppedFile)) {
            setFiles([droppedFile]);
        }
    };
    const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault()
    }
    const validateFile = (file: File) => {
        if (activeTab === "image" && file.type.startsWith("image/")) return true;
        if (activeTab === "video" && file.type.startsWith("video/")) return true;
        if (
            activeTab === "document" &&
            !file.type.startsWith("image/") &&
            !file.type.startsWith("video/")
        )
            return true;
        toast(
            activeTab === "image"
                ? t("whatsapp.only_image_files_allowed")
                : activeTab === "video"
                    ? t("whatsapp.only_video_files_allowed")
                    : t("whatsapp.only_documents_allowed"),
            {
                duration: 3000,
            }
        );
        return false;
    };
    const [form, setForm] = useState({


        latitude: "",
        longitude: "",
        name: "",
        address: "",
    })
    const handleChangeMap = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target
        setForm((prev) => ({ ...prev, [name]: value }))
        if (errors[name] && value.trim() !== "") {
            setErrors(prev => ({ ...prev, [name]: "" }))
        }
    }
    const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value
        setButtonLink(val)

        let newErrors = { ...errors }

        if (!val.trim()) {
            newErrors.url = t("whatsapp_business.url_required")
        } else {
            const httpsRegex = /^https:\/\/[^\s$.?#].[^\s]*$/;
            newErrors.url = httpsRegex.test(val) ? "" : t("whatsapp_business.url_invalid")
        }
        setErrors(newErrors)
    }
    const handleSubmit = async () => {
        if (!validateForm()) {
            toast.error(t("whatsapp_business.please_fill_all_required_fields"), { duration: 3000 });
            return;
        }
        setLoading(true);
        try {
            const templateName =
                activeTab === "location"
                    ? `${form.name.toLowerCase().replace(/\s+/g, "_")}`
                    : `${titleText.toLowerCase().replace(/\s+/g, "_")}`;
            let headerComponent: any = null;
            let bodyComponent: any = null;

            if (activeTab === "text" || activeTab === "location") {
                if (activeTab === "text") {
                    headerComponent = {
                        type: "HEADER",
                        format: "TEXT",
                        text: headerText,
                    };
                    bodyComponent = {
                        type: "BODY",
                        text: bodyText,
                    };
                } else if (activeTab === "location") {
                    headerComponent = {
                        type: "HEADER",
                        format: "LOCATION",
                        example: {
                            header_handle: [
                                {
                                    latitude: Number(form.latitude),
                                    longitude: Number(form.longitude),
                                    name: form.name,
                                    address: form.address,
                                },
                            ],
                        },
                    };
                    bodyComponent = {
                        type: "BODY",
                        text: "Visit us at our {{1}} location for a consultation.",
                        example: {
                            body_text: ["downtownlll"]
                        }
                    };
                }

                const components: any[] = [
                    headerComponent,
                    bodyComponent,
                ];

                if (typeof footerText === "string" && footerText.trim() !== "") {
                    components.push({
                        type: "FOOTER",
                        text: footerText.trim(),
                    });
                }

                if (typeof buttonText === "string" && buttonText.trim() !== "" && buttonLink.trim() !== "") {
                    components.push({
                        type: "BUTTONS",
                        buttons: [
                            {
                                type: "URL",
                                text: buttonText,
                                url: buttonLink,
                            },
                        ],
                    });
                }

                let messageTemplate: any = {
                    name: templateName,
                    language: "en_US",
                    category: category,
                    components: components,
                };

                let result;
                if (templateId) {
                    result = await updateTemplateById(templateId, messageTemplate, "json");
                } else {
                    result = await getAllWhatsappTemplatesPost(messageTemplate, "json");
                }

                // ✅ Enhanced error handling
                if (result && result.success !== false) {
                    toast.success(templateId ? t("whatsapp_business.template_updated_successfully") : t("whatsapp_business.template_created_successfully"), { duration: 3000 });
                    // window.history.back();
                    // setLoading(false);
                    // return;

                    setLoading(false);
                    setShowSuccessModal(true);
                    return;
                } else {
                    // Always show error from data.error if present
                    let errorMessage = t("whatsapp_business.failed_to_save_template");
                    if (result?.data?.error) {
                        errorMessage = result.data.error;
                    } else if (result?.message) {
                        errorMessage = result.message;
                    }
                    toast.error(errorMessage, { duration: 3000 });
                    setLoading(false);
                    return;
                }
            }
            else if (["image", "video", "document"].includes(activeTab)) {
                const formData = new FormData();
                formData.append("name", bodyText.toLowerCase().replace(/\s+/g, "_").substring(0, 20));
                formData.append("language", "en_US");
                formData.append("category", category);
                formData.append("components[0][type]", "HEADER");
                formData.append("components[0][format]", activeTab.toUpperCase());

                files.forEach((file, index) => {
                    formData.append(`components[0][example][header_handle][${index}]`, file);
                });

                formData.append("components[1][type]", "BODY");
                formData.append("components[1][text]", bodyText);

                let compIndex = 2;
                if (footerText?.trim()) {
                    formData.append(`components[${compIndex}][type]`, "FOOTER");
                    formData.append(`components[${compIndex}][text]`, footerText);
                    compIndex++;
                }

                if (buttonText?.trim() && buttonLink?.trim()) {
                    formData.append(`components[${compIndex}][type]`, "BUTTONS");
                    formData.append(`components[${compIndex}][buttons][0][type]`, "URL");
                    formData.append(`components[${compIndex}][buttons][0][text]`, buttonText);
                    formData.append(`components[${compIndex}][buttons][0][url]`, buttonLink);
                }

                let result;
                if (templateId) {
                    result = await updateTemplateById(templateId, formData, "form-data");
                } else {
                    result = await getAllWhatsappTemplatesPost(formData, "form-data");
                }

                // ✅ Enhanced error handling for media templates
                if (result && result.success !== false) {
                    toast.success(templateId ? t("whatsapp_business.template_updated_successfully") : t("whatsapp_business.template_created_successfully"), { duration: 3000 });
                    if (templateId) {
                        window.history.back();
                        setLoading(false);
                        return;
                    } else {
                        setLoading(false);
                        setShowSuccessModal(true);
                        return;
                    }
                } else {
                    const errorMessage = extractApiErrorMessage(result);
                    toast.error(errorMessage, { duration: 3000 });
                    setLoading(false);
                    return;
                }
            }
        } catch (error: any) {
            console.error("Error creating/updating template:", error);
            toast.error(extractApiErrorMessage(error), { duration: 3000 });
            setLoading(false);
        }
    };

    useEffect(() => {
        if (templateId) {
            setShowInputs(true)
            getEditTemplateById(templateId)
                .then((emp) => {
                    if (emp.name) {
                        setTitleText(emp.name)
                    }
                    if (emp.category) {
                        setCategory(emp.category)
                    }
                    emp.components.map((component: any) => {
                        if (component.type === "HEADER") {
                            if (component.format === "LOCATION") {
                                setActiveTab("location")
                                setHeaderText("")
                                if (emp.media_urls?.LOCATION) {
                                    setForm((prevFormData: any) => ({
                                        ...prevFormData,
                                        name: emp.media_urls.LOCATION.name || "",
                                        address: emp.media_urls.LOCATION.address || "",
                                        latitude: emp.media_urls.LOCATION.latitude?.toString() || "",
                                        longitude: emp.media_urls.LOCATION.longitude?.toString() || "",
                                    }));
                                }
                            } else {
                                setActiveTab("text")
                                setHeaderText(component.text || "")
                            }
                        }
                        if (component.type === "BODY") {
                            setBodyText(component.text || "")
                        }
                        if (component.type === "FOOTER") {
                            setFooterText(component.text || "")
                        }
                        if (component.type === "BUTTONS") {
                            setShowInputs(true)
                            component.buttons.map((btn: any) => {
                                setButtonText(btn.text)
                                setButtonLink(btn.url || btn.phone_number || "")
                            })
                        }
                        if (component.format === "IMAGE") {
                            setActiveTab("image");
                            setImageUrl(emp?.media_urls?.IMAGE?.url || component?.example?.header_handle[0]); // API image URL
                        } else if (component.format === "VIDEO") {
                            setActiveTab("video");
                            setVideoUrl(emp?.media_urls?.VIDEO?.url);
                        } else if (component.format === "DOCUMENT") {
                            setActiveTab("document");
                            setDocumentUrl(emp?.media_urls?.DOCUMENT?.url);
                        }
                    })
                })
                .catch(() => { })
        }
    }, [templateId])

    useEffect(() => {
        if (textRef.current && textRef.current.innerHTML !== bodyText) {
            textRef.current.innerHTML = bodyText || "";
        }
    }, [bodyText]);


    return (
        <>
            <Dialog open={showSuccessModal} onOpenChange={setShowSuccessModal}>
                <DialogContent className="sm:max-w-md">
                    <p className="text-[15px] text-gray-600">
                        Your WhatsApp templates will be reflected after Meta review.
                        Once Meta checks the template, it may take up to <b>24 hours</b>&nbsp;to become active.
                    </p>

                    <DialogFooter className="flex justify-end">
                        <Button
                            className="text-white"
                            onClick={() => {
                                setShowSuccessModal(false);
                                window.history.back();
                            }}
                        >
                            Okay
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <PageHeader className='border-b'>
                &nbsp;
            </PageHeader>
            <div className="flex flex-col  min-h-screen bg-gray-50 pt-5">
                {/* Top Navigation */}
                <div className="flex flex-col p-4 border-b bg-white">
                    <div className="mb-2">
                        <Button
                            variant="ghost"
                            size="sm"
                            className="mr-2 bg-[#F9F9FF] hover:bg-[#E4E4FF] text-[#111322]"
                            onClick={handleBack}
                        >
                            <ChevronLeft className="w-4 h-4 mr-1" />
                            {t("whatsapp_business.back")}
                        </Button>
                    </div>
                    <div>
                        <h1 className="text-lg font-semibold">{templateId ? t("whatsapp_business.edit_heading") : t("whatsapp_business.add_heading")}</h1>
                        <span className="text-sm text-gray-500">
                            {t("whatsapp_business.sub_heading")}
                        </span>
                    </div>
                </div>

                {/* Main Section */}
                <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">
                    {/* Left Form Section */}
                    <div className="w-full lg:w-2/4 overflow-y-auto p-4 sm:p-4 xl:p-6 space-y-6 bg-white border-b lg:border-b-0 lg:border-r">
                        <div className="space-y-2 w-full">
                            <Label>Category <span className="text-red-500">*</span></Label>
                            <Select value={category} onValueChange={setCategory}>
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Select Category" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem className="cursor-pointer" value="MARKETING">Marketing</SelectItem>
                                    <SelectItem className="cursor-pointer" value="UTILITY">Utility</SelectItem>
                                    <SelectItem className="cursor-pointer" value="AUTHENTICATION">Authentication</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex flex-col space-y-1">
                            <div className="flex items-center space-x-2">
                                <Switch id="show-header" checked={showHeader} onCheckedChange={setShowHeader} />
                                <Label htmlFor="show-header" className="text-base ms-2 font-medium">
                                    {t("whatsapp_business.show_header")}
                                </Label>
                            </div>
                            <p className="text-xs ms-12 text-gray-500">
                                {t("whatsapp_business.sub_heading")}
                            </p>
                        </div>
                        <div className="w-full rounded-xl border p-4 lg:p-2 xl:p-4 shadow-xs bg-[#F9F9FF]">
                            <h2 className="mb-4 font-semibold text-gray-700">{t("whatsapp_business.show_header")}</h2>

                            <Tabs defaultValue="text" value={activeTab || activeTab1} onValueChange={setActiveTab || setActiveTab1} className="w-full">
                                <TabsList className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-5 gap-2">
                                    <TabsTrigger value="text" className="flex flex-col items-center gap-1 p-3">
                                        <FileText className="w-6 h-6" />
                                        <span className="text-sm">{t("whatsapp_business.text")}</span>
                                    </TabsTrigger>

                                    <TabsTrigger value="image" className="flex flex-col items-center gap-1 p-3">
                                        <ImageIcon className="w-6 h-6" />
                                        <span className="text-sm">{t("whatsapp_business.image")}</span>
                                    </TabsTrigger>

                                    <TabsTrigger value="video" className="flex flex-col items-center gap-1 p-3">
                                        <Video className="w-6 h-6" />
                                        <span className="text-sm">{t("whatsapp_business.video")}</span>
                                    </TabsTrigger>

                                    <TabsTrigger value="document" className="flex flex-col items-center gap-1 p-3">
                                        <File className="w-6 h-6" />
                                        <span className="text-sm">{t("whatsapp_business.document")}</span>
                                    </TabsTrigger>

                                    <TabsTrigger value="location" className="flex flex-col items-center gap-1 p-3">
                                        <MapPin className="w-6 h-6" />
                                        <span className="text-sm">{t("whatsapp_business.location")}</span>
                                    </TabsTrigger>
                                </TabsList>
                                {["image", "video", "document"].includes(activeTab) && (
                                    <label
                                        className="flex items-center justify-between mt-2 border rounded-lg cursor-pointer bg-white shadow-sm hover:bg-gray-50"
                                        onDrop={handleDrop}
                                        onDragOver={handleDragOver}
                                    >
                                        <input
                                            type="file"
                                            className="hidden"
                                            accept={
                                                activeTab === "image"
                                                    ? "image/*"
                                                    : activeTab === "video"
                                                        ? "video/*"
                                                        : ".pdf,.doc,.docx,.xls,.xlsx,.txt,.ppt,.pptx"
                                            }
                                            onChange={handleFileChange}
                                        />
                                        <span className="px-4 py-3 text-sm text-gray-500">
                                            <span className="text-blue-600 font-medium">{t("whatsapp_business.click_to_upload_option")}</span> {t("whatsapp_business.drag_and_drop_option")}
                                        </span>
                                        <span className="px-4 py-3 bg-gray-100 text-gray-700 text-sm rounded-r-lg mr-2 sm:mr-0">
                                            {t("whatsapp_business.upload_option")}
                                        </span>
                                    </label>
                                )}
                                {["location"].includes(activeTab) && (
                                    <div className="max-w-6xl py-3">
                                        <div className="grid grid-cols-1 lg:grid-cols-1 gap-8">
                                            <div className="space-y-6">
                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
                                                    <div className="flex flex-col space-y-2">
                                                        <Label htmlFor="latitude">
                                                            {t("whatsapp_business.location_latitude")} <span className="text-red-500">*</span>
                                                        </Label>
                                                        <Input
                                                            id="latitude"
                                                            name="latitude"
                                                            placeholder="Ex. 28.612195"
                                                            value={form.latitude}
                                                            onChange={handleChangeMap}
                                                        />
                                                        {errors.latitude && <p className="text-red-500 text-sm">{errors.latitude}</p>}
                                                    </div>
                                                    <div className="flex flex-col space-y-2">
                                                        <Label htmlFor="longitude">
                                                            {t("whatsapp_business.location_longitude")} <span className="text-red-500">*</span>
                                                        </Label>
                                                        <Input
                                                            id="longitude"
                                                            name="longitude"
                                                            placeholder="Ex. 77.612195"
                                                            value={form.longitude}
                                                            onChange={handleChangeMap}
                                                        />
                                                        {errors.longitude && <p className="text-red-500 text-sm">{errors.longitude}</p>}
                                                    </div>
                                                    <div className="flex flex-col space-y-2">
                                                        <Label htmlFor="name">
                                                            {t("whatsapp_business.location_name")} <span className="text-red-500">*</span>
                                                        </Label>
                                                        <Input
                                                            id="name"
                                                            name="name"
                                                            placeholder={t("whatsapp_business.location_name")}
                                                            value={form.name}
                                                            onChange={handleChangeMap}
                                                        />
                                                        {errors.name && <p className="text-red-500 text-sm">{errors.name}</p>}
                                                    </div>
                                                    <div className="flex flex-col space-y-2">
                                                        <Label htmlFor="address">
                                                            {t("whatsapp_business.location_address")} <span className="text-red-500">*</span>
                                                        </Label>
                                                        <Input
                                                            id="address"
                                                            name="address"
                                                            placeholder={t("whatsapp_business.location_address")}
                                                            value={form.address}
                                                            onChange={handleChangeMap}
                                                        />
                                                        {errors.address && <p className="text-red-500 text-sm">{errors.address}</p>}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </Tabs>
                        </div>
                        <div className="space-y-2">
                            <Label>{t("whatsapp_business.label_title")}</Label>
                            <Input
                                placeholder={t("whatsapp_business.label_title_placeholder")}
                                value={titleText}
                                onChange={(e) => {
                                    setTitleText(e.target.value);
                                    if (errors.titleText && e.target.value.trim() !== "") {
                                        setErrors((prev) => ({ ...prev, titleText: "" }));
                                    }
                                }}
                            />
                        </div>
                        {showHeader && activeTab !== "location" && activeTab !== "document" && activeTab !== "image" && activeTab !== "video" &&
                            (
                                <div className="space-y-2">
                                    <Label>
                                        {t("whatsapp_business.label_title_header_text")}<span className="text-red-500">*</span>
                                    </Label>
                                    <Input
                                        placeholder={t("whatsapp_business.label_title_header_text_placeholder")}
                                        value={headerText}
                                        onChange={(e) => {
                                            setHeaderText(e.target.value);
                                            if (errors.headerText && e.target.value.trim() !== "") {
                                                setErrors((prev) => ({ ...prev, headerText: "" }));
                                            }
                                        }}
                                        className={`${errors.headerText ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : ''}`}
                                    />
                                    {errors.headerText && <p className="text-red-500 text-xs">{errors.headerText}</p>}
                                </div>
                            )}
                        <div className="space-y-2">
                            <Label>{t("whatsapp_business.label_title_body_text")}<span className="text-red-500">*</span></Label>
                            {/* <Textarea
                            placeholder="Enter the body text"
                            value={bodyText}
                            onChange={(e) => {
                                setBodyText(e.target.value);
                                if (errors.bodyText && e.target.value.trim() !== "") {
                                    setErrors((prev) => ({ ...prev, bodyText: "" }));
                                }
                            }}
                            className={`${errors.bodyText ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : ''}`}
                        /> */}

                            <div className='mt-4 rounded-md border border-gray-300 p-2'>
                                <div
                                    ref={textRef}
                                    contentEditable
                                    onInput={(e) => {
                                        const value = (e.target as HTMLDivElement).innerHTML;
                                        setBodyText(value);
                                        if (errors.bodyText && value.trim() !== "") {
                                            setErrors((prev) => ({ ...prev, bodyText: "" }));
                                        }
                                    }}
                                    className='empty:before:text-muted-foreground max-h-[300px] min-h-[100px] overflow-y-auto rounded-md border p-2 text-sm break-words whitespace-pre-wrap empty:before:content-[attr(data-placeholder)]'
                                    suppressContentEditableWarning
                                    //   aria-disabled={!isCalendarSelected}
                                    data-placeholder={t("whatsapp_business.label_title_body_text_placeholder")}
                                //   onPaste={(e) => {
                                //     e.preventDefault()
                                //     const text = e.clipboardData.getData('text/plain')
                                //     document.execCommand('insertText', false, text)
                                //   }}
                                ></div>
                                <TextEditorToolbar targetRef={textRef} disabled={false}
                                    // onContentChange={handleContentChange}
                                    // setFile={setFile}
                                    showAttachmentButton={false} />
                            </div>
                            {errors.bodyText && <p className="text-red-500 text-xs">{errors.bodyText}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label>{t("whatsapp_business.label_title_footer_text")}<span className="text-xs text-gray-400">({t("whatsapp_business.optional")})</span></Label>
                            <Input
                                placeholder={t("whatsapp_business.label_title_footer_text_placeholder")}
                                value={footerText}
                                onChange={(e) => setFooterText(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>{t("whatsapp_business.label_title_button")} <span className="text-xs text-gray-400">({t("whatsapp_business.optional")})</span></Label>
                            <p className="text-sm text-gray-500">
                                {t("whatsapp_business.create_buttons")}
                            </p>
                            <Button
                                variant="outline"
                                className="w-fit"
                                onClick={() => setShowInputs(!showInputs)}
                            >
                                + {t("whatsapp_business.add_button")}
                            </Button>
                            {showInputs && (
                                <div className="mt-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="flex flex-col space-y-1">
                                            <Label htmlFor="btnText">{t("whatsapp_business.button_text")}</Label>
                                            <Input id="btnText" placeholder={t("whatsapp_business.button_text_placeholder")} value={buttonText}
                                                onChange={(e) => {
                                                    setButtonText(e.target.value);
                                                    if (errors.buttonText && e.target.value.trim() !== "") {
                                                        setErrors((prev) => ({ ...prev, buttonText: "" }));
                                                    }
                                                }}
                                            />
                                            {errors.buttonText && <p className="text-red-500 text-sm">{errors.buttonText}</p>}
                                        </div>
                                        <div className="flex flex-col space-y-1">
                                            <Label htmlFor="btnLink">{t("whatsapp_business.button_link")}</Label>
                                            <Input
                                                id="btnLink"
                                                type="url"
                                                placeholder="https://example.com"
                                                value={buttonLink}
                                                onChange={handleUrlChange}
                                                className={errors.url ? "border-red-500 " : ""}
                                            />
                                            {errors.url && <p className="text-red-500 text-xs">{errors.url}</p>}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="flex justify-end gap-3 pt-6">
                            <Button variant="outline" onClick={handleBack}>{t("whatsapp_business.discard")}</Button>
                            <Button className="bg-blue-600 text-white hover:bg-blue-700"
                                onClick={() => handleSubmit()}
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        {templateId ? t("whatsapp_business.updating") : t("whatsapp_business.creating")}
                                    </>
                                ) : (
                                    templateId ? t("whatsapp_business.edit_heading") : t("whatsapp_business.add_heading")
                                )}
                            </Button>
                        </div>
                    </div>
                    {/* Right Preview Section */}
                    <div className="w-full lg:w-2/4 overflow-y-auto p-4 sm:p-6 bg-gray-50">
                        <div className="space-y-6">
                            {activeTab === "text" && (
                                <Card className="p-4">
                                    <h2 className="font-medium">{titleText}</h2>
                                    <p className="font-medium">{headerText}</p>
                                    <p className="text-sn text-gray-600 whitespace-pre-wrap break-words" dangerouslySetInnerHTML={{ __html: bodyText }}></p>
                                    <p className="text-sm text-gray-600">{footerText}</p>
                                    {buttonText && buttonLink && (
                                        <div className="mt-3">
                                            <a
                                                href={buttonLink}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-block w-full text-center bg-blue-600 text-white text-sm px-3 py-2 rounded-md hover:bg-blue-700"
                                            >
                                                {buttonText}
                                            </a>
                                        </div>
                                    )}
                                </Card>
                            )}

                            {["image", "video", "document"].includes(activeTab) && (
                                <Card className="p-4">
                                    <div className="mt-1 w-full">
                                        {/* ---------- IMAGE ---------- */}
                                        {activeTab === "image" && (
                                            <>
                                                {files.filter(f => f.type.startsWith("image/")).length > 0 ? (
                                                    files
                                                        .filter(f => f.type.startsWith("image/"))
                                                        .map((file, idx) => {
                                                            const fileUrl = URL.createObjectURL(file);
                                                            return (
                                                                <img
                                                                    key={idx}
                                                                    src={fileUrl}
                                                                    alt={file.name}
                                                                    className="w-full h-50 object-cover rounded-md"
                                                                />
                                                            );
                                                        })
                                                ) : (
                                                    // fallback to imageUrl if no file
                                                    imageUrl && (
                                                        <img
                                                            src={imageUrl}
                                                            alt="Existing image"
                                                            className="w-full h-50 object-cover rounded-md"
                                                        />
                                                    )
                                                )}
                                            </>
                                        )}

                                        {/* ---------- VIDEO ---------- */}
                                        {activeTab === "video" && (
                                            <>
                                                {files.filter(f => f.type.startsWith("video/")).length > 0 ? (
                                                    files
                                                        .filter(f => f.type.startsWith("video/"))
                                                        .map((file, idx) => {
                                                            const fileUrl = URL.createObjectURL(file);
                                                            return (
                                                                <video
                                                                    key={idx}
                                                                    src={fileUrl}
                                                                    controls
                                                                    className="w-full rounded-md mb-0"
                                                                />
                                                            );
                                                        })
                                                ) : (
                                                    videoUrl && (
                                                        <video
                                                            src={videoUrl}
                                                            controls
                                                            className="w-full rounded-md mb-0"
                                                        />
                                                    )
                                                )}
                                            </>
                                        )}

                                        {/* ---------- DOCUMENT ---------- */}
                                        {activeTab === "document" && (
                                            <>
                                                {files.filter(
                                                    f => !f.type.startsWith("image/") && !f.type.startsWith("video/")
                                                ).length > 0 ? (
                                                    files
                                                        .filter(
                                                            f => !f.type.startsWith("image/") && !f.type.startsWith("video/")
                                                        )
                                                        .map((file, idx) => {
                                                            const fileUrl = URL.createObjectURL(file);
                                                            return (
                                                                <div
                                                                    key={idx}
                                                                    className="w-full bg-white border rounded-xl shadow-sm overflow-hidden"
                                                                >


                                                                    {/* Bottom file info */}
                                                                    <div className="flex items-center px-3 py-2 bg-gray-50">
                                                                        <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-red-100 rounded">
                                                                            <FileText className="w-5 h-5 text-red-600" />
                                                                        </div>

                                                                        <div className="ml-3 flex-1 min-w-0">
                                                                            <p className="text-sm font-medium text-gray-800 truncate">
                                                                                {file.name}
                                                                            </p>
                                                                            <p className="text-xs text-gray-500">
                                                                                {(file.size / 1024).toFixed(1)} KB • PDF
                                                                            </p>
                                                                        </div>

                                                                        <a
                                                                            href={fileUrl}
                                                                            target="_blank"
                                                                            rel="noopener noreferrer"
                                                                            download={file.name}
                                                                            className="ml-2 text-blue-600 text-sm font-medium hover:underline"
                                                                        >
                                                                            {t("whatsapp_business.view")}
                                                                        </a>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })
                                                ) : (
                                                    documentUrl && (
                                                        <div className="max-w-xs bg-white border rounded-xl shadow-sm overflow-hidden">
                                                            <div className="w-full h-24 bg-gray-100 flex items-center justify-center text-gray-400 text-xs">
                                                                {t("whatsapp_business.pdf_preview")}
                                                            </div>

                                                            {/* Bottom file info */}
                                                            <div className="flex items-center px-3 py-2 bg-gray-50">
                                                                <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-red-100 rounded">
                                                                    <FileText className="w-5 h-5 text-red-600" />
                                                                </div>

                                                                <div className="ml-3 flex-1 min-w-0">
                                                                    <p className="text-sm font-medium text-gray-800 truncate">
                                                                        {t("whatsapp_business.existing_document")}
                                                                    </p>
                                                                    <p className="text-xs text-gray-500">PDF</p>
                                                                </div>

                                                                <a
                                                                    href={documentUrl}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="ml-2 text-blue-600 text-sm font-medium hover:underline"
                                                                >
                                                                    {t("whatsapp_business.view")}
                                                                </a>
                                                            </div>
                                                        </div>
                                                    )
                                                )}
                                            </>
                                        )}
                                    </div>
                                    <h2 className="font-medium">{titleText}</h2>
                                    <p className="font-medium">{headerText}</p>
                                    {/* <p className="text-sm text-gray-600 -translate-y-3 transition">{bodyText}</p> */}
                                    <p className="text-sn text-gray-600 whitespace-pre-wrap break-words" dangerouslySetInnerHTML={{ __html: bodyText }}></p>
                                    <p className="text-sm text-gray-600 ps-2">{footerText}</p>
                                    {buttonText && buttonLink && (
                                        <div className="mt-3">
                                            <a
                                                href={buttonLink}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-block w-full text-center bg-blue-600 text-white text-sm px-3 py-2 rounded-md hover:bg-blue-700"
                                            >
                                                {buttonText}
                                            </a>
                                        </div>
                                    )}
                                </Card>
                            )}

                            {activeTab === "location" && (
                                <Card className="p-4">
                                    <iframe
                                        width="100%"
                                        height="200"
                                        style={{ border: 0 }}
                                        src={`https://www.google.com/maps?q=${form.latitude},${form.longitude}&hl=es;z=14&output=embed`}
                                        allowFullScreen
                                    />
                                    <h2 className="font-medium">{titleText}</h2>
                                    <h3 className="font-medium">{form.name || t("whatsapp_business.location_name")}</h3>
                                    <p className="text-sm text-gray-600 -translate-y-5 transition">{form.address || t("whatsapp_business.location_address")}</p>
                                    {/* <p className="text-sm text-gray-600 -translate-y-3 transition">{bodyText}</p> */}
                                    <p className="text-sn text-gray-600 whitespace-pre-wrap break-words" dangerouslySetInnerHTML={{ __html: bodyText }}></p>
                                    <p className="text-sm text-gray-600 -translate-y-2 transition">{footerText}</p>
                                    {buttonText && buttonLink && (
                                        <div className="mt-3">
                                            <a
                                                href={buttonLink}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-block w-full text-center bg-blue-600 text-white text-sm px-3 py-2 rounded-md hover:bg-blue-700"
                                            >
                                                {buttonText}
                                            </a>
                                        </div>
                                    )}

                                </Card>
                            )}
                        </div>
                    </div >
                </div >
            </div>

        </>
    )
}
