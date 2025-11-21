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
    import { getTrigarModule, getTrigarByModule } from "@/api/emailApi";

    interface AddTriggerProps {
        open: boolean;
        onClose: (open: boolean) => void;
        onSave: (trigger: { trigger_model: string, name: string, }) => void;
        existingTrigger?: { trigger_model: string, name: string } | null;
    }

    export default function AddTrigger({
        open,
        onClose,
        onSave,
        existingTrigger,
    }: AddTriggerProps) {
        const [selectedModule, setSelectedModule] = useState<string>("");
        const [selectedTrigger, setSelectedTrigger] = useState<string>("");

        const [error, setError] = useState<string>("");

        // MODULE LIST
        const [modules, setModules] = useState<string[]>([]);
        const [loadingModules, setLoadingModules] = useState<boolean>(false);

        // TRIGGERS LIST BASED ON SELECTED MODULE
        const [triggers, setTriggers] = useState<string[]>([]);
        const [loadingTriggers, setLoadingTriggers] = useState<boolean>(false);

        // Load workflow modules on open
        useEffect(() => {
            if (open) {
                setError("");
                if (existingTrigger) {
                    // 1️⃣ Set module
                    setSelectedModule(existingTrigger.trigger_model);
                    setSelectedTrigger(existingTrigger.name)

                    // 2️⃣ Load triggers for the module, then set selected trigger
                    // fetchTriggers(existingTrigger.trigger_model).then(() => {
                    //     setSelectedTrigger(existingTrigger.name.toLowerCase);
                    // });
                } else {
                    // If adding new one
                    setSelectedModule("");
                    setSelectedTrigger("");
                }

                fetchModules();
            }
        }, [open]);


        const fetchModules = async () => {
            try {
                setLoadingModules(true);
                const response = await getTrigarModule();
                setModules(response || []);
            } catch (error) {
                console.error("Failed to load modules", error);
            } finally {
                setLoadingModules(false);
            }
        };

        // Load triggers when a module is selected
        useEffect(() => {
            if (selectedModule) {
                fetchTriggers(selectedModule);
            }
        }, [selectedModule]);

        const fetchTriggers = async (module: string) => {
            try {
                setLoadingTriggers(true);
                const response = await getTrigarByModule(module);
                setTriggers(response || []);
                return response;
            } catch (err) {
                console.error("Failed to fetch triggers", err);
            } finally {
                setLoadingTriggers(false);
            }
        };

        const handleSave = () => {
            if (!selectedModule) {
                setError("Please select a workflow module");
                return;
            }
            if (!selectedTrigger) {
                setError("Please select a workflow trigger");
                return;
            }

            onSave({
                trigger_model: selectedModule, name: selectedTrigger

            });
            onClose(false);
            setSelectedModule("");
            setSelectedTrigger("");
        };

        return (
            <Dialog.Root open={open} onOpenChange={onClose}>
                <Dialog.Portal>
                    <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm" />

                    <Dialog.Content className="fixed top-0 right-0 h-full w-full sm:w-[420px] bg-white shadow-xl border-l border-gray-200 p-4 sm:p-5 animate-slideIn overflow-y-auto z-[10000]">

                        {/* HEADER */}
                        <div className="flex justify-between items-center mb-4 border-b pb-2">
                            <div>
                                <Dialog.Title className="text-lg font-semibold">
                                    {existingTrigger ? "Edit Trigger" : "Add Trigger"}
                                </Dialog.Title>
                                <Dialog.Description className="text-xs text-gray-500">
                                    Select Event and Trigger for workflow.
                                </Dialog.Description>
                            </div>

                            <button onClick={() => onClose(false)} className="p-2 rounded-full hover:bg-gray-100">
                                <X className="w-5 h-5 text-gray-500" />
                            </button>
                        </div>

                        {/* FORM */}
                        <form className="flex flex-col gap-5">

                            {/* MODULE DROPDOWN */}
                            <div>
                                <Label className="text-sm font-medium mb-2 block">
                                    Events trigger
                                </Label>

                                <Select
                                    value={selectedModule || undefined}
                                    onValueChange={(val) => {
                                        setSelectedModule(val);
                                        setSelectedTrigger("");
                                        setTriggers([]);
                                        setError("");
                                    }}
                                >
                                    <SelectTrigger className={`w-full bg-white border ${error ? "border-red-500" : "border-[#444ce7]"}`}>
                                        <SelectValue placeholder="Select Module" />
                                    </SelectTrigger>

                                    <SelectContent className="z-[11111111111]">
                                        <SelectGroup>
                                            {loadingModules && <SelectItem value="loading" disabled>Loading...</SelectItem>}
                                            {!loadingModules && modules.length === 0 && (
                                                <SelectItem value="no-data" disabled>No modules found</SelectItem>
                                            )}
                                            {!loadingModules &&
                                                modules.map((item) => (
                                                    <SelectItem key={item} value={item}>
                                                        {item}
                                                    </SelectItem>
                                                ))}
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* TRIGGER DROPDOWN BASED ON MODULE */}
                            <div>
                                <Label className="text-sm font-medium mb-2 block">
                                    Events
                                </Label>

                                <Select
                                    value={selectedTrigger || undefined}
                                    onValueChange={(val) => {
                                        setSelectedTrigger(val);
                                        setError("");
                                    }}
                                    disabled={!selectedModule}
                                >
                                    <SelectTrigger
                                        className={`w-full bg-white border ${error ? "border-red-500" : "border-[#444ce7]"
                                            } ${!selectedModule ? "opacity-50 cursor-not-allowed" : ""}`}
                                    >
                                        <SelectValue placeholder="Select Trigger" />
                                    </SelectTrigger>

                                    <SelectContent className="z-[11111111111]">
                                        <SelectGroup>
                                            {loadingTriggers && <SelectItem value="loading" disabled>Loading...</SelectItem>}

                                            {!loadingTriggers && triggers.length === 0 && selectedModule && (
                                                <SelectItem value="no-data" disabled>No triggers found</SelectItem>
                                            )}

                                            {!loadingTriggers &&
                                                triggers.map((item) => (
                                                    <SelectItem key={item} value={item}>
                                                        {item}
                                                    </SelectItem>
                                                ))}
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
                            <Button className="bg-blue-600 text-white hover:bg-blue-700" onClick={handleSave}>
                                {existingTrigger ? "Update Trigger" : "Apply Trigger"}
                            </Button>
                        </div>
                    </Dialog.Content>
                </Dialog.Portal>
            </Dialog.Root>
        );
    }
