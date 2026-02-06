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
import { deleteShopifyDetails, saveShopifyDetails, installShopify, getShopifyDetails } from "@/api/shopify";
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
        // Optional field – when provided, we will skip the OAuth popup flow
        // access_token: z.string().optional(),
    });

    type FormValues = z.infer<typeof formSchema>;

    const fieldLabels: Record<keyof FormValues, string> = {
        api_key: t('software_integration.shopify.api_key') || "API Key",
        api_secret: t('software_integration.shopify.api_secret') || "API Secret",
        shop_domain: t('software_integration.shopify.shop_domain') || "Shop Domain",
        // access_token: t('software_integration.shopify.access_token') || "Access Token (optional)",
    };
    const [savedConfig, setSavedConfig] = useState<FormValues | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const emptyValues: FormValues = {
        api_key: "",
        api_secret: "",
        shop_domain: "",
        // access_token: "",
    };
    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: emptyValues,
    });


    const onSubmit = async (values: FormValues) => {
        setSavedConfig(values);

        // const trimmedAccessToken = values.access_token?.trim() || "";

        /**
         * If access token is provided:
         *  - Just save the configuration with the token
         *  - Mark Shopify as connected
         *  - DO NOT open the popup or call the install API
         */
        // if (trimmedAccessToken) {
        //     try {
        //         setIsSubmitting(true);
        //         setConnecting(true);

        //         await saveShopifyDetails(values);

        //         const statusResponse = await getShopifyDetails();
        //         const details = statusResponse?.data?.[0] || statusResponse?.data;

        //         useConnectionStatusStore.getState().setShopifyConfig(details || {});
        //         useConnectionStatusStore.getState().setShopifyConnectionStatus(true);

        //         setOpen(false);
        //         toast.success(
        //             t('software_integration.shopify.connected_successfully') ||
        //             "Shopify connected successfully",
        //             { duration: 3000 }
        //         );
        //     } catch (error: any) {
        //         console.error("Shopify direct token connection error", error);
        //         let realMessage = t('common.something_went_wrong') || "Something went wrong";

        //         if (axios.isAxiosError(error)) {
        //             realMessage =
        //                 error.response?.data?.message ||
        //                 error.response?.data?.error ||
        //                 error.message;
        //         } else if (error instanceof Error) {
        //             realMessage = error.message;
        //         }

        //         toast.error(realMessage, { duration: 3000 });
        //     } finally {
        //         setIsSubmitting(false);
        //         setConnecting(false);
        //     }
        //     return;
        // }

        // Existing OAuth popup flow when access token is NOT provided
        setIsSubmitting(true);
        setConnecting(true);

        let popupWindow: Window | null = null;
        let locationCheckInterval: NodeJS.Timeout | null = null;
        let isHandled = false; // Flag to prevent multiple toast messages

        const checkConnectionStatus = async () => {
            if (isHandled) return;
            isHandled = true; // Mark as handled immediately to prevent multiple calls

            // Stop location checking
            if (locationCheckInterval) {
                clearInterval(locationCheckInterval);
                locationCheckInterval = null;
            }

            // Close popup immediately before checking status - use multiple attempts
            if (popupWindow && !popupWindow.closed) {
                try {
                    popupWindow.close();
                } catch (e) {
                    console.log("Error closing popup:", e);
                }
                // Force close after small delay if still open
                setTimeout(() => {
                    if (popupWindow && !popupWindow.closed) {
                        try {
                            popupWindow.close();
                            // If still open, try one more time
                            setTimeout(() => {
                                if (popupWindow && !popupWindow.closed) {
                                    try {
                                        popupWindow.close();
                                    } catch (e) {
                                        console.log("Final close attempt error:", e);
                                    }
                                }
                            }, 200);
                        } catch (e) {
                            console.log("Delayed close error:", e);
                        }
                    }
                }, 100);
            }

            try {
                const statusResponse = await getShopifyDetails();
                const details = statusResponse?.data?.[0] || statusResponse?.data;

                // Check if OAuth was successful by looking for access token or success flag
                const isConnected =
                    details?.access_token ||
                    details?.shopify_access_token ||
                    details?.oauth_access_token ||
                    details?.oauth_success === true ||
                    details?.is_connected === true;

                if (isConnected) {
                    setOpen(false);
                    useConnectionStatusStore.getState().setShopifyConfig(details || {});
                    useConnectionStatusStore.getState().setShopifyConnectionStatus(true);
                    setConnecting(false);
                    toast.success(
                        t('software_integration.shopify.connected_successfully') ||
                        "Shopify connected successfully",
                        { duration: 3000 }
                    );
                } else {
                    setConnecting(false);
                    toast.error(
                        t('software_integration.shopify.auth_cancelled') ||
                        "Authentication was cancelled",
                        { duration: 3000 }
                    );
                }
            } catch (error) {
                console.error("Error checking connection status:", error);
                setConnecting(false);
                toast.error(
                    t('software_integration.shopify.auth_cancelled') ||
                    "Authentication was cancelled",
                    { duration: 3000 }
                );
            } finally {
                setIsSubmitting(false);
            }
        };

        let messageHandler: ((event: MessageEvent) => void) | null = null;

        const cleanup = () => {
            if (messageHandler) {
                window.removeEventListener('message', messageHandler);
                messageHandler = null;
            }
            if (locationCheckInterval) {
                clearInterval(locationCheckInterval);
                locationCheckInterval = null;
            }
            if (popupWindow && !popupWindow.closed) {
                popupWindow.close();
            }
            window.removeEventListener('message', handleMessage);
            setIsSubmitting(false);
        };

        const handleMessage = (event: MessageEvent) => {
            if (event.data === 'shopify_connected') {
                cleanup();
                setOpen(false);
                setConnecting(false);
                // Refresh details after successful connection
                getShopifyDetails().then(statusResponse => {
                    const updatedData = statusResponse?.data?.[0] || statusResponse?.data;
                    useConnectionStatusStore.getState().setShopifyConfig(updatedData || {});
                    useConnectionStatusStore.getState().setShopifyConnectionStatus(true);
                });
                toast.success(
                    t('software_integration.shopify.connected_successfully') ||
                    "Shopify connected successfully",
                    { duration: 3000 }
                );
            }
        };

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

            // 3. Open Shopify OAuth URL in a popup window
            const width = 600;
            const height = 700;
            const left = (window.screen.width - width) / 2;
            const top = (window.screen.height - height) / 2;

            popupWindow = window.open(
                installUrl,
                'shopify-oauth',
                `width=${width},height=${height},left=${left},top=${top},toolbar=no,menubar=no,scrollbars=yes,resizable=yes`
            );

            if (!popupWindow) {
                throw new Error(t('software_integration.shopify.popup_blocked') || "Popup blocked. Please allow popups for this site.");
            }

            // 4. Monitor popup for redirect to integrations page or manual close
            // Once redirected or closed, make a single API call to check connection status
            const checkPopupLocation = () => {
                if (isHandled) {
                    if (locationCheckInterval) {
                        clearInterval(locationCheckInterval);
                        locationCheckInterval = null;
                    }
                    return;
                }

                // Check if popup was closed manually
                if (!popupWindow || popupWindow.closed) {
                    if (locationCheckInterval) {
                        clearInterval(locationCheckInterval);
                        locationCheckInterval = null;
                    }
                    // Make single API call to check connection status
                    checkConnectionStatus();
                    return;
                }

                try {
                    // Try to access popup location - will work once redirected to our domain
                    const popupUrl = popupWindow.location.href;

                    // Skip if popup is still on about:blank (not loaded yet)
                    if (!popupUrl || popupUrl === 'about:blank' || popupUrl.startsWith('about:')) {
                        return; // Continue checking, popup hasn't loaded a real URL yet
                    }

                    // Check if popup is on our domain (same origin)
                    const currentOrigin = window.location.origin;
                    let popupOrigin: string;

                    try {
                        popupOrigin = new URL(popupUrl).origin;
                    } catch (urlError) {
                        // Invalid URL, continue checking
                        return;
                    }

                    // If popup is on our domain, close it immediately and check status
                    // Don't wait for specific URL - if it's on our domain, OAuth is done
                    if (popupOrigin === currentOrigin) {
                        // Stop location checking immediately
                        if (locationCheckInterval) {
                            clearInterval(locationCheckInterval);
                            locationCheckInterval = null;
                        }

                        // Close popup immediately - use multiple methods to ensure it closes
                        try {
                            if (popupWindow && !popupWindow.closed) {
                                // Try to close it
                                popupWindow.close();

                                // Force close after a small delay if still open
                                setTimeout(() => {
                                    if (popupWindow && !popupWindow.closed) {
                                        try {
                                            popupWindow.close();
                                        } catch (e) {
                                            console.log("Force close error:", e);
                                        }
                                    }
                                }, 100);
                            }
                        } catch (closeError) {
                            console.log("Error closing popup:", closeError);
                        }

                        // Make single API call to check connection status
                        checkConnectionStatus();
                        return;
                    }
                } catch (e) {
                    // Cross-origin - popup is still on Shopify or different domain
                    // This is expected and normal during OAuth flow
                    // Will be able to access once redirected to our domain
                    // Continue checking...
                }
            };

            // Also listen for postMessage from popup (if backend supports it)
            messageHandler = (event: MessageEvent) => {
                // Only accept messages from same origin
                if (event.origin !== window.location.origin) return;

                // Check if message indicates Shopify connection success
                if (event.data === 'shopify_connected' ||
                    event.data?.type === 'shopify_connected' ||
                    (typeof event.data === 'string' && event.data.includes('shopify'))) {
                    if (locationCheckInterval) {
                        clearInterval(locationCheckInterval);
                        locationCheckInterval = null;
                    }
                    // Close popup and check status
                    if (popupWindow && !popupWindow.closed) {
                        popupWindow.close();
                    }
                    checkConnectionStatus();
                    if (messageHandler) {
                        window.removeEventListener('message', messageHandler);
                        messageHandler = null;
                    }
                }
            };

            window.addEventListener('message', messageHandler);

            // Wait a bit before starting location checks to let popup load
            // Then check popup location periodically (every 300ms) to catch redirect quickly
            setTimeout(() => {
                locationCheckInterval = setInterval(() => {
                    checkPopupLocation();
                }, 300);
            }, 500); // Wait 500ms before first check to let popup navigate away from about:blank

        } catch (error: any) {
            cleanup();
            console.error("Shopify connection error", error);
            let realMessage = t('common.something_went_wrong') || "Something went wrong";

            if (axios.isAxiosError(error)) {
                realMessage =
                    error.response?.data?.message ||
                    error.response?.data?.error ||
                    error.message;
            } else if (error instanceof Error) {
                realMessage = error.message;
            }

            toast.error(realMessage, { duration: 3000 });
            setConnecting(false);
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

    // Normalize configData and update savedConfig whenever configData changes
    useEffect(() => {
        if (configData && typeof configData === "object") {
            const normalized: FormValues = {
                api_key: (configData.api_key as string) || "",
                api_secret: (configData.api_secret as string) || "",
                shop_domain: (configData.shop_domain as string) || "",
                // access_token: (configData.access_token as string) || "",
            };

            const hasBaseValues =
                normalized.api_key.trim() !== "" &&
                normalized.api_secret.trim() !== "" &&
                normalized.shop_domain.trim() !== "";

            if (hasBaseValues) {
                setSavedConfig(normalized);
            } else {
                setSavedConfig(null);
            }
        } else {
            setSavedConfig(null);
        }
    }, [configData]);

    // Auto-fill form when dialog opens - check both savedConfig and configData
    useEffect(() => {
        if (!open) return;

        // Determine what values to use: prefer savedConfig, fallback to normalizing configData directly
        let valuesToUse: FormValues | null = null;

        if (savedConfig) {
            valuesToUse = savedConfig;
        } else if (configData && typeof configData === "object") {
            const normalized: FormValues = {
                api_key: (configData.api_key as string) || "",
                api_secret: (configData.api_secret as string) || "",
                shop_domain: (configData.shop_domain as string) || "",
                // access_token: (configData.access_token as string) || "",
            };

            const hasBaseValues =
                normalized.api_key.trim() !== "" &&
                normalized.api_secret.trim() !== "" &&
                normalized.shop_domain.trim() !== "";

            if (hasBaseValues) {
                valuesToUse = normalized;
            }
        }

        // Reset form with the determined values
        form.reset(valuesToUse || emptyValues);
    }, [open, savedConfig, configData, form]);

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
