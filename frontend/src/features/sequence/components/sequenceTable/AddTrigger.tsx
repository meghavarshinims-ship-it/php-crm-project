// src/components/AddTrigger.tsx
import * as Dialog from "@radix-ui/react-dialog";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { AlertCircle, X } from "lucide-react";
import { useTranslation } from "react-i18next"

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
    const [kayModules, setKayModules] = useState<string[]>([]);

    // TRIGGERS LIST BASED ON SELECTED MODULE
    const [triggers, setTriggers] = useState<string[]>([]);
    const [loadingTriggers, setLoadingTriggers] = useState<boolean>(false);
    const { t, i18n } = useTranslation();
    const [errors, setErrors] = useState({
        module: "",
        trigger: ""
    });


    // Load workflow modules on open
    useEffect(() => {
        if (open) {
            setError("");
            setErrors({ module: "", trigger: "" }); // ✅ reset validation errors

            if (existingTrigger) {
                setSelectedModule(existingTrigger.trigger_model);
                setSelectedTrigger(existingTrigger.name);
            } else {
                setSelectedModule("");
                setSelectedTrigger("");
            }

            fetchModules();
        }
    }, [open]);


    const fetchModules = async () => {
        try {
            setLoadingModules(true);
            const response = await getTrigarModule(i18n.language);
            setModules(response.data || []);
            setKayModules(response.key || []);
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
    }, [selectedModule, i18n.language]);

    const fetchTriggers = async (module: string) => {
        try {
            setLoadingTriggers(true);
            const response = await getTrigarByModule(module, i18n.language);
            setTriggers(response || []);
            return response;
        } catch (err) {
            console.error("Failed to fetch triggers", err);
        } finally {
            setLoadingTriggers(false);
        }
    };

    const handleSave = () => {
        const newErrors = {
            module: "",
            trigger: ""
        };

        if (!selectedModule) {
            newErrors.module = t("sequence.error_select_module");
        }
        if (!selectedTrigger) {
            newErrors.trigger = t("sequence.error_select_trigger");
        }

        // If any error → show messages
        if (newErrors.module || newErrors.trigger) {
            setErrors(newErrors);
            return;
        }

        // Otherwise save
        onSave({
            trigger_model: selectedModule,
            name: selectedTrigger
        });

        onClose(false);
        setSelectedModule("");
        setSelectedTrigger("");
        setErrors({ module: "", trigger: "" });
    };


    return (
        <Dialog.Root
            open={open}
            onOpenChange={(value) => {
                if (!value) {
                    setErrors({ module: "", trigger: "" });
                    setSelectedModule("");
                    setSelectedTrigger("");
                }
                onClose(value);
            }}
        >
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm" />

                <Dialog.Content className="fixed top-0 right-0 h-full w-full sm:w-[420px] bg-white shadow-xl border-l border-gray-200 p-4 sm:p-5 animate-slideIn overflow-y-auto z-[10000]">

                    {/* HEADER */}
                    <div className="flex justify-between items-center mb-4 border-b pb-2">
                        <div>
                            <Dialog.Title className="text-lg font-semibold">
                                {existingTrigger ? t("sequence.edit_trigger") : t("sequence.add_trigger")}
                            </Dialog.Title>

                            <Dialog.Description className="text-xs text-gray-500">
                                {t("sequence.select_desc")}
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
                                {t("sequence.event_trigger")} <span className="text-red-500">*</span>
                            </Label>


                            <Select
                                value={selectedModule || undefined}
                                onValueChange={(val) => {
                                    setSelectedModule(val);
                                    setSelectedTrigger("");
                                    setTriggers([]);
                                    setErrors((prev) => ({
                                        ...prev,
                                        module: "",
                                        //trigger: "", // reset trigger error when module changes
                                    }));
                                }}
                            >
                                <SelectTrigger className={`w-full bg-white [&>svg]:!text-black [&>svg]:opacity-100 ${errors.module || error ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20" : ""}`}>
                                    <SelectValue placeholder={t("sequence.placeholder_select_module")} />
                                </SelectTrigger>

                                <SelectContent className="z-[11111111111]">
                                    <SelectGroup>
                                        {loadingModules && <SelectItem value="loading" disabled>Loading...</SelectItem>}
                                        {!loadingModules && modules.length === 0 && (
                                            <SelectItem value="no-data" disabled>{t("sequence.module_not_found")}</SelectItem>
                                        )}
                                        {!loadingModules &&
                                            modules.map((item, index) => (
                                                <SelectItem key={item} value={kayModules[index]}>
                                                    {item}
                                                </SelectItem>
                                            ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                            {errors.module && (
                                <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                                    <AlertCircle className='h-4 w-4' />
                                    {errors.module}
                                </p>
                            )}

                        </div>

                        {/* TRIGGER DROPDOWN BASED ON MODULE */}
                        <div>
                            <Label className="text-sm font-medium mb-2 block">
                                {t("sequence.label_event")} <span className="text-red-500">*</span>
                            </Label>


                            <Select
                                value={selectedTrigger || undefined}
                                onValueChange={(val) => {
                                    setSelectedTrigger(val);
                                    // clear trigger error
                                    setErrors((prev) => ({
                                        ...prev,
                                        trigger: "",
                                    }));
                                }}
                                disabled={!selectedModule}
                            >
                                <SelectTrigger
                                    className={`w-full bg-white [&>svg]:!text-black [&>svg]:opacity-100 border ${errors.trigger ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""
                                        } ${!selectedModule ? "opacity-50 cursor-not-allowed" : ""}`}
                                >
                                    <SelectValue placeholder={t("sequence.select_trigger")} />
                                </SelectTrigger>

                                <SelectContent className="z-[11111111111]">
                                    <SelectGroup>
                                        {loadingTriggers && <SelectItem value="loading" disabled>{t("sequence.loading")}</SelectItem>}

                                        {!loadingTriggers && triggers.length === 0 && selectedModule && (
                                            <SelectItem value="no-data" disabled>{t("sequence.no_triggers_found")}</SelectItem>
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

                            {errors.trigger && (
                                <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                                    <AlertCircle className='h-4 w-4' />
                                    {errors.trigger}
                                </p>
                            )}

                        </div>
                    </form>

                    {/* FOOTER */}
                    <div className="flex justify-end mt-6 gap-2">
                        <Button variant="outline" onClick={() => onClose(false)}>
                            {t("sequence.button_cancel")}
                        </Button>
                        <Button className="bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)] hover:text-white" onClick={handleSave}>
                            {existingTrigger ? t("sequence.update_trigger") : t("sequence.apply_trigger")}
                        </Button>
                    </div>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
