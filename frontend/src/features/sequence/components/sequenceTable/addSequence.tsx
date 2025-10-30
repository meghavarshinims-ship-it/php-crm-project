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
import { getAllTemplet } from "@/api/sequenceApi";

// ✅ Keep SequenceFormData as your editable form model
export interface SequenceFormData {
    system_type?: string;
    content_type?: string;
    template_type?: string;
    template_id?: number | null;
    sequences_id?: number;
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
    testEmail: string;
}

// ✅ FullSequenceData is the final backend submission object
export interface FullSequenceData extends SequenceFormData {
    action_name: string;
    from_name: string;
    from_email: string;
    test_email: string;
    sequences_id: number;
}

interface AddSequenceProps {
    open: boolean;
    onClose: (open: boolean) => void;
    onSave?: (data: FullSequenceData) => void;
    editData?: Partial<SequenceFormData> | null;
}

export default function AddSequence({
    open,
    onClose,
    onSave,
    editData,
}: AddSequenceProps) {
    const [activeField, setActiveField] = useState<"cc" | "bcc" | null>(null);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const textRef = useRef<HTMLDivElement | null>(null);
    const [, setAttachedFileData] = useState<unknown[]>([]);
    const [templates, setTemplates] = useState<{ id: number; template_name: string }[]>([]);
    const [loadingTemplates, setLoadingTemplates] = useState<boolean>(true);

    const [formData, setFormData] = useState<SequenceFormData>({
        actionName: "",
        fromName: "",
        fromEmail: "",
        subject: "",
        cc: "",
        bcc: "",
        template: "",
        customContent: "",
        testEmail: "",
        wait_for: "",
        wait_for_duration: "",
        execution_time: "",
        step_type: "",
    });

    // ✅ Prefill when editData is passed (for Edit mode)
    useEffect(() => {
        if (editData && open) {
            setFormData((prev) => ({
                ...prev,
                ...editData,
            }));

            if (editData.cc) setActiveField("cc");
            else if (editData.bcc) setActiveField("bcc");
            else setActiveField(null);
        } else if (!editData && open) {
            setFormData({
                actionName: "",
                fromName: "",
                fromEmail: "",
                subject: "",
                cc: "",
                bcc: "",
                template: "",
                customContent: "",
                testEmail: "",
                wait_for: "",
                wait_for_duration: "",
                execution_time: "",
                step_type: "",
            });
            setActiveField(null);
            setErrors({});
        }
    }, [editData, open]);


    useEffect(() => {
        const fetchTemplates = async () => {
            try {
                const response = await getAllTemplet();
                console.log("📨 Templates API Response:", response);

                // ✅ Your API has `data.data`
                setTemplates(response.data || []);
            } catch (error) {
                console.error("❌ Error fetching templates:", error);
            } finally {
                setLoadingTemplates(false);
            }
        };

        fetchTemplates();
    }, []);


    const handleChange = (field: keyof SequenceFormData, value: string) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
        setErrors((prev) => ({ ...prev, [field]: "" }));
    };

    const validate = () => {
        const newErrors: Record<string, string> = {};
        if (!formData.actionName.trim())
            newErrors.actionName = "Action name is required";
        if (!formData.subject.trim()) newErrors.subject = "Subject is required";
        if (!formData.testEmail.trim())
            newErrors.testEmail = "Test email is required";
        return newErrors;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const newErrors = validate();
        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        // ✅ Build full backend-compatible object
        const fullData: FullSequenceData = {
            ...formData, // keep camelCase for UI state
            system_type: "Automated",
            content_type: "Email",
            template_type: formData.template ? "Manage Templates" : "New from Existing",
            template_id: formData.template ? 1 : null,
            sequences_id: Date.now(),
            action_name: formData.actionName,
            from_name: formData.fromName,
            from_email: formData.fromEmail,
            content_tags: "{first_name}, {company_name}, {email}",
            test_email: formData.testEmail,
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
            testEmail: "",
            wait_for: "",
            wait_for_duration: "",
            execution_time: "",
            step_type: "",
        });
        onClose(false);
    };


    return (
        <Dialog.Root open={open} onOpenChange={onClose}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm" />
                <Dialog.Content
                    className="fixed top-0 right-0 h-full w-[400px] bg-white shadow-xl border-l border-gray-200 
                     p-6 animate-slideIn z-[100000] overflow-y-auto"
                >
                    {/* HEADER */}
                    <div className="flex justify-between items-center mb-4">
                        <div>
                            <Dialog.Title className="text-lg font-semibold leading-none">
                                {editData ? "Edit Email Action" : "Email Action"}
                            </Dialog.Title>
                            <Dialog.Description className="text-sm text-gray-500 mb-0">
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
                                    placeholder="Thank You Email!"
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
                            <div className="flex gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                        setActiveField(activeField === "cc" ? null : "cc")
                                    }
                                    className={`border-gray-300 text-gray-700 hover:bg-gray-100 ${activeField === "cc" ? "bg-gray-200" : "bg-white"
                                        }`}
                                >
                                    Cc
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                        setActiveField(activeField === "bcc" ? null : "bcc")
                                    }
                                    className={`border-gray-300 text-gray-700 hover:bg-gray-100 ${activeField === "bcc" ? "bg-gray-200" : "bg-white"
                                        }`}
                                >
                                    Bcc
                                </Button>
                            </div>

                            {/* Conditional CC/BCC */}
                            {activeField === "cc" && (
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

                            {activeField === "bcc" && (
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
                                    placeholder="Thank You!"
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
                                    <SelectTrigger className="w-full bg-white border-gray-300">
                                        <SelectValue placeholder="Select Step Type" />
                                    </SelectTrigger>
                                    <SelectContent className="z-111111">
                                        <SelectGroup>
                                            <SelectItem value="Send Email">Send Email</SelectItem>
                                            <SelectItem value="Wait for Condition">Wait for Condition</SelectItem>
                                            <SelectItem value="Add Tag">Add Tag</SelectItem>
                                            <SelectItem value="Remove Tag">Remove Tag</SelectItem>
                                            <SelectItem value="Webhook">Trigger Webhook</SelectItem>
                                            <SelectItem value="Stop Sequence">Stop Sequence</SelectItem>
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                                <p className="text-xs text-gray-500 mt-1">
                                    Choose what this step should do in your workflow sequence.
                                </p>
                            </div>

                            {/* Wait For & Execution Time */}
                            <div className="w-full z-10">
                                <div className="flex items-center gap-2">
                                    <span className="text-gray-700 text-sm font-medium">Wait for</span>

                                    {/* Wait For */}
                                    <Select
                                        value={formData.wait_for || ""}
                                        onValueChange={(val) => handleChange("wait_for", val)}
                                    >
                                        <SelectTrigger className="w-[auto] shadow-none bg-gray-100 text-black border-white hover:bg-gray-200 
        focus:ring-0 focus:outline-none focus:border-white flex items-center justify-between pr-2">
                                            <SelectValue placeholder="Days" />
                                        </SelectTrigger>
                                        <SelectContent className="z-111111">
                                            <SelectGroup>
                                                <SelectItem value=" Day">1 Day</SelectItem>
                                                {/* <SelectItem value="Days">2 Days</SelectItem>
                                                <SelectItem value="3 Days">3 Days</SelectItem> */}
                                                <SelectItem value="Week">1 Week</SelectItem>
                                            </SelectGroup>
                                        </SelectContent>
                                    </Select>

                                    {/* Wait Duration */}
                                    {/* <Select
                                        value={formData.wait_for_duration || ""}
                                        onValueChange={(val) => handleChange("wait_for_duration", val)}
                                    >
                                        <span className="text-gray-700 text-sm font-medium">Wait for</span>
                                        <SelectTrigger className="w-[auto] shadow-none bg-gray-100 text-black border-white hover:bg-gray-200 
        focus:ring-0 focus:outline-none focus:border-white flex items-center justify-between pr-2">
                                            <SelectValue placeholder="Duration" />
                                        </SelectTrigger>
                                        <SelectContent className="z-111111">
                                            <SelectGroup>
                                                <SelectItem value="12 Hours">12 Hours</SelectItem>
                                                <SelectItem value="24 Hours">24 Hours</SelectItem>
                                                <SelectItem value="48 Hours">48 Hours</SelectItem>
                                                <SelectItem value="72 Hours">72 Hours</SelectItem>
                                            </SelectGroup>
                                        </SelectContent>
                                    </Select> */}

                                    <input
                                        type="text"
                                        value={formData.wait_for_duration ?? ""}   // ✅ null → ""
                                        onChange={(e) => handleChange("wait_for_duration", e.target.value)}
                                        placeholder="Enter wait duration"
                                        className="w-[100px] bg-white border border-gray-300 rounded-md px-2 py-1 text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>

                                {/* Execution Time */}
                                <div className="flex items-center gap-2">
                                    <span className="text-gray-700 text-sm font-medium">Execution Time</span>
                                    <Select
                                        value={formData.execution_time || ""}
                                        onValueChange={(val) => handleChange("execution_time", val)}
                                    >
                                        <SelectTrigger className="w-[auto] shadow-none bg-gray-100 text-black border-white hover:bg-gray-200 
        focus:ring-0 focus:outline-none focus:border-white flex items-center justify-between pr-2">
                                            <SelectValue placeholder="Time" />
                                        </SelectTrigger>
                                        <SelectContent className="z-111111">
                                            <SelectGroup>
                                                <SelectItem value="06:00">06:00</SelectItem>
                                                <SelectItem value="07:00">07:00</SelectItem>
                                                <SelectItem value="08:00">08:00</SelectItem>
                                                <SelectItem value="09:30">09:30</SelectItem>
                                            </SelectGroup>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            {/* Templates */}
                            <Select
                                onValueChange={(val) =>
                                    handleChange("template", val === "none" ? "" : val)
                                }
                                value={formData.template || "none"}
                            >
                                <SelectTrigger className="w-full bg-white border-gray-300">
                                    <SelectValue
                                        placeholder={loadingTemplates ? "Loading..." : "Select Template"}
                                    />
                                </SelectTrigger>

                                <SelectContent className="z-111111">
                                    <SelectGroup>
                                        <SelectItem value="none">None</SelectItem>
                                        {!loadingTemplates &&
                                            templates.map((tpl) => (
                                                <SelectItem key={tpl.id} value={tpl.template_name}>
                                                    {tpl.template_name}
                                                </SelectItem>
                                            ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>


                            {/* Template Preview OR Custom Textarea */}
                            {formData.template ? (
                                <div className="border rounded-md p-4 bg-gray-50">
                                    <img
                                        src="https://i.ibb.co/fQvJvCJ/email-template-preview.png"
                                        alt="Template Preview"
                                        className="rounded-md border mb-2"
                                    />
                                    <div className="text-xs text-gray-600">
                                        <p>
                                            Created On:{" "}
                                            <span className="font-medium">
                                                November 26, 2024 11:09 PM
                                            </span>
                                        </p>
                                        <p>
                                            Updated On:{" "}
                                            <span className="font-medium">
                                                November 26, 2024 11:36 PM
                                            </span>
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <div>
                                    <Label className="text-sm font-medium mb-1 block">
                                        Custom Email Content
                                    </Label>
                                    <TextEditorToolbar
                                        targetRef={textRef}
                                        setFile={setAttachedFileData}
                                    />

                                    <div
                                        ref={textRef}
                                        contentEditable
                                        suppressContentEditableWarning
                                        onInput={(e) =>
                                            handleChange(
                                                "customContent",
                                                (e.target as HTMLDivElement).innerHTML
                                            )
                                        }
                                        className="w-full border border-gray-300 rounded-md p-3 text-sm min-h-[200px] bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        dangerouslySetInnerHTML={{
                                            __html: formData.customContent || "",
                                        }}
                                    />
                                </div>
                            )}

                            {/* Test Email */}
                            <div className="flex flex-col gap-2">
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
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="flex justify-between pt-4 border-t mt-2">
                            <Button
                                variant="destructive"
                                className="bg-red-500 hover:bg-red-600 text-white"
                            >
                                Delete
                            </Button>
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
