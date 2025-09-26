import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Edit } from "lucide-react";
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
    getGrammarProvider,
} from "@/api/openai";
// import { DeleteOpenAIDetails } from "../dialogs/DeleteOpenAIDetails"

// ✅ Schema validation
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
  // setDisconnecting,
}: ConnectOpenAIProps) => {
  const [savedConfig, setSavedConfig] = useState<FormValues | null>(null);
  // const [openDelete, setOpenDelete] = useState(false);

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
      const response = await createGrammarProvider(values as any);
      console.log(response);
      form.reset();
      toast.success("OpenAI config saved!", { duration: 3000 });
      setOpen(false);
      setViewOpen(true);
    } catch (error) {
      toast.error("Failed to save OpenAI config", { duration: 3000 });
    } finally {
      setConnecting(false);
    }
  };

  // const handleDelete = async () => {
  //   setDisconnecting(true);
  //   try {
  //     const response = await deleteOpenAIDetails();
  //     console.log(response);
  //     setSavedConfig(null);
  //     setViewOpen(false);
  //     toast.error("OpenAI config deleted!", { duration: 3000 });
  //   } catch (error) {
  //     toast.error("Failed to delete OpenAI config", { duration: 3000 });
  //   } finally {
  //     setDisconnecting(false);
  //   }
  // };

  // const handleCopy = (label: string, value: string) => {
  //   navigator.clipboard.writeText(value);
  //   toast.info(`${label} copied to clipboard!`, { duration: 3000 });
  // };

  useEffect(() => {
    if (configData) {
      setSavedConfig(configData);
      form.reset(configData);
    } else {
      // Optionally fetch from API if not passed as prop
      (async () => {
        try {
          const data = await getGrammarProvider("OpenAI");
          if (data) {
            setSavedConfig(data);
            form.reset(data);
          }
        } catch (err) {
          console.error("Failed to fetch OpenAI details", err);
        }
      })();
    }
  }, [configData, form]);

  return (
    <>
      {/* 🔹 Setup Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle> OpenAI</DialogTitle>
          </DialogHeader>
            
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-4 py-4"
            >
                <input type="hidden" name="provider" value="openAi"/>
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
                          type={name.includes("KEY") ? "password" : "text"}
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
                  disabled={form.formState.isSubmitting}
                >
                  {form.formState.isSubmitting
                    ? "Saving..."
                    : "Save Configuration"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* 🔹 View/Edit/Delete Dialog */}
      <Dialog open={openView} onOpenChange={setViewOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>OpenAI Configuration</DialogTitle>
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
                        {key.includes("KEY") ? "••••••••" : value}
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
                      <Button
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
                      </Button>
                    </div>
                  </div>
                )
              )}
            </div>
          )}

          {/* <DialogFooter className="flex justify-between">
            <Button
              variant="destructive"
              onClick={() => setOpenDelete(true)}
              className="flex items-center gap-2"
            >
              <Trash2 className="h-4 w-4" /> Delete Config
            </Button>
          </DialogFooter> */}
        </DialogContent>
      </Dialog>

      {/* <DeleteOpenAIDetails
        open={openDelete}
        onOpenChange={setOpenDelete}
        onConfirm={handleDelete}
      /> */}
    </>
  );
};
