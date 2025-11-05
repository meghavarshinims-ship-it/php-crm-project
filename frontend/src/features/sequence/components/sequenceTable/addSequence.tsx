// src/components/AddSequence.tsx
import * as Dialog from "@radix-ui/react-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { useEffect, useRef, useState } from "react";
import { TextEditorToolbar } from "@/components/commonTextEditorToolbar/RichTextEditor";
import { getEmailTemplates } from "@/api/sequenceApi";

// ✅ Keep SequenceFormData as your editable form model
export interface SequenceFormData {
    system_type?: string;
    content_type?: string;
    template_type?: string;
    template_id?: number | null;
    sequences_id?: number | null;
    actionName: string;
    fromName: string;
    fromEmail: string;
    cc?: string;
    bcc?: string;
    subject: string;
    content_tags?: string;
    step_type?: string;
    wait_for?: string;
    wait_for_duration?: string;
    execution_time?: string;
    template?: string;
    customContent?: string;
    // testEmail: string;
    step_order?: number;
    finalText?: string;
    id?: number;

}
interface EmailTemplate {
    id: number;
    name: string;
    subject: string;
    html_content: string;
    email_template_folder_id: number;
    created_at?: string;     // ✅ added this line
    updated_at?: string;     // ✅ keep this optional as well
    emailTemplateFolder?: {
        id: number;
        name: string;
    };
}



// ✅ FullSequenceData is the final backend submission object
export interface FullSequenceData extends SequenceFormData {
    action_name: string;
    from_name: string;
    from_email: string;
    // test_email: string;

}

interface AddSequenceProps {
    open: boolean;
    onClose: (open: boolean) => void;
    onSave?: (data: FullSequenceData) => void;
    editData?: Partial<SequenceFormData> | null;
    index?: number;
}

