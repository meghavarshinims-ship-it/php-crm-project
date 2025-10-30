// src/components/AddTrigger.tsx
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
import { useState } from "react";

interface AddTriggerProps {
    open: boolean;
    onClose: (open: boolean) => void;
    onSave: (trigger: { name: string; type: string }) => void;
}

export default function AddTrigger({ open, onClose, onSave }: AddTriggerProps) {
    const [triggerName, setTriggerName] = useState("");
    const [triggerType, setTriggerType] = useState("");

    const handleSave = () => {
        if (triggerName && triggerType) {
            onSave({ name: triggerName, type: triggerType });
            onClose(false);
            setTriggerName("");
            setTriggerType("");
        }
    };

    return (
        <Dialog.Root open={open} onOpenChange={onClose}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm" />
                <Dialog.Content className="fixed top-0 right-0 h-full w-[420px] bg-white shadow-xl border-l border-gray-200 p-6 animate-slideIn overflow-y-auto rounded-l-md z-[10000]">
                    {/* HEADER */}
                    <div className="flex justify-between items-center mb-4">
                        <div>
                            <Dialog.Title className="text-lg font-semibold">
                                Add Trigger
                            </Dialog.Title>
                            <Dialog.Description className="text-sm text-gray-500">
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
                            <Label className="text-sm font-medium mb-1 block">
                                Choose a Workflow Trigger
                            </Label>
                            <Select onValueChange={setTriggerType}>
                                <SelectTrigger className="w-full bg-white border-gray-300">
                                    <SelectValue placeholder="Select Trigger Type" />
                                </SelectTrigger>
                                <SelectContent className="z-11111111111">
                                    <SelectGroup>
                                        <SelectItem value="contactCreated">
                                            Contact Created
                                        </SelectItem>
                                        <SelectItem value="appointmentBooked">
                                            Appointment Booked
                                        </SelectItem>
                                        <SelectItem value="formSubmitted">
                                            Form Submitted
                                        </SelectItem>
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        </div>

                        <div>
                            <Label className="text-sm font-medium mb-1 block">
                                Workflow Trigger Name
                            </Label>
                            <Input
                                type="text"
                                placeholder="Contact Created"
                                value={triggerName}
                                onChange={(e) => setTriggerName(e.target.value)}
                            />
                        </div>
                    </form>

                    {/* FOOTER */}
                    <div className="flex justify-between mt-6 border-t pt-4">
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
