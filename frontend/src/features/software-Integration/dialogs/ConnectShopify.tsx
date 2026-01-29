import { useTranslation } from "react-i18next";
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
import { DialogClose } from "@radix-ui/react-dialog";
import { deleteShopifyDetails, saveShopifyDetails, installShopify } from "@/api/shopify";
import { useConnectionStatusStore } from "@/stores/connectionStatus";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";


export const ConnectShopify = ({ configData, open, setOpen, setViewOpen, openView, setConnecting, setDisconnecting }: any) => {
    const { t } = useTranslation();

    // ✅ Schema validation
    const formSchema = z.object({
        api_key: z.string().min(1, t('software_integration.shopify.api_key_required') || "API Key is required"),
        api_secret: z.string().min(1, t('software_integration.shopify.api_secret_required') || "API Secret is required"),
        shop_domain: z.string().min(1, t('software_integration.shopify.shop_domain_required') || "Shop Domain is required"),
    });

    type FormValues = z.infer<typeof formSchema>;

    const fieldLabels: Record<keyof FormValues, string> = {
        api_key: t('software_integration.shopify.api_key') || "API Key",
        api_secret: t('software_integration.shopify.api_secret') || "API Secret",
        shop_domain: t('software_integration.shopify.shop_domain') || "Shop Domain",
    };
    const [savedConfig, setSavedConfig] = useState<FormValues | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            api_key: "",
            api_secret: "",
            shop_domain: "",
        },
    });


    const onSubmit = async (values: FormValues) => {
        setSavedConfig(values);
        setIsSubmitting(true);
        setConnecting(true)
        try {
            // 1. Save Details (API Keys and Shop Domain)
            await saveShopifyDetails(values);

            // 2. Get Install URL from Backend
            const installResponse = await installShopify();

            // The backend returns { success: true, url: "..." }
            const installUrl = installResponse?.url || installResponse?.callback_url || (typeof installResponse === 'string' ? installResponse : null);

            if (!installUrl) {
                throw new Error(t('software_integration.shopify.no_install_url') || "No installation URL received from server.");
            }

            // 3. Redirect to Shopify for OAuth Approval
            // We use window.location.href because this is a full-page redirect required by Shopify
            window.location.href = installUrl;

        } catch (error: any) {
            console.error("Shopify connection error", error);
            let realMessage = t('common.something_went_wrong');

            if (axios.isAxiosError(error)) {
                realMessage =
                    error.response?.data?.message ||
                    error.response?.data?.error ||
                    error.message;
            } else if (error instanceof Error) {
                realMessage = error.message;
            }

            toast.error(realMessage, { duration: 3000 });
            setIsSubmitting(false);
            setConnecting(false)
        }
    };

    const handleDelete = async () => {
        setDisconnecting(true)
        try {
            // Call the delete API we just added
            await deleteShopifyDetails();

            setSavedConfig(null);
            useConnectionStatusStore.getState().setShopifyConfig({})
            useConnectionStatusStore.getState().setShopifyConnectionStatus(false);
            setViewOpen(false);
            toast.success(t('software_integration.shopify.config_deleted') || "Disconnected successfully", { duration: 3000 });
        } catch (error) {
            console.error("Shopify disconnect error", error);
            toast.error(t('software_integration.shopify.delete_failed') || "Failed to disconnect", { duration: 3000 });
        } finally {
            setDisconnecting(false)
        }
    };

    useEffect(() => {
        if (configData) {
            setSavedConfig(configData);
        }
    }, [configData])

    useEffect(() => {
        if (savedConfig) {
            form.reset(savedConfig);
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
                <DialogContent className="sm:max-w-[600px] p-4 sm:p-6">
                    <DialogHeader>
                        <DialogTitle>{t('software_integration.shopify.connect_title') || "Connect Shopify"}</DialogTitle>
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
                                                    placeholder={t(`software_integration.shopify.enter_${name.toLowerCase()}`) || `Enter ${fieldLabels[name]}`}
                                                    {...field}
                                                    type={
                                                        name.includes("secret") || name.includes("key")
                                                            ? "password"
                                                            : "text"
                                                    }
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            ))}

                            <DialogFooter>
                                <Button type="submit" disabled={isSubmitting}>
                                    {isSubmitting ? t('software_integration.connecting') || 'Connecting...' : t('software_integration.connect') || 'Connect'}
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>

            {/* 🔹 View/Edit/Delete Dialog */}
            <Dialog open={openView} onOpenChange={setViewOpen}>
                <DialogContent className="sm:max-w-[600px] p-4 sm:p-6">
                    <DialogHeader>
                        <DialogTitle>{t('software_integration.shopify.configuration_title') || "Shopify Configuration"}</DialogTitle>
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
                                            <p className="text-xs text-gray-500 truncate max-w-[240px] sm:max-w-[300px]">
                                                {maskValue(value)}
                                            </p>
                                        </div>
                                    </div>
                                )
                            )}
                        </div>
                    )}

                    <DialogFooter className="flex justify-between">
                        <Button
                            variant="destructive"
                            onClick={() => {
                                setViewOpen(false);
                                setOpen(true);
                            }}
                            className="flex items-center gap-2 bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]"
                        >
                            <Edit className="h-4 w-4" /> {t('software_integration.common.edit')} {t('software_integration.common.config')}
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => setIsDeleteDialogOpen(true)}
                            className="flex items-center gap-2"
                        >
                            <Trash2 className="h-4 w-4" /> {t('common.delete') || "Disconnect"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* 🔹 Disconnect Confirmation Dialog */}
            <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t('software_integration.shopify.confirm_disconnect_title') || "Confirm Disconnection"}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {t('software_integration.shopify.confirm_disconnect_desc') || "Are you sure you want to disconnect your Shopify store? This will stop syncing your products and customers."}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>{t('common.cancel') || "Cancel"}</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            className="bg-destructive text-white hover:bg-destructive/90"
                        >
                            {t('software_integration.shopify.continue') || "Continue"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
};