export default function AddSequence({
    open,
    onClose,
    onSave,
    editData,
    index

}: AddSequenceProps) {
    // const [activeField, setActiveField] = useState<"cc" | "bcc" | null>(null);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const textRef = useRef<HTMLDivElement | null>(null);
    const [, setAttachedFileData] = useState<unknown[]>([]);
    const [templates, setTemplates] = useState<{ id: number; template_name: string }[]>([]);
    const [loadingTemplates, setLoadingTemplates] = useState<boolean>(true);
    const [showCc, setShowCc] = useState<boolean | null>(null);
    const [showBcc, setShowBcc] = useState<boolean | null>(null);
    const [templateData, setTemplateData] = useState<EmailTemplate | null>(null);


    const [formData, setFormData] = useState<SequenceFormData>({
        actionName: "",
        fromName: "",
        fromEmail: "",
        subject: "",
        cc: "",
        bcc: "",
        template: "",
        customContent: "",
        // testEmail: "",
        wait_for: "",
        wait_for_duration: "",
        execution_time: "",
        step_type: "",
        step_order: 1,

    });

    // ✅ Prefill when editData is passed (for Edit mode)
    useEffect(() => {
        if (editData && open) {
            setFormData((prev) => ({
                ...prev,
                ...editData,
            }));

            // if (editData.cc) setActiveField("cc");
            // else if (editData.bcc) setActiveField("bcc");
            // else setActiveField(null);
        } else if (!editData && open) {
            console.log("🧩 Step Order:", index, "→", (index ?? 0) + 1);
            setFormData({
                actionName: "",
                fromName: "",
                fromEmail: "",
                subject: "",
                cc: "",
                bcc: "",
                template: "",
                customContent: "",
                // testEmail: "",
                wait_for: "",
                wait_for_duration: "",
                execution_time: "",
                step_type: "",
                step_order: (index ?? 0) + 1,


            });
            // setActiveField(null);
            setShowCc(null);
            setShowBcc(null);


            setErrors({});
        }
    }, [editData, open, index]);


    useEffect(() => {
        const fetchTemplates = async () => {
            try {
                const templatesList = await getEmailTemplates();
                console.log("🧩 Templates List:", templatesList);

                // ✅ Set templates directly
                setTemplates(templatesList);
            } catch (error) {
                console.error("❌ Error fetching templates:", error);
            } finally {
                setLoadingTemplates(false);
            }
        };

        fetchTemplates();
    }, []);



    const handleChange = async (field: keyof SequenceFormData, value: string) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
        setErrors((prev) => ({ ...prev, [field]: "" }));

        // 👇 When user selects a template, fetch its full details
        if (field === "template") {
            if (value && value !== "none") {
                try {
                    const selected = templates.find((tpl) => tpl.id === Number(value));
                    if (selected) {
                        // If you already have HTML data in templates, set directly
                        setTemplateData(selected as any);
                    } else {
                        // Else, fetch full template detail from API (if applicable)
                        const fetchedTemplate = await getEmailTemplates(Number(value));
                        setTemplateData(fetchedTemplate);
                    }
                } catch (error) {
                    console.error("❌ Failed to fetch template data:", error);
                    setTemplateData(null);
                }
            } else {
                setTemplateData(null); // reset if “None” selected
            }
        }
    };


    const validate = () => {
        const newErrors: Record<string, string> = {};
        if (!formData.actionName.trim())
            newErrors.actionName = "Action name is required";
        if (!formData.subject.trim()) newErrors.subject = "Subject is required";
        if (!formData.wait_for)
            newErrors.wait_for = "Wait field is required";

        if (!formData.wait_for_duration)
            newErrors.wait_for_duration = "Wait duration is required";
        // if (!formData.testEmail.trim())
        //     newErrors.testEmail = "Test email is required";
        return newErrors;
    };
    // useEffect(() => {
    //     const fetchTemplates = async () => {
    //         try {
    //             const response = await getEmailTemplates(1, ""); // page 1, no search
    //             console.log("📨 Templates API Response:", response);

    //             // ✅ Depending on your API structure:
    //             // If your backend returns: { data: { templates: [...] } }
    //             // update this line accordingly:
    //             setTemplates(response?.data?.templates || response?.templates || []);
    //         } catch (error) {
    //             console.error("❌ Error fetching templates:", error);
    //         } finally {
    //             setLoadingTemplates(false);
    //         }
    //     };

    //     fetchTemplates();
    // }, []);


    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const newErrors = validate();
        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }
        const finalContent =
            formData.template && formData.template !== "none"
                ? formData.template
                : formData.customContent;
        // ✅ Build full backend-compatible object
        const fullData: FullSequenceData = {
            ...formData, // keep camelCase for UI state
            system_type: "Automated",
            step_order: formData.step_order ?? 1,
            content_type: "Email",
            template_type: formData.template ? "Manage Templates" : "New from Existing",
            template_id: formData.template ? 1 : null,
            sequences_id: formData.sequences_id ?? null,
            action_name: formData.actionName,
            from_name: formData.fromName,
            from_email: formData.fromEmail,
            content_tags: "{first_name}, {company_name}, {email}",
            id: formData.id ?? Date.now(),
            // test_email: formData.testEmail,
            finalText: finalContent,
            customContent: formData.customContent
        };
        // eslint-disable-next-line no-console
        console.log("🧩 Full Submitted Email Drawer Object:", fullData);

        if (onSave) onSave(fullData);

        setFormData({
            actionName: "",
            fromName: "",
            fromEmail: "",
            subject: "",
            cc: "",
            bcc: "",
            template: "",
            customContent: "",
            // testEmail: "",
            wait_for: "",
            wait_for_duration: "",
            execution_time: "",
            step_type: "",
            step_order: (formData.step_order ?? 0) + 1,
        });
        onClose(false);
    };


    return (
        <Dialog.Root open={open} onOpenChange={onClose}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm" />
                <Dialog.Content
                    className="fixed top-0 right-0 h-full w-[400px] bg-white shadow-xl border-l border-gray-200 
                     p-4 animate-slideIn z-[100000] overflow-y-auto"
                >
                    {/* HEADER */}
                    <div className="flex justify-between items-center mb-4 border-b pb-3">
                        <div>
                            <Dialog.Title className="text-lg font-semibold leading-none">
                                {editData ? "Edit Email Action" : "Email Action"}
                            </Dialog.Title>
                            <Dialog.Description className="text-xs text-gray-500 mb-0 mt-2">
                                {editData
                                    ? "Modify the existing email sequence details"
                                    : "Send an email to the contact"}
                            </Dialog.Description>
                        </div>
                        <button
                            onClick={() => onClose(false)}
                            className="p-1 rounded-full hover:bg-gray-100"
                        >
                            <X className="w-5 h-5 text-gray-500" />
                        </button>
                    </div>

                    {/* FORM */}
                    <form onSubmit={handleSubmit}>
                        <div className="flex-1 flex gap-5 flex-col overflow-y-auto pr-2 max-h-[calc(100vh-170px)]">
                            {/* Action Name */}
                            <div>
                                <Label className="text-sm font-medium mb-1 block">
                                    Action Name <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    type="text"
                                    placeholder="Please Input"
                                    value={formData.actionName}
                                    onChange={(e) => handleChange("actionName", e.target.value)}
                                    className="w-full"
                                />
                                {errors.actionName && (
                                    <p className="text-red-500 text-xs mt-1">
                                        {errors.actionName}
                                    </p>
                                )}
                            </div>

                            {/* From Name */}
                            <div>
                                <Label className="text-sm font-medium mb-1 block">
                                    From Name
                                </Label>
                                <Input
                                    type="text"
                                    placeholder="From Name"
                                    value={formData.fromName}
                                    onChange={(e) => handleChange("fromName", e.target.value)}
                                    className="w-full"
                                />
                                <p className="text-xs text-gray-500 mt-1">
                                    If “From Name” and “From Email” fields are empty then Email
                                    will be sent using Default Values.
                                </p>
                            </div>

                            {/* From Email */}
                            <div>
                                <Label className="text-sm font-medium mb-1 block">
                                    From Email
                                </Label>
                                <Input
                                    type="email"
                                    placeholder="From Email"
                                    value={formData.fromEmail}
                                    onChange={(e) => handleChange("fromEmail", e.target.value)}
                                    className="w-full"
                                />
                            </div>

                            {/* CC / BCC Buttons */}
                            {/* CC / BCC Buttons */}
                            <div className="flex gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setShowCc((prev) => !prev)} // ✅ toggle on/off
                                    className={`border-gray-300 text-gray-700 hover:bg-gray-100 ${showCc ? "bg-gray-200 border-blue-500 text-blue-600" : "bg-white"
                                        }`}
                                >
                                    Cc
                                </Button>

                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setShowBcc((prev) => !prev)} // ✅ toggle on/off
                                    className={`border-gray-300 text-gray-700 hover:bg-gray-100 ${showBcc ? "bg-gray-200 border-blue-500 text-blue-600" : "bg-white"
                                        }`}
                                >
                                    Bcc
                                </Button>
                            </div>

                            {/* Conditional CC/BCC Fields */}
                            {showCc && (
                                <div className="transition-all">
                                    <Label className="text-sm font-medium mb-1 block">Cc</Label>
                                    <Input
                                        type="email"
                                        placeholder="Enter Cc emails (comma separated)"
                                        value={formData.cc}
                                        onChange={(e) => handleChange("cc", e.target.value)}
                                        className="w-full"
                                    />
                                </div>
                            )}

                            {showBcc && (
                                <div className="transition-all">
                                    <Label className="text-sm font-medium mb-1 block">Bcc</Label>
                                    <Input
                                        type="email"
                                        placeholder="Enter Bcc emails (comma separated)"
                                        value={formData.bcc}
                                        onChange={(e) => handleChange("bcc", e.target.value)}
                                        className="w-full"
                                    />
                                </div>
                            )}

                            {/* Subject */}
                            <div>
                                <Label className="text-sm font-medium mb-1 block">
                                    Subject <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    type="text"
                                    placeholder="Subject"
                                    value={formData.subject}
                                    onChange={(e) => handleChange("subject", e.target.value)}
                                    className="w-full"
                                />
                                {errors.subject && (
                                    <p className="text-red-500 text-xs mt-1">
                                        {errors.subject}
                                    </p>
                                )}
                                <p className="text-xs text-gray-500 mt-1">
                                    Subject line is mandatory in email action. If empty, the
                                    subject of the template will be used.
                                </p>
                            </div>

                            {/* Step Type */}
                            <div>
                                <Label className="text-sm font-medium mb-1 block">
                                    Step Type <span className="text-red-500">*</span>
                                </Label>
                                <Select
                                    value={formData.step_type || ""}
                                    onValueChange={(val) => handleChange("step_type", val)}
                                >
                                    <SelectTrigger className="w-full bg-white">
                                        <SelectValue placeholder="Select Step Type" />
                                    </SelectTrigger>
                                    <SelectContent className="z-111111">
                                        <SelectGroup>
                                            <SelectItem value="Send Email">Send Email</SelectItem>
                                            {/* <SelectItem value="Wait for Condition">Wait for Condition</SelectItem>
                                            <SelectItem value="Add Tag">Add Tag</SelectItem>
                                            <SelectItem value="Remove Tag">Remove Tag</SelectItem>
                                            <SelectItem value="Webhook">Trigger Webhook</SelectItem>
                                            <SelectItem value="Stop Sequence">Stop Sequence</SelectItem> */}
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                                <p className="text-xs text-gray-500 mt-1">
                                    Choose what this step should do in your workflow sequence.
                                </p>
                            </div>

                            {/* Wait For & Execution Time */}
                            <div className="flex flex-col gap-4 w-full max-w-md">
                                {/* Wait For */}
                                <div className="flex flex-col">
                                    <label className="text-sm font-medium mb-1">Wait for <span className="text-red-500">*</span></label>
                                    <Select
                                        value={formData.wait_for || ""}
                                        onValueChange={(val) => handleChange("wait_for", val)}
                                    >
                                        <SelectTrigger className="w-full shadow-none text-black border hover:bg-gray-200 
        focus:ring-2 focus:ring-blue-500 focus:outline-none rounded-md px-2 py-1">
                                            <SelectValue placeholder="Select wait unit" />
                                        </SelectTrigger>

                                        <SelectContent className="z-[111111]">
                                            <SelectGroup>
                                                <SelectItem value="Minutes">Minutes</SelectItem>
                                                <SelectItem value="Hours">Hours</SelectItem>
                                                <SelectItem value="Days">Days</SelectItem>
                                                <SelectItem value="Scheduled Days">Scheduled Days</SelectItem>
                                            </SelectGroup>
                                        </SelectContent>
                                    </Select>

                                    {errors.wait_for && (
                                        <p className="text-red-500 text-xs mt-1">{errors.wait_for}</p>
                                    )}
                                </div>

                                {/* Wait Duration */}
                                {/* <div className="flex flex-col">
                                    <label className="text-gray-700 text-sm font-medium mb-1">Wait duration <span className="text-red-500">*</span></label>
                                    <input
                                        type="text"
                                        inputMode="numeric" // ✅ shows number keypad on mobile
                                        pattern="[0-9]*"    // ✅ restricts to digits
                                        value={formData.wait_for_duration ?? ""}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            if (/^\d*$/.test(val)) { // ✅ allow only digits (no letters, no symbols)
                                                handleChange("wait_for_duration", val);
                                            }
                                        }}
                                        placeholder="Enter wait duration" className="w-full"
                                    />

                                    {errors.wait_for_duration && (
                                        <p className="text-red-500 text-xs mt-1">{errors.wait_for_duration}</p>
                                    )}
                                </div> */}
                                <div>
                                    <Label className="text-sm font-medium mb-1 block">
                                        Wait Duration <span className="text-red-500">*</span>
                                    </Label>

                                    <Input
                                        type="text"
                                        placeholder="Enter wait duration"
                                        inputMode="decimal"
                                        value={formData.wait_for_duration ?? ""}
                                        onChange={(e) => {
                                            let val = e.target.value;

                                            // ✅ Allow only digits and optional single decimal
                                            if (/^\d*\.?\d*$/.test(val)) {
                                                // ✅ Remove unnecessary ".00", ".0", or trailing zeros after decimal
                                                if (val.includes(".")) {
                                                    val = val.replace(/\.0+$/, ""); // remove .0, .00, etc.
                                                    if (/^\d+\.0*$/.test(val)) val = val.split(".")[0]; // if only zeros after decimal
                                                }

                                                handleChange("wait_for_duration", val);
                                            }
                                        }}
                                        className="w-full"
                                    />

                                    {errors.wait_for_duration && (
                                        <p className="text-red-500 text-xs mt-1">{errors.wait_for_duration}</p>
                                    )}
                                </div>


                                {/* Execution Time */}
                                {(formData.wait_for === "Days" || formData.wait_for === "Scheduled Days") && (
                                    <div className="flex flex-col">
                                        <label className="text-sm font-medium mb-1">
                                            Execution time
                                        </label>
                                        <Select
                                            value={formData.execution_time || ""}
                                            onValueChange={(val) => handleChange("execution_time", val)}
                                        >
                                            <SelectTrigger className="w-full shadow-none text-black border hover:bg-gray-200 
        focus:ring-2 focus:ring-blue-500 focus:outline-none rounded-md px-2 py-1">
                                                <SelectValue placeholder="Select time" />
                                            </SelectTrigger>

                                            <SelectContent className="z-[111111] max-h-[200px] overflow-y-auto">
                                                <SelectGroup>
                                                    {Array.from({ length: 96 }).map((_, i) => {
                                                        const totalMinutes = i * 15;
                                                        const hours = Math.floor(totalMinutes / 60);
                                                        const minutes = totalMinutes % 60;
                                                        const time = `${hours.toString().padStart(2, "0")}:${minutes
                                                            .toString()
                                                            .padStart(2, "0")}`;
                                                        return (
                                                            <SelectItem key={time} value={time}>
                                                                {time}
                                                            </SelectItem>
                                                        );
                                                    })}
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>

                                        {errors.execution_time && (
                                            <p className="text-red-500 text-xs mt-1">{errors.execution_time}</p>
                                        )}
                                    </div>
                                )}

                                {/* Templates */}
                                <div className="flex flex-col">
                                    <Label className="text-sm font-medium mb-1 block">
                                        Templates
                                    </Label>

                                    <Select
                                        onValueChange={(val) =>
                                            handleChange("template", val === "none" ? "" : val)
                                        }
                                        value={formData.template ? String(formData.template) : "none"}
                                    >
                                        <SelectTrigger className="w-full bg-white">
                                            <SelectValue
                                                placeholder={loadingTemplates ? "Loading..." : "Select Template"}
                                            />
                                        </SelectTrigger>

                                        <SelectContent className="z-[111111] max-h-[200px] overflow-y-auto">
                                            <SelectGroup>
                                                {/* <SelectItem value="none">None</SelectItem> */}

                                                {!loadingTemplates &&
                                                    templates.map((tpl: any) => (
                                                        <SelectItem key={tpl.id} value={String(tpl.id)}>
                                                            {tpl.name}
                                                        </SelectItem>
                                                    ))}
                                            </SelectGroup>
                                        </SelectContent>
                                    </Select>
                                </div>


                            </div>




                            {/* Template Preview OR Custom Textarea */}
                            {formData.template && templateData ? (
                                // ✅ Template Preview
                                <div className="border rounded-md p-4 bg-gray-50">
                                    <div
                                        className="border rounded-md p-3 bg-white mb-3"
                                        dangerouslySetInnerHTML={{
                                            __html: templateData?.html_content || "<p>No content available</p>",
                                        }}
                                    />

                                    <div className="text-xs text-gray-600">
                                        <p>
                                            Created On:{" "}
                                            <span className="font-medium">
                                                {templateData?.created_at
                                                    ? new Date(templateData.created_at).toLocaleString()
                                                    : "N/A"}
                                            </span>
                                        </p>
                                        <p>
                                            Updated On:{" "}
                                            <span className="font-medium">
                                                {templateData?.updated_at
                                                    ? new Date(templateData.updated_at).toLocaleString()
                                                    : "N/A"}
                                            </span>
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                // ✅ Custom Email Entry
                                <div>
                                    <Label className="text-sm font-medium mb-1 block">Message</Label>
                                    <TextEditorToolbar targetRef={textRef} setFile={setAttachedFileData} />

                                    <div
                                        ref={textRef}
                                        contentEditable
                                        dir="ltr"
                                        suppressContentEditableWarning
                                        onInput={(e) => handleChange("customContent", e.currentTarget.innerHTML)}
                                        style={{
                                            border: "1px solid #ccc",
                                            padding: "10px",
                                            minHeight: "60px",
                                            direction: "ltr",
                                            unicodeBidi: "plaintext",
                                            textAlign: "left",
                                        }}
                                    />
                                </div>
                            )}



                            {/* Test Email */}
                            {/* <div className="flex flex-col gap-2">
                                <Label className="text-sm font-medium mb-1 block">
                                    Test Emails <span className="text-red-500">*</span>
                                </Label>
                                <div className="flex gap-2">
                                    <Input
                                        type="text"
                                        placeholder="Enter test email"
                                        value={formData.testEmail}
                                        onChange={(e) =>
                                            handleChange("testEmail", e.target.value)
                                        }
                                        className="w-full"
                                    />
                                    <Button
                                        type="button"
                                        className="bg-blue-600 text-white hover:bg-blue-700"
                                    // eslint-disable-next-line no-console
                                    >
                                        Send Test Mail
                                    </Button>
                                </div>
                                {errors.testEmail && (
                                    <p className="text-red-500 text-xs mt-1">
                                        {errors.testEmail}
                                    </p>
                                )}
                            </div> */}
                        </div>

                        {/* Footer */}
                        <div className="flex justify-end pt-4 border-t mt-3">
                            {/* <Button
                                variant="destructive"
                                className="bg-red-500 hover:bg-red-600 text-white"
                            >
                                Delete
                            </Button> */}
                            <div className="flex gap-2">
                                <Button variant="outline" onClick={() => onClose(false)}>
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    className="bg-blue-600 text-white hover:bg-blue-700"
                                >
                                    {editData ? "Update Action" : "Save Action"}
                                </Button>
                            </div>
                        </div>
                    </form>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
