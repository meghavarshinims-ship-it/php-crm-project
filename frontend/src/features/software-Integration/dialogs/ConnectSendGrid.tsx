import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Edit, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { createSendGridDetails, deleteSendGridDetails } from "@/api/sendgrid";
import { DeleteTwilioDetails as DeleteSendGridDetails } from "./DeleteTwilioDetails"; // ✅ reuse same confirm dialog
import { useConnectionStatusStore } from "@/stores/connectionStatus";

// ✅ Validation Schema
const formSchema = z.object({
  MAIL_MAILER: z.string().min(1, "Mailer is required"),
  MAIL_HOST: z.string().min(1, "Host is required"),
  MAIL_PORT: z.coerce.number().min(1, "Port is required"),
  MAIL_USERNAME: z.string().min(1, "Username is required"),
  MAIL_PASSWORD: z.string().min(1, "Password is required"),
  MAIL_FROM_ADDRESS: z.string().email("Enter valid From email"),
});

type FormValues = z.infer<typeof formSchema>;

const fieldLabels: Record<keyof FormValues, string> = {
  MAIL_MAILER: "Mailer",
  MAIL_HOST: "Host",
  MAIL_PORT: "Port",
  MAIL_USERNAME: "Username",
  MAIL_PASSWORD: "Password",
  MAIL_FROM_ADDRESS: "From Address",
};

export const ConnectSendGrid = ({ configData, open, setOpen, setViewOpen, openView, setConnecting, setDisconnecting }: any) => {
  const [savedConfig, setSavedConfig] = useState<FormValues | null>(null);
  const [openDelete, setOpenDelete] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      MAIL_MAILER: "smtp",
      MAIL_HOST: "",
      MAIL_PORT: 587,
      MAIL_USERNAME: "",
      MAIL_PASSWORD: "",
      MAIL_FROM_ADDRESS: "",
    },
  });

  const onSubmit = async (values: FormValues) => {
    setConnecting(true);
    try {
      await createSendGridDetails(values);
      toast.success("SendGrid configuration saved!");
      setOpen(false);
      setViewOpen(true);
      setSavedConfig(values);
      useConnectionStatusStore.getState().setSendGridConnectionStatus(true);
    } catch (error) {
      toast.error("Failed to save SendGrid configuration");
    } finally {
      setConnecting(false);
    }
  };

  const handleDelete = async () => {
    setDisconnecting(true);
    try {
      await deleteSendGridDetails();
      setSavedConfig(null);
      setViewOpen(false);
      toast.error("SendGrid configuration deleted!");
      useConnectionStatusStore.getState().setSendGridConnectionStatus(false);
    } catch {
      toast.error("Failed to delete configuration");
    } finally {
      setDisconnecting(false);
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
            <DialogTitle>Connect SendGrid</DialogTitle>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              {(Object.keys(fieldLabels) as (keyof FormValues)[])
                .filter(
                  (name) =>
                    !["MAIL_MAILER", "MAIL_HOST", "MAIL_PORT"].includes(name) // 👈 hide these
                )
                .map((name) => (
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
                <Button type="submit">Save Configuration</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* View Config */}
      <Dialog open={openView} onOpenChange={setViewOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>SendGrid Configuration</DialogTitle>
          </DialogHeader>

          {savedConfig && (
            <div className="space-y-3 mt-3">
              {Object.entries(savedConfig)
                .filter(
                  ([key]) =>
                    !["MAIL_MAILER", "MAIL_HOST", "MAIL_PORT"].includes(key) // 👈 hide here too
                )
                .map(([key, value]) => (
                  <div key={key} className="flex justify-between border p-2 rounded-md">
                    <p className="text-sm font-medium">{fieldLabels[key as keyof FormValues]}</p>
                    <p className="text-xs text-gray-500">{maskValue(value?.toString() || "")}</p>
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
              <Edit className="h-4 w-4 mr-2" /> Edit Config
            </Button>
            <Button variant="destructive" onClick={() => setOpenDelete(true)}>
              <Trash2 className="h-4 w-4 mr-2" /> Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DeleteSendGridDetails open={openDelete} onOpenChange={setOpenDelete} onConfirm={handleDelete} />
    </>
  );
};
