import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Edit, Trash2 } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { createTwilioDetails, deleteTwilioDetails } from "@/api/twilio";
import { DeleteTwilioDetails } from "./DeleteTwilioDetails";
import { DialogClose } from "@radix-ui/react-dialog";
import { useConnectionStatusStore } from "@/stores/connectionStatus";

// ✅ Schema validation
const formSchema = z.object({
    TWILIO_SID: z.string().min(1, "SID is required"),
    TWILIO_TOKEN: z.string().min(1, "Token is required"),
    TWILIO_FROM: z.string().min(1, "From Number is required"),
    TWILIO_API_KEY: z.string().min(1, "API Key is required"),
    TWILIO_API_SECRET: z.string().min(1, "API Secret is required"),
    TWILIO_APP_SID: z.string().min(1, "App SID is required"),
});

type FormValues = z.infer<typeof formSchema>;

const fieldLabels: Record<keyof FormValues, string> = {
    TWILIO_SID: "Twilio SID",
    TWILIO_TOKEN: "Twilio Token",
    TWILIO_FROM: "Twilio From Number",
    TWILIO_API_KEY: "Twilio API Key",
    TWILIO_API_SECRET: "Twilio API Secret",
    TWILIO_APP_SID: "Twilio App SID",
};

export const ConnectTwilio = ({ configData, open, setOpen, setViewOpen, openView, setConnecting, setDisconnecting }: any) => {
    const [savedConfig, setSavedConfig] = useState<FormValues | null>(null);
    const [openDelete, setOpenDelete] = useState(false);
    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            TWILIO_SID: "",
            TWILIO_TOKEN: "",
            TWILIO_FROM: "",
            TWILIO_API_KEY: "",
            TWILIO_API_SECRET: "",
            TWILIO_APP_SID: "",
        },
    });


    const onSubmit = async (values: FormValues) => {
        setSavedConfig(values);
        setConnecting(true)
        try {
            const response = await createTwilioDetails(values);
            console.log(response)
            form.reset();
            toast.success("Twilio config saved!", { duration: 3000 });
            setOpen(false);
            setViewOpen(true);
            useConnectionStatusStore.getState().setTwilioConfig(values)
            useConnectionStatusStore.getState().setTwilioConnectionStatus(true)
        } catch (error) {
            let realMessage = "Something went wrong";

            if (axios.isAxiosError(error)) {
                realMessage =
                    error.response?.data?.message ||   // 👍 Your Laravel message
                    error.response?.data?.error ||     // optional fallback
                    error.message;                     // Axios generic message
            } else if (error instanceof Error) {
                realMessage = error.message;
            }

            toast.error(realMessage, { duration: 3000 });
        } finally {
            setConnecting(false)
        }
    };

    const handleDelete = async () => {
        setDisconnecting(true)
        try {
            const response = await deleteTwilioDetails();
            console.log(response)
            setSavedConfig(null);
            useConnectionStatusStore.getState().setTwilioConfig({})
            setViewOpen(false);
            toast.error("Twilio config deleted!", { duration: 3000 });
        } catch (error) {
            toast.error("Failed to delete Twilio config", { duration: 3000 });
        } finally {
            setDisconnecting(false)
        }
    };

    // const handleCopy = (label: string, value: string) => {
    //     navigator.clipboard.writeText(value);
    //     toast.info(`${label} copied to clipboard!`, { duration: 3000 });
    // };

    useEffect(() => {
        if (configData) {
            setSavedConfig(configData);
        }
    }, [configData])
    useEffect(() => {
        if (savedConfig) {
            form.reset(savedConfig); // <-- keeps values in form
        }
    }, [savedConfig, form]);

    function maskValue(value: string, visibleChars = 4) {
        if (!value) return "";
        const strValue = value.toString();
        const length = strValue.length;
        if (length <= visibleChars) return "*".repeat(length);
        const visiblePart = strValue.slice(0, visibleChars);
        const maskedPart = "*".repeat(length - visibleChars);
        return visiblePart + maskedPart;
    }

    return (
        <>
            {/* 🔹 Setup Dialog */}
            <Dialog open={open} onOpenChange={setOpen}>
                {/* <DialogClose onClick={() => { setOpen(false); form.reset(configData) }} /> */}
                <DialogContent className="sm:max-w-[600px]">
                    <DialogHeader>
                        <DialogTitle>Connect Twilio</DialogTitle>
                    </DialogHeader>

                    <Form {...form}>
                        <form
                            onSubmit={form.handleSubmit(onSubmit)}
                            className="space-y-4 py-4"
                        >
                            {(Object.keys(fieldLabels) as (keyof FormValues)[]).map((name) => (
                                <FormField
                                    key={name}
                                    control={form.control}
                                    name={name}
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{fieldLabels[name]}</FormLabel>
                                            <FormControl>
                                                <Input
                                                    placeholder={`Enter ${fieldLabels[name]}`}
                                                    {...field}
                                                    type={
                                                        name.includes("SECRET") || name.includes("TOKEN")
                                                            ? "password"
                                                            : "text"
                                                    }
                                                    onChange={(e) => {
                                                        let value = e.target.value;

                                                        if (name === "TWILIO_FROM") {
                                                            value = value.replace(/[\s-]/g, ""); // remove spaces and hyphens
                                                        }

                                                        field.onChange(value);
                                                    }}
                                                    onPaste={(e) => {
                                                        if (name === "TWILIO_FROM") {
                                                            e.preventDefault();
                                                            const paste = e.clipboardData.getData("text");
                                                            const cleaned = paste.replace(/[\s-]/g, "");
                                                            field.onChange(cleaned);
                                                        }
                                                    }}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            ))}

                            <DialogFooter>
                                <Button type="submit">Save Configuration</Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>

            {/* 🔹 View/Edit/Delete Dialog */}
            <Dialog open={openView} onOpenChange={setViewOpen}>
                <DialogContent className="sm:max-w-[600px]">
                    <DialogHeader>
                        <DialogTitle>Twilio Configuration</DialogTitle>
                    </DialogHeader>
                    <DialogClose onClick={() => setViewOpen(false)} />
                    {savedConfig && (
                        <div className="space-y-4">
                            {(Object.entries(savedConfig) as [keyof FormValues, string][]).map(
                                ([key, value]) => (
                                    <div
                                        key={key}
                                        className="flex items-center justify-between border p-2 rounded-md"
                                    >
                                        <div>
                                            <p className="text-sm font-medium">{fieldLabels[key]}</p>
                                            <p className="text-xs text-gray-500 truncate max-w-[300px]">
                                                {maskValue(value)}
                                            </p>
                                        </div>
                                        <div className="flex gap-2">
                                            {/* <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleCopy(fieldLabels[key], value)}
                                            >
                                                <Copy className="h-4 w-4" />
                                            </Button> */}
                                            {/* <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => {
                                                    form.reset(savedConfig);
                                                    setSavedConfig(null);
                                                    setViewOpen(false);
                                                    setOpen(true);
                                                }}
                                            >
                                                <Edit className="h-4 w-4" />
                                            </Button> */}
                                        </div>
                                    </div>
                                )
                            )}
                        </div>
                    )}

                    {/* <DialogFooter className="flex justify-between">
                        <Button
                            variant="destructive"
                            onClick={()=>setOpenDelete(true)}
                            className="flex items-center gap-2"
                        >
                            <Trash2 className="h-4 w-4" /> Delete Config
                        </Button>
                    </DialogFooter> */}
                    <DialogFooter className="flex justify-between">
                        <Button
                            variant="destructive"
                            onClick={() => {
                                // form.reset(savedConfig || {});
                                // setSavedConfig(null);
                                setViewOpen(false);
                                setOpen(true);
                            }}
                            className="flex items-center gap-2 bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]"
                        >
                            <Edit className="h-4 w-4" /> Edit Config
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => setOpenDelete(true)}
                            className="flex items-center gap-2"
                        >
                            <Trash2 className="h-4 w-4" /> Delete Config
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <DeleteTwilioDetails open={openDelete} onOpenChange={setOpenDelete} onConfirm={handleDelete} />
        </>
    );
};

