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
import { useState, useEffect } from "react";

// ✅ Updated interface to include `existingTrigger`
interface AddTriggerProps {
    open: boolean;
    onClose: (open: boolean) => void;
    onSave: (trigger: { name: string }) => void;
    existingTrigger?: { name: string } | null; // 👈 optional for editing
}

export default function AddTrigger({
    open,
    onClose,
    onSave,
    existingTrigger,
}: AddTriggerProps) {
    const [triggerName, setTriggerName] = useState<string>("");
    const [error, setError] = useState<string>("");

    // ✅ When modal opens, set existing trigger name if editing
    useEffect(() => {
        if (open) {
            setTriggerName(existingTrigger?.name || "");
            setError("");
        }
    }, [open, existingTrigger]);

    const handleSave = () => {
        if (!triggerName.trim()) {
            setError("Trigger name is required");
            return;
        }

        setError("");
        onSave({ name: triggerName });
        onClose(false);
        setTriggerName("");
    };

    return (
        <Dialog.Root open={open} onOpenChange={onClose}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm" />
                <Dialog.Content className="  fixed top-0 right-0 h-full 
    w-full sm:w-[420px]          
    bg-white shadow-xl border-l border-gray-200 
    p-4 sm:p-5                  
    animate-slideIn overflow-y-auto 
    rounded-none sm:rounded-l-md 
    z-[10000]">
                    {/* HEADER */}
                    <div className="flex justify-between items-center gap-2 mb-2 sm:mb-4 border-b pb-2 sm:pb-3">
                        <div>
                            <Dialog.Title className="text-base sm:text-lg font-semibold">
                                {existingTrigger ? "Edit Trigger" : "Add Trigger"}
                            </Dialog.Title>
                            <Dialog.Description className="text-[11px] sm:text-xs text-gray-500">
                                {existingTrigger
                                    ? "Update the selected workflow trigger."
                                    : "Add a new workflow trigger, executed when the condition is met."}
                            </Dialog.Description>
                        </div>

                        <button
                            onClick={() => onClose(false)}
                            className="p-1 sm:p-2 rounded-full hover:bg-gray-100"
                        >
                            <X className="w-4 h-4 sm:w-5 sm:h-5 text-gray-500" />
                        </button>
                    </div>

                    {/* FORM */}
                    <form className="flex flex-col gap-4">
                        <div>
                            <Label className="text-sm font-medium mb-2 block">
                                Choose a Workflow Trigger
                            </Label>

                            <Select
                                value={triggerName || undefined}
                                onValueChange={(val) => {
                                    setTriggerName(val);
                                    setError("");
                                }}
                            >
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
                                        <SelectItem value="Appointment Update">Appointment Update</SelectItem>
                                    </SelectGroup>
                                </SelectContent>
                            </Select>

                            {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
                        </div>
                    </form>

                    {/* FOOTER */}
                    <div className="flex justify-end mt-6 gap-2">
                        <Button variant="outline" onClick={() => onClose(false)}>
                            Cancel
                        </Button>
                        <Button
                            className="bg-blue-600 text-white hover:bg-blue-700"
                            onClick={handleSave}
                        >
                            {existingTrigger ? "Update Trigger" : "Save Trigger"}
                        </Button>
                    </div>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
