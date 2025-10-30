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

export interface SequenceFormData {
    actionName: string;
    fromName: string;
    fromEmail: string;
    cc?: string;
    bcc?: string;
    subject: string;
    template?: string;
    customContent?: string;
    testEmail: string;
}

interface AddSequenceProps {
    open: boolean;
    onClose: (open: boolean) => void;
    onSave?: (data: SequenceFormData) => void;

    // 👇 Added for editing existing sequence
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
    const [setAttachedFileData] = useState<unknown[]>([]);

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
    });

    // ✅ Prefill when editData is passed (for Edit mode)
    useEffect(() => {
        if (editData && open) {
            setFormData((prev) => ({
                ...prev,
                ...editData,
            }));

            // Set activeField if cc/bcc exist
            if (editData.cc) setActiveField("cc");
            else if (editData.bcc) setActiveField("bcc");
            else setActiveField(null);
        }
        // ✅ Clear form when adding new sequence
        else if (!editData && open) {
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
            });
            setActiveField(null);
            setErrors({});
        }
    }, [editData, open]);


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

        // eslint-disable-next-line no-console
        console.log("🧩 Submitted Email Drawer Form Data:", formData);

        if (onSave) onSave(formData);

        // reset + close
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

                            {/* Templates */}
                            <div>
                                <Label className="text-sm font-medium mb-1 block">
                                    Templates
                                </Label>
                                <Select
                                    onValueChange={(val) =>
                                        handleChange("template", val === "none" ? "" : val)
                                    }
                                    value={formData.template || "none"} // ✅ show current selection
                                >
                                    <SelectTrigger className="w-full bg-white border-gray-300">
                                        <SelectValue placeholder="Select Template" />
                                    </SelectTrigger>
                                    <SelectContent className="z-111111">
                                        <SelectGroup>
                                            <SelectItem value="none">None</SelectItem>
                                            <SelectItem value="thankyou">Thank You Email</SelectItem>
                                            <SelectItem value="welcome">Welcome Email</SelectItem>
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                            </div>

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
