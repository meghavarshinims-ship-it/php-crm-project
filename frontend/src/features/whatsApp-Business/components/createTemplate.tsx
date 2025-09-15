import { useEffect, useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FileText, Image as ImageIcon, Video, File, MapPin, ChevronLeft } from "lucide-react"
import { getAllWhatsappTemplatesPost, getEditTemplateById } from "@/api/whatsAppBusiness";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useParams } from "@tanstack/react-router"

export default function CreateTemplate(type: any) {
    let params: any;
    let templateId: any;
    if (type?.type === "edit") {
        params = useParams({ from: "/$identifier/_authenticated/create-template/edit/$templateEditId" });
        templateId = params.templateEditId ? Number(params.templateEditId) : null;
    }


    const [showHeader, setShowHeader] = useState(true)
    const [headerText, setHeaderText] = useState("")
    const [bodyText, setBodyText] = useState("")
    const [footerText, setFooterText] = useState("")
    const [files, setFiles] = useState<File[]>([])
    const [activeTab, setActiveTab] = useState("text")
    const [activeTab1, setActiveTab1] = useState("location")
    const [showInputs, setShowInputs] = useState(false)
    const [value, setValue] = useState("")
    const [urlError, setUrlError] = useState("")
    const [loading, setLoading] = useState(false);



    const handleBack = () => {
        window.history.back()
    }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files) return
        const selectedFiles: File[] = Array.from(e.target.files)
        setFiles((prev: File[]) => [...prev, ...selectedFiles])
    }

    const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault()
        const droppedFiles: File[] = Array.from(e.dataTransfer.files)
        setFiles((prev: File[]) => [...prev, ...droppedFiles])
    }

    const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault()
    }

    const [form, setForm] = useState({
        latitude: "",
        longitude: "",
        name: "",
        address: "",
    })

    const handleChangeMap = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target
        setForm((prev) => ({ ...prev, [name]: value }))
    }

    const mapUrl =
        form.latitude && form.longitude
            ? `https://maps.googleapis.com/maps/api/staticmap?center=${form.latitude},${form.longitude}&zoom=13&size=400x200&markers=color:red|${form.latitude},${form.longitude}&key=YOUR_GOOGLE_API_KEY`
            : `https://maps.googleapis.com/maps/api/staticmap?center=0,0&zoom=1&size=400x200`

    const handleChangeUrl = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value
        setValue(val)
        if (val && !val.startsWith("https://")) {
            setUrlError("URL must start with https://")
        } else {
            setUrlError("")
        }
    }
    const handleSubmit = async () => {
        setLoading(true);

        const messageTemplate = {
            name: `welcome_message_${headerText.toLowerCase().replace(/\s+/g, "_")}`,
            language: "en_US",
            category: "MARKETING",
            components: [
                {
                    type: "HEADER",
                    format: "TEXT",
                    text: headerText,
                },
                {
                    type: "BODY",
                    text: bodyText,
                },
                footerText ? ({
                    type: "FOOTER",
                    text: footerText,
                }) : ({
                    type: "FOOTER",
                    text: "",
                }),
                {
                    type: "BUTTONS",
                    buttons: [
                        {
                            type: "URL",
                            text: "Visit Website",
                            url: "https://crm.archesconstructioncrm.com/",
                        },
                    ],
                },
            ],
        };
        const updated = await getAllWhatsappTemplatesPost(messageTemplate);
        if (updated)
            toast.success("Create Template Updated", { duration: 3000 });
        try {
            // setTemplates(data);
            // toast.success("Business Profile Updated", { duration: 3000 });
        }
        catch (err) {
            console.error(err);
            toast.error("Failed to Update Business Profile", { duration: 3000 });
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (templateId) {
            // setLoading(true);
            getEditTemplateById(templateId)
                .then((emp) => {
                    emp.components.map((component: any) => {
                        if (component.type === "HEADER") {
                            setHeaderText(component.text)
                        }
                        if (component.type === "BODY") {
                            setBodyText(component.text)
                        }
                        if (component.type === "Footer") {
                            setFooterText(component.text)
                        }
                    })
                })
                .catch(() => {
                });
        } else {

        }
    }, [templateId]);

    return (
        <div className="flex flex-col font-funnel min-h-screen bg-gray-50">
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
                        Back
                    </Button>
                </div>
                <div>
                    <h1 className="text-lg font-semibold">Create Template</h1>
                    <span className="text-sm text-gray-500">
                        Fill in the header, body and footer sections of your template
                    </span>
                </div>
            </div>

            {/* Main Section */}
            <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">
                {/* Left Form Section */}
                <div className="w-full lg:w-2/4 overflow-y-auto p-4 sm:p-6 space-y-6 bg-white border-b lg:border-b-0 lg:border-r">
                    {/* Show Header Toggle */}
                    <div className="flex flex-col space-y-1">
                        <div className="flex items-center space-x-2">
                            <Switch id="show-header" checked={showHeader} onCheckedChange={setShowHeader} />
                            <Label htmlFor="show-header" className="text-base ms-2 font-medium">
                                Show header
                            </Label>
                        </div>
                        <p className="text-xs ms-12 text-gray-500">
                            Fill in the header, body and footer sections of your template
                        </p>
                    </div>

                    {/* Header Type Tabs */}
                    <div className="w-full rounded-xl border p-4 shadow-xs bg-[#F9F9FF]">
                        <h2 className="mb-4 font-semibold text-gray-700">Show header</h2>

                        <Tabs defaultValue="text" value={activeTab || activeTab1} onValueChange={setActiveTab || setActiveTab1} className="w-full">
                            <TabsList className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-5 gap-2">
                                <TabsTrigger value="text" className="flex flex-col items-center gap-1 p-3">
                                    <FileText className="w-6 h-6" />
                                    <span className="text-sm">Text</span>
                                </TabsTrigger>

                                <TabsTrigger value="image" className="flex flex-col items-center gap-1 p-3">
                                    <ImageIcon className="w-6 h-6" />
                                    <span className="text-sm">Image</span>
                                </TabsTrigger>

                                <TabsTrigger value="video" className="flex flex-col items-center gap-1 p-3">
                                    <Video className="w-6 h-6" />
                                    <span className="text-sm">Video</span>
                                </TabsTrigger>

                                <TabsTrigger value="document" className="flex flex-col items-center gap-1 p-3">
                                    <File className="w-6 h-6" />
                                    <span className="text-sm">Document</span>
                                </TabsTrigger>

                                <TabsTrigger value="location" className="flex flex-col items-center gap-1 p-3">
                                    <MapPin className="w-6 h-6" />
                                    <span className="text-sm">Location</span>
                                </TabsTrigger>
                            </TabsList>

                            {/* File Upload Box (only for image/video/doc) */}
                            {["image", "video", "document"].includes(activeTab) && (
                                <label
                                    className="flex items-center justify-between mt-2 border rounded-lg cursor-pointer bg-white shadow-sm hover:bg-gray-50"
                                    onDrop={handleDrop}
                                    onDragOver={handleDragOver}
                                >
                                    {/* Hidden file input */}
                                    <input
                                        type="file"
                                        className="hidden"
                                        multiple
                                        onChange={handleFileChange}
                                    />

                                    {/* Left text */}
                                    <span className="px-4 py-3 text-sm text-gray-500">
                                        <span className="text-blue-600 font-medium">Click to Upload</span> or drag and drop
                                    </span>

                                    {/* Right button */}
                                    <span className="px-4 py-3 bg-gray-100 text-gray-700 text-sm rounded-r-lg">
                                        Upload
                                    </span>
                                </label>
                            )}

                            {["location"].includes(activeTab) && (
                                <div className="max-w-6xl mx-auto p-6">
                                    {/* Responsive layout: form + preview */}
                                    <div className="grid grid-cols-1 lg:grid-cols-1 gap-8">
                                        {/* --- Form --- */}
                                        <div className="space-y-6">
                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
                                                {/* Latitude */}
                                                <div className="flex flex-col space-y-2">
                                                    <Label htmlFor="latitude">
                                                        Location Latitude <span className="text-red-500">*</span>
                                                    </Label>
                                                    <Input
                                                        id="latitude"
                                                        name="latitude"
                                                        placeholder="Ex. 28.612195"
                                                        value={form.latitude}
                                                        onChange={handleChangeMap}
                                                    />
                                                    <p className="text-xs text-gray-500">
                                                        Please provide the location latitude.
                                                    </p>
                                                </div>

                                                {/* Longitude */}
                                                <div className="flex flex-col space-y-2">
                                                    <Label htmlFor="longitude">
                                                        Location Longitude <span className="text-red-500">*</span>
                                                    </Label>
                                                    <Input
                                                        id="longitude"
                                                        name="longitude"
                                                        placeholder="Ex. 77.612195"
                                                        value={form.longitude}
                                                        onChange={handleChangeMap}
                                                    />
                                                    <p className="text-xs text-gray-500">
                                                        Please provide the location longitude.
                                                    </p>
                                                </div>

                                                {/* Name */}
                                                <div className="flex flex-col space-y-2">
                                                    <Label htmlFor="name">
                                                        Location Name <span className="text-red-500">*</span>
                                                    </Label>
                                                    <Input
                                                        id="name"
                                                        name="name"
                                                        placeholder="Location Name"
                                                        value={form.name}
                                                        onChange={handleChangeMap}
                                                    />
                                                    <p className="text-xs text-gray-500">
                                                        Text that will appear immediately below the map.
                                                    </p>
                                                </div>

                                                {/* Address */}
                                                <div className="flex flex-col space-y-2">
                                                    <Label htmlFor="address">
                                                        Location Address <span className="text-red-500">*</span>
                                                    </Label>
                                                    <Input
                                                        id="address"
                                                        name="address"
                                                        placeholder="Location Address"
                                                        value={form.address}
                                                        onChange={handleChangeMap}
                                                    />
                                                    <p className="text-xs text-gray-500">
                                                        Address that will appear after the name value.
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </Tabs>
                    </div>

                    {/* Header Text */}
                    {showHeader && (
                        <>
                            <div className="space-y-2">
                                <Label>Header Text<span className="text-red-500">*</span></Label>
                                <Input
                                    placeholder="Enter the header text"
                                    value={headerText}
                                    onChange={(e) => setHeaderText(e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label>Body Text <span>*</span></Label>
                                <Textarea
                                    placeholder="Enter the body text"
                                    value={bodyText}
                                    onChange={(e) => setBodyText(e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label>
                                    Footer <span className="text-xs text-gray-400">(Optional)</span>
                                </Label>
                                <Input
                                    placeholder="Enter the footer text"
                                    value={footerText}
                                    onChange={(e) => setFooterText(e.target.value)}
                                />
                            </div>
                        </>
                    )}

                    {/* Buttons */}
                    <div className="space-y-2">
                        <Label>Button (Optional)</Label>
                        <p className="text-sm text-gray-500">
                            Create buttons that let customers respond to your message or take action.
                        </p>
                        <Button
                            variant="outline"
                            className="w-fit"
                            onClick={() => setShowInputs(!showInputs)}
                        >
                            + Add Button
                        </Button>
                        {showInputs && (
                            <div className="mt-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {/* Button Text */}
                                    <div className="flex flex-col space-y-1">
                                        <Label htmlFor="btnText">Button Text</Label>
                                        <Input id="btnText" placeholder="Enter button text" />
                                    </div>

                                    {/* Button Link */}
                                    <div className="flex flex-col space-y-1">
                                        <Label htmlFor="btnLink">Button Link</Label>
                                        <Input
                                            id="btnLink"
                                            type="url"
                                            placeholder="https://example.com"
                                            value={value}
                                            onChange={handleChangeUrl}
                                        />
                                        {urlError && <p className="text-sm text-red-500">{urlError}</p>}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Actions */}
                    <div className="flex justify-end gap-3 pt-6">
                        <Button variant="outline">Discard</Button>
                        <Button className="bg-blue-600 text-white hover:bg-blue-700"
                            onClick={() => handleSubmit()}
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Updating...
                                </>
                            ) : (
                                'Update Template'
                            )}</Button>
                    </div>
                </div>

                {/* Right Preview Section */}
                <div className="w-full lg:w-2/4 overflow-y-auto p-4 sm:p-6 bg-gray-50">
                    <div className="space-y-6">
                        {activeTab === "text" && (
                            <Card className="p-4">
                                <h3 className="font-medium">{headerText}</h3>
                                <p className="text-sm text-gray-600">{bodyText}</p>
                                <p className="text-sm text-gray-600">{footerText}</p>
                                <span className="text-xs text-gray-400 float-right">16:13</span>
                            </Card>
                        )}

                        {["image", "video", "document"].includes(activeTab) && (
                            <Card className="p-4">
                                <div className="mt-4 w-full">
                                    {files.map((file, idx) => {
                                        const fileUrl = URL.createObjectURL(file)
                                        if (file.type.startsWith("image/")) {
                                            return (
                                                <img
                                                    key={idx}
                                                    src={fileUrl}
                                                    alt={file.name}
                                                    className="w-40 h-40 object-cover rounded-md mb-2"
                                                />
                                            )
                                        } else if (file.type.startsWith("video/")) {
                                            return (
                                                <video key={idx} src={fileUrl} controls className="w-60 rounded-md mb-2" />
                                            )
                                        } else {
                                            return (
                                                <div
                                                    key={idx}
                                                    className="p-2 border rounded-md mb-2 bg-gray-100 text-gray-700"
                                                >
                                                    📄 {file.name}
                                                </div>
                                            )
                                        }
                                    })}
                                </div>
                                <h3 className="font-medium">{headerText}</h3>
                                <p className="text-sm text-gray-600">{bodyText}</p>
                                <p className="text-sm text-gray-600">{footerText}</p>
                                <span className="text-xs text-gray-400 float-right">16:13</span>
                            </Card>
                        )}


                        {activeTab === "location" && (
                            <Card className="p-4">
                                <img
                                    src={mapUrl}
                                    alt="map"
                                    className="rounded-md mb-2"
                                />
                                <h3 className="font-medium">{form.name || "Location Name"}</h3>
                                <p className="text-sm text-gray-600">{form.address || "Location Address"}</p>
                                <span className="text-xs text-gray-400 float-right">16:13</span>
                            </Card>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
