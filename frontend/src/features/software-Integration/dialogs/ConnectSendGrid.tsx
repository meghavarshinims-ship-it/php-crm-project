import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Edit, Trash2 } from "lucide-react";
import { toast } from "sonner";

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
import { createSendGridDetails, deleteSendGridDetails } from "@/api/sendgrid";
import { DeleteTwilioDetails as DeleteSendGridDetails } from "./DeleteTwilioDetails";
import { useConnectionStatusStore } from "@/stores/connectionStatus";
import { useTranslation } from "react-i18next";

export const ConnectSendGrid = ({
  configData,
  open,
  setOpen,
  setViewOpen,
  openView,
  setConnecting,
  setDisconnecting,
}: any) => {
  const { t } = useTranslation();
  const [savedConfig, setSavedConfig] = useState<FormValues | null>(null);
  const [openDelete, setOpenDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ✅ Validation Schema
  const formSchema = z.object({
    MAIL_USERNAME: z.string().min(1, t('software_integration.sendgrid.username_required')),
    MAIL_PASSWORD: z.string().min(1, t('software_integration.sendgrid.password_required')),
    MAIL_FROM_ADDRESS: z.string().email(t('software_integration.sendgrid.valid_email_required')),
  });

  type FormValues = z.infer<typeof formSchema>;

  const fieldLabels: Record<keyof FormValues, string> = {
    MAIL_USERNAME: t('software_integration.sendgrid.username'),
    MAIL_PASSWORD: t('software_integration.sendgrid.password'),
    MAIL_FROM_ADDRESS: t('software_integration.sendgrid.from_address'),
  };

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      MAIL_USERNAME: "",
      MAIL_PASSWORD: "",
      MAIL_FROM_ADDRESS: "",
    },
  });

  const onSubmit = async (values: FormValues) => {
    // ✅ Add backend-required constants
    const finalValues = {
      ...values,
      MAIL_MAILER: "smtp",
      MAIL_HOST: "",
      MAIL_PORT: 587,
    };

    console.log("Submitting SendGrid Config:", finalValues);

    setConnecting(true);
    setIsSubmitting(true);
    try {
      await createSendGridDetails(finalValues);
      toast.success(t('software_integration.sendgrid.config_saved'), { duration: 3000 });
      setOpen(false);
      setViewOpen(true);
      setSavedConfig(values);
      useConnectionStatusStore.getState().setSendGridConnectionStatus(true);
    } catch (error) {
      toast.error(t('software_integration.sendgrid.config_save_failed'), { duration: 3000 });
    } finally {
      setConnecting(false);
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setDisconnecting(true);
    setIsDeleting(true);
    try {
      await deleteSendGridDetails();
      setSavedConfig(null);
      setViewOpen(false);
      setOpenDelete(false);
      toast.error(t('software_integration.sendgrid.config_deleted'), { duration: 3000 });
      useConnectionStatusStore.getState().setSendGridConnectionStatus(false);
    } catch {
      toast.error(t('software_integration.sendgrid.delete_failed'), { duration: 3000 });
    } finally {
      setDisconnecting(false);
      setIsDeleting(false);
    }
  };

  useEffect(() => {
    if (configData) setSavedConfig(configData);
  }, [configData]);

  useEffect(() => {
    if (savedConfig) form.reset(savedConfig);
  }, [savedConfig, form]);

  function maskValue(value: string) {
    return value?.slice(0, 3) + "********";
  }

  return (
    <>
      {/* Add / Edit Config */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>{t('software_integration.sendgrid.connect_title')}</DialogTitle>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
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
                          placeholder={t(`software_integration.sendgrid.enter_${name.toLowerCase().replace('mail_', '')}`)}
                          type={name.includes("PASSWORD") ? "password" : "text"}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}

              <DialogFooter>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? t('software_integration.common.saving') : t('software_integration.sendgrid.save_configuration')}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* View Config */}
      <Dialog open={openView} onOpenChange={setViewOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>{t('software_integration.sendgrid.configuration_title')}</DialogTitle>
          </DialogHeader>

          {savedConfig && (
            <div className="space-y-3 mt-3">
              {Object.entries(savedConfig)
                //  hide MAIL_MAILER, MAIL_HOST, MAIL_PORT
                .filter(([key]) => !["MAIL_MAILER", "MAIL_HOST", "MAIL_PORT"].includes(key))
                .map(([key, value]) => (
                  <div key={key} className="flex justify-between border p-2 rounded-md">
                    <p className="text-sm font-medium">
                      {fieldLabels[key as keyof FormValues] || key}
                    </p>
                    <p className="text-xs text-gray-500">
                      {maskValue(value?.toString() || "")}
                    </p>
                  </div>
                ))}
            </div>
          )}

          <DialogFooter className="flex justify-between mt-4">
            <Button
              className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]"
              onClick={() => {
                setViewOpen(false);
                setOpen(true);
              }}
            >
              <Edit className="h-4 w-4 mr-2" /> {t('software_integration.common.edit')} {t('software_integration.common.config')}
            </Button>
            <Button variant="destructive" onClick={() => setOpenDelete(true)}>
              <Trash2 className="h-4 w-4 mr-2" /> {t('software_integration.common.delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>


      {/* 🗑️ Confirm Delete */}
      <DeleteSendGridDetails
        open={openDelete}
        onOpenChange={setOpenDelete}
        onConfirm={handleDelete}
        loading={isDeleting}
      />
    </>
  );
};
