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
  createGrammarProvider,
  deleteGrammarProvider,
  getGrammarProvider,
} from "@/api/openai";
import { DeleteOpenAIDetails } from "./DeleteOpenAIDetails";
import { useIntegration } from "./IntegrationContext";
import { useConnectionStatusStore } from "@/stores/connectionStatus";

const formSchema = z.object({
  key: z.string().min(1, "API Key is required"),
  value: z.string().min(1, "Value is required"),   
  provider: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const fieldLabels: any = {
  key: "OpenAI API Key",
  value: "Value",
};

type Config = {
  provider: string;
  key: string;
  value: string;
};

function pickConfig(obj: Record<string, any>): Config {
  return {
    provider: obj.provider,
    key: obj.key,
    value: obj.value,
  };
}

function maskValue(value: string, visibleChars = 4) {
  if (!value) return "";
  const strValue = value.toString();
  const length = strValue.length;
  if (length <= visibleChars) return "*".repeat(length);
  const visiblePart = strValue.slice(0, visibleChars);
  const maskedPart = "*".repeat(length - visibleChars);
  return visiblePart + maskedPart;
}

interface ConnectOpenAIProps {
  configData?: FormValues | null;
  open: boolean;
  setOpen: (val: boolean) => void;
  openView: boolean;
  setViewOpen: (val: boolean) => void;
  setConnecting: (val: boolean) => void;
  setDisconnecting: (val: boolean) => void;
}

export const ConnectOpenAI = ({
  configData,
  open,
  setOpen,
  setViewOpen,
  openView,
  setConnecting,
  setDisconnecting,
}: ConnectOpenAIProps) => {
  const [savedConfig, setSavedConfig] = useState<FormValues | null>(null);
  const [openDelete, setOpenDelete] = useState(false);

  const { setOpenAIConnected, geminiConnected } = useIntegration();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      key: "",
      value: "",
      provider: "OpenAI",
    },
  });

  const onSubmit = async (values: FormValues) => {
    setSavedConfig(values);
    setConnecting(true);
    try {
      await createGrammarProvider(values as any);
      form.reset();
      toast.success("OpenAI config saved!", { duration: 3000 });
      setOpen(false);
      setViewOpen(true);
      setOpenAIConnected(true);
      useConnectionStatusStore.getState().setOpenAIConnectionStatus(true);
    } catch {
      toast.error("Failed to save OpenAI config", { duration: 3000 });
    } finally {
      setConnecting(false);
    }
  };

  const handleDelete = async () => {
    setDisconnecting(true);
    try {
      await deleteGrammarProvider({ provider: "OpenAI" });
      setSavedConfig(null);
      setViewOpen(false);
      toast.error("OpenAI config deleted!", { duration: 3000 });
      setOpenAIConnected(false);
      useConnectionStatusStore.getState().setOpenAIConnectionStatus(false);
    } catch {
      toast.error("Failed to delete OpenAI config", { duration: 3000 });
    } finally {
      setDisconnecting(false);
    }
  };

  useEffect(() => {
    if (configData) {
      setSavedConfig(configData);
      form.reset(configData);
      setOpenAIConnected(true);
      useConnectionStatusStore.getState().setOpenAIConnectionStatus(true);
    } else {
      (async () => {
        try {
          const res = await getGrammarProvider("OpenAI");
          if (res) {
            const data = pickConfig(res);
            setSavedConfig(data);
            form.reset(data);
            setOpenAIConnected(true);
            useConnectionStatusStore.getState().setOpenAIConnectionStatus(true);
          }
        } catch {
          // ignore if not configured
        }
      })();
    }
  }, [configData, form, setOpenAIConnected]);

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Connect OpenAI</DialogTitle>
          </DialogHeader>

          {geminiConnected ? (
            <p className="text-red-500 text-sm">
              Gemini is already connected. Disconnect it first to enable OpenAI.
            </p>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                <input type="hidden" name="provider" value="OpenAI" />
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
                            type={name.includes("key") ? "password" : "text"}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ))}
                <DialogFooter>
                  <Button type="submit" disabled={form.formState.isSubmitting || geminiConnected}>
                    {form.formState.isSubmitting ? "Saving..." : "Save Configuration"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={openView} onOpenChange={setViewOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>OpenAI Configuration</DialogTitle>
          </DialogHeader>

          {savedConfig && (
            <div className="space-y-4">
              {(Object.entries(savedConfig) as [keyof FormValues, string][]).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between border p-2 rounded-md">
                  <div>
                    <p className="text-sm font-medium">{fieldLabels[key]}</p>
                    <p className="text-xs text-gray-500 truncate max-w-[300px]">
                      {key.includes("key") ? maskValue(value) : value}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <DialogFooter className="flex justify-between">
            <Button
              variant="destructive"
              onClick={() => {
                setViewOpen(false);
                if (savedConfig) {
                  form.reset(savedConfig);
                }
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

      <DeleteOpenAIDetails open={openDelete} onOpenChange={setOpenDelete} onConfirm={handleDelete} />
    </>
  );
};
