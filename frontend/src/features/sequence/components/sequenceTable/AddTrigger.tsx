// src/components/AddTrigger.tsx
import * as Dialog from "@radix-ui/react-dialog";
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
import { useState } from "react";
import { useEffect } from "react";

interface AddTriggerProps {
    open: boolean;
    onClose: (open: boolean) => void;
    onSave: (trigger: { name: string }) => void;
}

export default function AddTrigger({ open, onClose, onSave }: AddTriggerProps) {
    const [triggerName, setTriggerName] = useState<string | null>(null);
    const [error, setError] = useState<string>("");

    // const [triggerType, setTriggerType] = useState("");

    const handleSave = () => {
        if (!triggerName || !triggerName.trim()) {
            setError("Trigger name is required");
            return;
        }

        // ✅ If valid, clear error and proceed
        setError("");
        onSave({ name: triggerName });
        onClose(false);
        setTriggerName(null);
    };

    useEffect(() => {
        if (open) {
            setTriggerName("");
            setError(""); // ✅ clear old validation when modal opens
        }
    }, [open]);


    return (
        <Dialog.Root open={open} onOpenChange={onClose}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm" />
                <Dialog.Content className="fixed top-0 right-0 h-full w-[420px] bg-white shadow-xl border-l border-gray-200 p-5 animate-slideIn overflow-y-auto rounded-l-md z-[10000]">
                    {/* HEADER */}
                    <div className="flex justify-between items-center gap-2 mb-4  border-b pb-3">
                        <div>
                            <Dialog.Title className="text-lg font-semibold">
                                Add Trigger
                            </Dialog.Title>
                            <Dialog.Description className="text-xs text-gray-500">
                                Adds a workflow trigger, and on execution, the contact gets added
                                to the workflow.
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
                    <form className="flex flex-col gap-4">
                        <div>
                            <Label className="text-sm font-medium mb-2 block">
                                Choose a Workflow Trigger
                            </Label>

                            <Select onValueChange={setTriggerName}>
                                <SelectTrigger
                                    className={`w-full bg-white border ${error ? "border-red-500" : "border-[#444ce7]"
                                        }`}
                                >
                                    <SelectValue placeholder="Select Trigger Type" />
                                </SelectTrigger>

                                <SelectContent className="z-[11111111111]">
                                    <SelectGroup>
                                        <SelectItem value="Contact Created">Contact Created</SelectItem>
                                        <SelectItem value="Notes Created">Notes Created</SelectItem>
                                        <SelectItem value="Task Created">Task Created</SelectItem>
                                        <SelectItem value="Appointment Created">Appointment Created</SelectItem>
                                        <SelectItem value="Appointment Created">Appointment Update</SelectItem>
                                        {/* <SelectItem value="appointmentBooked">Appointment Booked</SelectItem>
          <SelectItem value="formSubmitted">Form Submitted</SelectItem> */}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>

                            {/* 🔴 Error message (appears only if validation fails) */}
                            {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
                        </div>
                    </form>


                    {/* FOOTER */}
                    <div className="flex justify-end mt-6">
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
                                className="bg-blue-600 text-white hover:bg-blue-700"
                                onClick={handleSave}
                            >
                                Save Trigger
                            </Button>
                        </div>
                    </div>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
