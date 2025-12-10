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

import {
  createGeminiProvider,
  deleteGeminiProvider,
  getGeminiProvider,
} from "@/api/gemini";
import { DeleteGeminiDetails } from "./DeleteGeminiDetails";
import { useIntegration } from "./IntegrationContext"; // ✅ context import
import { useTranslation } from "react-i18next";

interface FormValues {
  key: string;
  value: string;
  provider?: string;
}

interface ConnectGeminiProps {
  configData?: FormValues | null;
  open: boolean;
  setOpen: (val: boolean) => void;
  openView: boolean;
  setViewOpen: (val: boolean) => void;
  setConnecting: (val: boolean) => void;
  setDisconnecting: (val: boolean) => void;
}

// type Config = {
//   provider: string;
//   key: string;
//   value: string;
// };

function pickConfig(obj: Record<string, any>): any {
  if(!obj) return null;
  return {
    provider: obj.provider,
    key: obj.key,
    value: obj.value,
  };
}

// ✅ helper to mask keys
function maskValue(value: string, visibleChars = 4) {
  if (!value) return "";
  const strValue = value.toString();
  const length = strValue.length;
  if (length <= visibleChars) return "*".repeat(length);
  const visiblePart = strValue.slice(0, visibleChars);
  const maskedPart = "*".repeat(length - visibleChars);
  return visiblePart + maskedPart;
}

export const ConnectGemini = ({
  configData,
  open,
  setOpen,
  setViewOpen,
  openView,
  setConnecting,
  setDisconnecting,
}: ConnectGeminiProps) => {
  const { t } = useTranslation();
  const [savedConfig, setSavedConfig] = useState<FormValues | null>(null);
  const [openDelete, setOpenDelete] = useState(false);

  // ✅ Schema validation
  const formSchema = z.object({
    key: z.string().min(1, t('software_integration.gemini.api_key_required')),
    value: z.string().min(1, t('software_integration.common.value_required')),
    provider: z.string().optional(),
  });

  const fieldLabels: any = {
    key: t('software_integration.gemini.api_key'),
    value: t('software_integration.common.value'),
  };

  // ✅ get integration states
  const { openAIConnected, setGeminiConnected } =
    useIntegration();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      key: "",
      value: "",
      provider: "Gemini",
    },
  });

  const onSubmit = async (values: FormValues) => {
    setSavedConfig(values);
    setConnecting(true);
    try {
      const response = await createGeminiProvider(values as any);
      console.log(response);
      form.reset();
      toast.success(t('software_integration.gemini.config_saved'), { duration: 3000 });

      setGeminiConnected(true); // ✅ update context

      setOpen(false);
      setViewOpen(true);
    } catch (error) {
      toast.error(t('software_integration.gemini.config_save_failed'), { duration: 3000 });
    } finally {
      setConnecting(false);
    }
  };

  const handleDelete = async () => {
    setDisconnecting(true);
    try {
      const response = await deleteGeminiProvider({ provider: "Gemini" });
      console.log(response);
      setSavedConfig(null);
      setViewOpen(false);
      toast.error(t('software_integration.gemini.config_deleted'), { duration: 3000 });

      setGeminiConnected(false); // ✅ update context
    } catch (error) {
      toast.error(t('software_integration.gemini.delete_failed'), { duration: 3000 });
    } finally {
      setDisconnecting(false);
    }
  };

  useEffect(() => {
    if (configData) {
      setSavedConfig(configData);
      form.reset(configData);
    } else {
      (async () => {
        try {
          const res = await getGeminiProvider("Gemini");
          const data = pickConfig(res);
          if (data) {
            setSavedConfig(data);
            form.reset(data);
            setGeminiConnected(true); // ✅ if config exists, mark as connected
          }
        } catch (err) {
          console.error("Failed to fetch Gemini details", err);
        }
      })();
    }
  }, [configData, form, setGeminiConnected]);

  return (
    <>
      {/* 🔹 Setup Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>{t('software_integration.gemini.connect_title')}</DialogTitle>
          </DialogHeader>
        {openAIConnected  ? (
            <p className="text-red-500 text-sm">
              {t('software_integration.gemini.openai_connected_warning')}
            </p>
          ) : (
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-4 py-4"
            >
              <input type="hidden" name="provider" value="Gemini" />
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
                          placeholder={t(`software_integration.gemini.enter_${name.toLowerCase()}`)}
                          {...field}
                          type={name.includes("key") ? "password" : "text"}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}

              <DialogFooter>
                <Button
                  type="submit"
                  disabled={form.formState.isSubmitting || openAIConnected} // ✅ disable if OpenAI is connected
                >
                  {form.formState.isSubmitting
                    ? t('software_integration.common.saving')
                    : openAIConnected
                    ? t('software_integration.gemini.disabled_openai_connected')
                    : t('software_integration.gemini.save_configuration')}
                </Button>
              </DialogFooter>
            </form>
          </Form>
           )}
        </DialogContent>
      </Dialog>

      {/* 🔹 View/Edit/Delete Dialog */}
      <Dialog open={openView} onOpenChange={setViewOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>{t('software_integration.gemini.configuration_title')}</DialogTitle>
          </DialogHeader>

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
                        {key.includes("key") ? maskValue(value) : value}
                      </p>
                    </div>
                  </div>
                )
              )}
            </div>
          )}

          <DialogFooter className="flex justify-between">
            {/* ✅ Prefill form on edit */}
            <Button
              variant="destructive"
              onClick={() => {
                setViewOpen(false);
                if (savedConfig) {
                  form.reset(savedConfig);
                }
                setOpen(true);
              }}
              disabled={openAIConnected} // ✅ disable edit if OpenAI connected
              className="flex items-center gap-2 bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]"
            >
              <Edit className="h-4 w-4" /> {t('software_integration.common.edit')} {t('software_integration.common.config')}
            </Button>

            <Button
              variant="destructive"
              onClick={() => setOpenDelete(true)}
              className="flex items-center gap-2"
            >
              <Trash2 className="h-4 w-4" /> {t('software_integration.common.delete')} {t('software_integration.common.config')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 🔹 Delete Confirmation */}
      <DeleteGeminiDetails
        open={openDelete}
        onOpenChange={setOpenDelete}
        onConfirm={handleDelete}
      />
    </>
  );
};
