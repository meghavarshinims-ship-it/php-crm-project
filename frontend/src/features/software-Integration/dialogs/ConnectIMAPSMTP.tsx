import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { Edit, Trash2, CheckCircle2, Mail, Eye, EyeOff, AlertCircle } from "lucide-react"
import { toast } from "sonner"

import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,

} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { deleteEmailSettings, saveEmailSettings, updateEmailSettings, EmailSettingsPayload, testEmailConnection } from "@/api/imapSmtp"
import { DeleteTwilioDetails as DeleteConfirmDialog } from "./DeleteTwilioDetails"
import { useTranslation } from "react-i18next"

const formSchema = z.object({
    // 1. IMAP Login Details
    imap_username: z.string().min(1, "email_account.validation.imap_username_required"),
    imap_password: z.string().min(1, "email_account.validation.imap_password_required"),
    use_same_login: z.boolean(),

    // 2. SMTP Login Details
    mail_username: z.string(),
    mail_password: z.string(),

    // 3. Connect Your Email
    // 3.1 Sender Info
    mail_from_name_first: z.string().min(1, "email_account.validation.first_name_required").max(255, "First name cannot exceed 255 characters"),
    mail_from_name_last: z.string().min(1, "email_account.validation.last_name_required").max(255, "Last name cannot exceed 255 characters"),
    email: z.string().email("email_account.validation.invalid_email"),

    // 3.2 Incoming Server (IMAP)
    imap_host: z.string()
        .min(1, "email_account.validation.imap_host_required")
        .max(55, "IMAP host cannot exceed 55 characters")
        .regex(/^[a-zA-Z0-9.-]+$/, "Invalid characters. Only a-z, A-Z, 0-9, '.', and '-' are allowed.")
        .regex(/^([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/, "Invalid format. Expected Structure (subdomain.domain.com)"),
    imap_port: z.string()
        .min(1, "email_account.validation.imap_port_required")
        .regex(/^\d+$/, "Only Numeric Values Allowed. No Alphabetic, Special Characters, or Spaces.")
        .max(5, "IMAP port max 5 digits")
        .refine((val) => Number(val) >= 1 && Number(val) <= 65535, "Valid Port Range 1 - 65535"),
    imap_encryption: z.boolean(), // SSL/TLS

    // 3.3 Outgoing Server (SMTP)
    mail_host: z.string()
        .min(1, "email_account.validation.smtp_host_required")
        .max(55, "SMTP host cannot exceed 55 characters")
        .regex(/^[a-zA-Z0-9.-]+$/, "Invalid characters. Only a-z, A-Z, 0-9, '.', and '-' are allowed.")
        .regex(/^([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/, "Invalid format. Expected Structure (subdomain.domain.com)"),
    mail_port: z.string()
        .min(1, "email_account.validation.smtp_port_required")
        .regex(/^\d+$/, "Only Numeric Values Allowed. No Alphabetic, Special Characters, or Spaces.")
        .max(5, "SMTP port max 5 digits")
        .refine((val) => Number(val) >= 1 && Number(val) <= 65535, "Valid Port Range 1 - 65535"),
    smtp_encryption: z.boolean(), // SSL/TLS
    status: z.boolean().default(true), // UI toggle, map to active/inactive
}).superRefine((data, ctx) => {
    if (!data.use_same_login) {
        if (data.mail_username.trim() === "") {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "email_account.validation.smtp_username_required",
                path: ["mail_username"],
            });
        }
        if (data.mail_password.trim() === "") {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "email_account.validation.smtp_password_required",
                path: ["mail_password"],
            });
        }
    }
})

type FormValues = z.infer<typeof formSchema>

interface ConnectIMAPSMTPProps {
    accounts: EmailSettingsPayload[]
    open: boolean
    setOpen: (open: boolean) => void
    setViewOpen: (open: boolean) => void
    viewOpen: boolean
    setConnecting: (loading: boolean) => void
    setDisconnecting: (loading: boolean) => void
    refreshData: () => void
}

export const ConnectIMAPSMTP = ({
    accounts,
    open,
    setOpen,
    setViewOpen,
    viewOpen,
    setConnecting,
    setDisconnecting,
    refreshData
}: ConnectIMAPSMTPProps) => {
    const [selectedAccount, setSelectedAccount] = useState<EmailSettingsPayload | null>(null)
    const [openDelete, setOpenDelete] = useState(false)
    const [isSaving, setIsSaving] = useState(false)
    const [isTesting, setIsTesting] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)
    const [showImapPassword, setShowImapPassword] = useState(false)
    const [showSmtpPassword, setShowSmtpPassword] = useState(false)

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema) as any,
        mode: "onBlur",
        defaultValues: {
            imap_username: "",
            imap_password: "",
            use_same_login: true,
            mail_username: "",
            mail_password: "",
            mail_from_name_first: "",
            mail_from_name_last: "",
            email: "",
            imap_host: "",
            imap_port: "993",
            imap_encryption: true,
            mail_host: "",
            mail_port: "587",
            smtp_encryption: true,
            status: true,
        },
    })

    const useSameLogin = form.watch("use_same_login")
    const imapEncryption = form.watch("imap_encryption")
    const smtpEncryption = form.watch("smtp_encryption")

    // IMAP Port Auto-suggest
    useEffect(() => {
        form.setValue("imap_port", imapEncryption ? "993" : "143")
    }, [imapEncryption, form])

    // SMTP Port Auto-suggest
    useEffect(() => {
        form.setValue("mail_port", smtpEncryption ? "587" : "25")
    }, [smtpEncryption, form])

    const onSubmit = async (values: FormValues) => {
        setConnecting(true)
        setIsSaving(true)
        try {
            const payload: EmailSettingsPayload = {
                ...values,
                provider: "custom",
                mail_mailer: "smtp",
                mail_from_name: `${values.mail_from_name_first} ${values.mail_from_name_last}`,
                mail_from_address: values.email,
                imap_encryption: values.imap_encryption ? "ssl" : "none",
                smtp_encryption: values.smtp_encryption,
                mail_encryption: values.smtp_encryption ? "tls" : "none",
                mail_username: values.use_same_login ? values.imap_username : values.mail_username,
                mail_password: values.use_same_login ? values.imap_password : values.mail_password,
                status: values.status ? "active" : "inactive",
            }

            if (selectedAccount?.id) {
                await updateEmailSettings(selectedAccount.id, payload)
            } else {
                await saveEmailSettings(payload)
            }

            toast.success(
                selectedAccount?.id
                    ? t("email_account.toast_update_success")
                    : t("email_account.toast_connect_success"),
                { duration: 3000 }
            )

            setOpen(false)
            refreshData()
        } catch (error: any) {
            const errorMessage = error?.response?.data?.message || t("email_account.toast_save_failed")
            toast.error(errorMessage, { duration: 3000 })
        } finally {
            setConnecting(false)
            setIsSaving(false)
        }
    }

    const handleTestMailById = async (account: EmailSettingsPayload) => {
        setIsTesting(true)
        const loadingToast = toast.loading(t("email_account.sending_test_email") || "Sending test email...")
        try {
            // Only pass the ID, backend will fetch details from DB
            const response = await testEmailConnection({ id: account.id! })

            toast.dismiss(loadingToast)

            if (response.success) {
                toast.success(
                    response.message || t("email_account.test_email_success"),
                    { duration: 3000 }
                )
            } else {
                toast.error(
                    response.message || t("email_account.test_email_failed"),
                    { duration: 3000 }
                )
            }
        } catch (error: any) {
            toast.dismiss(loadingToast)
            toast.error(
                error?.response?.data?.message || t("email_account.test_email_failed"),
                { duration: 3000 }
            )
        } finally {
            setIsTesting(false)
        }
    }

    const handleDelete = async () => {
        if (!selectedAccount?.id) return
        setDisconnecting(true)
        setIsDeleting(true)
        try {
            await deleteEmailSettings(selectedAccount.id)
            setOpenDelete(false)
            toast.success(
                t("email_account.toast_delete_success"),
                { duration: 3000 }
            )
            refreshData()
            if (accounts.length <= 1) {
                setViewOpen(false)
            }
        } catch {
            toast.error(
                t("email_account.toast_delete_failed"),
                { duration: 3000 }
            )
        } finally {
            setDisconnecting(false)
            setIsDeleting(false)
        }
    }

    const openAddAccount = () => {
        setSelectedAccount(null)
        form.reset({
            imap_username: "",
            imap_password: "",
            use_same_login: true,
            mail_username: "",
            mail_password: "",
            mail_from_name_first: "",
            mail_from_name_last: "",
            email: "",
            imap_host: "",
            imap_port: "993",
            imap_encryption: true,
            mail_host: "",
            mail_port: "587",
            smtp_encryption: true,
            status: true,
        })
        setOpen(true)
    }

    const openEditAccount = (account: EmailSettingsPayload) => {
        setSelectedAccount(account)
        const names = (account.mail_from_name as string)?.split(" ") || ["", ""]
        const isEncrypted = (val: string | boolean | undefined | null) =>
            val === "ssl" || val === "tls" || val === true || val === "true"

        form.reset({
            ...(account as unknown as FormValues),
            mail_from_name_first: names[0] as string,
            mail_from_name_last: (names[1] || "") as string,
            email: (account.email || account.mail_from_address) as string,
            imap_encryption: isEncrypted(account.imap_encryption),
            smtp_encryption: isEncrypted(account.smtp_encryption) || account.mail_port === "587",
            imap_port: account.imap_port?.toString() || "993",
            mail_port: account.mail_port?.toString() || "587",
            use_same_login: account.use_same_login === true || (account.use_same_login as any) === "true",
            status: account.status !== "inactive",
        })
        setOpen(true)
    }

    const { t } = useTranslation();

    function TranslatedFormMessage({ message }: { message?: string }) {
        const { t } = useTranslation()
        if (!message) return null
        return (
            <p className='text-destructive flex items-start gap-1 text-xs'>
                <AlertCircle className='h-4 w-4' />
                {t(message)}
            </p>
        )
    }


    return (
        <>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="sm:max-w-[800px] lg:max-w-[900px] max-h-[90vh] overflow-y-auto bg-white">
                    <DialogHeader>
                        <DialogTitle className="!text-xl">
                            {selectedAccount
                                ? t("email_account.edit_account")
                                : t("email_account.connect_new_account")}
                        </DialogTitle>
                    </DialogHeader>

                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 py-4">

                            {/* 1. IMAP Login Details */}
                            <div className="space-y-4">
                                <h3 className="text-lg font-semibold border-b pb-2">
                                    {t("email_account.imap_login_details")}
                                </h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <FormField
                                        name="imap_username"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t("email_account.imap_username")}<span className="text-red-500">*</span></FormLabel>
                                                <FormControl>
                                                    <Input placeholder="user@domain.com" {...field} />
                                                </FormControl>
                                                <TranslatedFormMessage
                                                    message={form.formState.errors.imap_username?.message}
                                                />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        name="imap_password"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t("email_account.imap_password")}<span className="text-red-500">*</span></FormLabel>
                                                <FormControl>
                                                    <div className="relative">
                                                        <Input
                                                            type={showImapPassword ? "text" : "password"}
                                                            placeholder="********"
                                                            {...field}
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowImapPassword(!showImapPassword)}
                                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                                                        >
                                                            {showImapPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                                        </button>
                                                    </div>
                                                </FormControl>
                                                <TranslatedFormMessage
                                                    message={form.formState.errors.imap_password?.message}
                                                />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                <FormField
                                    name="use_same_login"
                                    render={({ field }) => (
                                        <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4 border rounded-md">
                                            <FormControl>
                                                <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                            </FormControl>
                                            <div className="space-y-1 leading-none">
                                                <FormLabel>{t("email_account.use_same_login")}</FormLabel>
                                                <p className="text-sm text-muted-foreground">
                                                    {t("email_account.use_same_login_help")}
                                                </p>
                                            </div>
                                        </FormItem>
                                    )}
                                />
                            </div>

                            {/* 2. SMTP Login Details */}
                            {!useSameLogin && (
                                <div className="space-y-4">
                                    <h3 className="text-lg font-semibold border-b pb-2">
                                        {t("email_account.smtp_login_details")}
                                    </h3>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <FormField
                                            name="mail_username"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>{t("email_account.smtp_username")}<span className="text-red-500">*</span></FormLabel>
                                                    <FormControl>
                                                        <Input placeholder="user@domain.com" {...field} />
                                                    </FormControl>
                                                    <TranslatedFormMessage
                                                        message={form.formState.errors.mail_username?.message}
                                                    />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            name="mail_password"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>{t("email_account.smtp_password")}<span className="text-red-500">*</span></FormLabel>
                                                    <FormControl>
                                                        <div className="relative">
                                                            <Input
                                                                type={showSmtpPassword ? "text" : "password"}
                                                                placeholder="********"
                                                                {...field}
                                                            />
                                                            <button
                                                                type="button"
                                                                onClick={() => setShowSmtpPassword(!showSmtpPassword)}
                                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                                                            >
                                                                {showSmtpPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                                            </button>
                                                        </div>
                                                    </FormControl>
                                                    <TranslatedFormMessage
                                                        message={form.formState.errors.mail_password?.message}
                                                    />
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                </div>
                            )}

                            {/* 3. Connect Your Email */}
                            <div className="space-y-4">
                                <h3 className="text-lg font-semibold border-b pb-2">
                                    {t("email_account.connect_email")}
                                </h3>

                                <div className="space-y-3">
                                    <h4 className="font-medium text-sm text-muted-foreground">
                                        {t("email_account.sender_information")}
                                    </h4>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <FormField
                                            name="mail_from_name_first"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>{t("email_account.first_name")}<span className="text-red-500">*</span></FormLabel>
                                                    <FormControl>
                                                        <Input placeholder={t("email_account.first_name")} {...field} />
                                                    </FormControl>
                                                    <TranslatedFormMessage
                                                        message={form.formState.errors.mail_from_name_first?.message}
                                                    />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            name="mail_from_name_last"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>{t("email_account.last_name")}<span className="text-red-500">*</span></FormLabel>
                                                    <FormControl>
                                                        <Input placeholder={t("email_account.last_name")} {...field} />
                                                    </FormControl>
                                                    <TranslatedFormMessage
                                                        message={form.formState.errors.mail_from_name_last?.message}
                                                    />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            name="email"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>{t("email_account.sender_email")}<span className="text-red-500">*</span></FormLabel>
                                                    <FormControl>
                                                        <Input type="email" placeholder="support@domain.com" {...field} />
                                                    </FormControl>
                                                    <TranslatedFormMessage
                                                        message={form.formState.errors.email?.message}
                                                    />
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                </div>

                                {/* Incoming Server */}
                                <div className="space-y-3">
                                    <h4 className="font-medium text-sm text-muted-foreground">
                                        {t("email_account.incoming_server")}
                                    </h4>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <FormField
                                            name="imap_host"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>{t("email_account.imap_host")}<span className="text-red-500">*</span></FormLabel>
                                                    <FormControl>
                                                        <Input placeholder="imap.gmail.com" {...field} />
                                                    </FormControl>
                                                    <TranslatedFormMessage
                                                        message={form.formState.errors.imap_host?.message}
                                                    />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            name="imap_port"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>{t("email_account.imap_port")}</FormLabel>
                                                    <FormControl>
                                                        <Input type="number" {...field} />
                                                    </FormControl>
                                                    <TranslatedFormMessage
                                                        message={form.formState.errors.imap_port?.message}
                                                    />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            name="imap_encryption"
                                            render={({ field }) => (
                                                <FormItem className="flex flex-row items-center space-x-0 space-y-0 pt-8">
                                                    <FormControl>
                                                        <Checkbox id="imap_encryption" checked={field.value} onCheckedChange={field.onChange} />
                                                    </FormControl>
                                                    <FormLabel htmlFor="imap_encryption" className="cursor-pointer">{t("email_account.enable_tls")}</FormLabel>
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                </div>

                                {/* Outgoing Server */}
                                <div className="space-y-3">
                                    <h4 className="font-medium text-sm text-muted-foreground">
                                        {t("email_account.outgoing_server")}
                                    </h4>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <FormField
                                            name="mail_host"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>{t("email_account.smtp_host")}<span className="text-red-500">*</span></FormLabel>
                                                    <FormControl>
                                                        <Input placeholder="smtp.gmail.com" {...field} />
                                                    </FormControl>
                                                    <TranslatedFormMessage
                                                        message={form.formState.errors.mail_host?.message}
                                                    />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            name="mail_port"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>{t("email_account.smtp_port")}</FormLabel>
                                                    <FormControl>
                                                        <Input type="number" {...field} />
                                                    </FormControl>
                                                    <TranslatedFormMessage
                                                        message={form.formState.errors.mail_port?.message}
                                                    />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            name="smtp_encryption"
                                            render={({ field }) => (
                                                <FormItem className="flex flex-row items-center space-x-0 space-y-0 pt-8">
                                                    <FormControl>
                                                        <Checkbox id="smtp_encryption" checked={field.value} onCheckedChange={field.onChange} />
                                                    </FormControl>
                                                    <FormLabel htmlFor="smtp_encryption" className="cursor-pointer">{t("email_account.enable_tls")}</FormLabel>
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                </div>
                            </div>

                            <FormField
                                name="status"
                                render={({ field }) => (
                                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4 border rounded-md bg-muted/20">
                                        <FormControl>
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        </FormControl>
                                        <div className="space-y-1 leading-none">
                                            <FormLabel>{t("email_account.enable_account")}</FormLabel>
                                            <p className="text-sm text-muted-foreground">
                                                {t("email_account.enable_account_help")}
                                            </p>
                                        </div>
                                    </FormItem>
                                )}
                            />

                            <DialogFooter>
                                <Button
                                    type="submit"
                                    className="w-full"
                                    disabled={isSaving}
                                >
                                    {isSaving
                                        ? selectedAccount
                                            ? t("common.updating")
                                            : t("common.saving")
                                        : selectedAccount
                                            ? t("email_account.update_account")
                                            : t("email_account.connect_email_account")}
                                </Button>
                            </DialogFooter>

                        </form>
                    </Form>
                </DialogContent>
            </Dialog>

            {/* View Accounts List */}
            {/* View Accounts List */}
            <Dialog open={viewOpen} onOpenChange={setViewOpen}>
                <DialogContent className="sm:max-w-[700px] max-h-[80vh] flex flex-col bg-white">
                    <DialogHeader className="flex flex-row items-center justify-between pr-8">
                        <DialogTitle>
                            {t("email_account.connected_accounts")}
                        </DialogTitle>

                        <Button
                            variant="default"
                            size="sm"
                            onClick={openAddAccount}
                            disabled={isSaving || isDeleting}
                            className="bg-blue-600 hover:bg-blue-700"
                        >
                            <Edit className="h-4 w-4 mr-2" />
                            {t("email_account.add_new_account")}
                        </Button>
                    </DialogHeader>

                    <div className="flex-1 overflow-y-auto space-y-3 mt-4 pr-1">
                        {accounts.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                {t("email_account.no_accounts")}
                            </div>
                        ) : (
                            accounts.map((account) => (
                                <div
                                    key={account.id}
                                    className="border rounded-lg p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                                >
                                    <div className="flex items-center space-x-4">
                                        <div className="bg-blue-100 p-2 rounded-full">
                                            <CheckCircle2 className="h-6 w-6 text-blue-600" />
                                        </div>

                                        <div>
                                            <div className="flex items-center space-x-2">
                                                <p className="font-semibold text-sm">
                                                    {account.email || account.mail_from_address}
                                                </p>

                                                <span
                                                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium uppercase ${account.status === "inactive"
                                                        ? "bg-red-100 text-red-600"
                                                        : "bg-green-100 text-green-600"
                                                        }`}
                                                >
                                                    {account.status === "inactive"
                                                        ? t("email_account.disabled")
                                                        : t("email_account.enabled")}
                                                </span>
                                            </div>

                                            <p className="text-xs text-muted-foreground">
                                                {account.mail_from_name} • {account.mail_host}:{account.mail_port}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleTestMailById(account)}
                                            disabled={isSaving || isDeleting || isTesting}
                                            className="text-blue-600 hover:text-blue-700 border-blue-600 hover:bg-blue-50 text-xs"
                                        >
                                            <Mail className="h-4 w-4 mr-2" />
                                            Send Test Mail
                                        </Button>

                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => openEditAccount(account)}
                                            disabled={isSaving || isDeleting || isTesting}
                                            className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                        >
                                            <Edit className="h-4 w-4" />
                                        </Button>

                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => {
                                                setSelectedAccount(account)
                                                setOpenDelete(true)
                                            }}
                                            disabled={isSaving || isDeleting || isTesting}
                                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            <DeleteConfirmDialog
                open={openDelete}
                onOpenChange={setOpenDelete}
                onConfirm={handleDelete}
                loading={isDeleting}
            />
        </>
    )
}
