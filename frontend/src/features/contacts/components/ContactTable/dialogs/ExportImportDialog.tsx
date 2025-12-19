import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import clearSvg from "@/assets/clearFilter.svg";
import { Trash, UploadCloud, FileIcon, FileDown, FileText } from "lucide-react";
import { downloadContacts, getContacts, uploadContacts } from "@/api/contact";
import { FormattedContact, RawContact } from "@/types/contact";
import { transformContactData } from "../table";
import { useContactStore } from "@/stores/contactStore";
import { toast } from "sonner";
import { useImportEmployees } from "@/hooks/useEmployees";
import { useTranslation } from "react-i18next";

type Props = {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  mode: "export" | "import";
  moduleName?: "employees" | "contacts";
};

const ExportImportDialog = ({ open, setOpen, mode, moduleName }: Props) => {
  const { t } = useTranslation();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);

  const isAnyThingChangedInContactDetails = useContactStore(
    (state) => state.isAnyThingChangedInContactDetails
  );
  const setIsAnyThingChangedInContactDetails = useContactStore(
    (state) => state.setIsAnyThingChangedInContactDetails
  );

  const { mutate: uploadEmployees, isPending } = useImportEmployees();

  const handleExport = async (format: "csv" | "pdf") => {
    setLoading(true);
    try {
      const blob = await downloadContacts(
        { type: format.toUpperCase() },
        { responseType: "blob" }
      );

      const mimeType =
        format === "csv" ? "text/csv;charset=utf-8;" : "application/pdf";
      const filename =
        format === "csv"
          ? t("import_export.contacts_csv")
          : t("import_export.contacts_pdf");

      const url = URL.createObjectURL(new Blob([blob], { type: mimeType }));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(
        t("import_export.export_success", {
          format: format.toUpperCase(),
        })
      );
      setOpen(false);
    } catch {
      toast.error(
        t("import_export.export_failed", {
          format: format.toUpperCase(),
        })
      );
    } finally {
      setLoading(false);
    }
  };

  const importContacts = async () => {
    if (!file) return;

    if (file.size > 25 * 1024 * 1024) {
      return toast.error(t("import_export.file_size_error"));
    }

    setLoading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      await uploadContacts(formData);
      const response = await getContacts();
      const data: FormattedContact[] = transformContactData(
        response as unknown as RawContact[]
      );
      useContactStore.setState({ contacts: data });

      toast.success(t("import_export.import_success"));
      setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails);
      setOpen(false);
      setFile(null);
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ??
          t("import_export.import_failed")
      );
    } finally {
      setLoading(false);
    }
  };

  const importEmployees = async () => {
    if (!file) return;

    if (file.size > 25 * 1024 * 1024) {
      return toast.error(t("import_export.file_size_error"));
    }

    const formData = new FormData();
    formData.append("file", file);

    uploadEmployees(formData, {
      onSuccess: () => {
        setFile(null);
        setOpen(false);
      },
    });
  };

  const downloadSampleCSV = () => {
    const link = document.createElement("a");
    link.href =
      moduleName === "employees"
        ? "/sample-employees-import.csv"
        : "/sample-contact-import.csv";
    link.download = "sample.csv";
    link.click();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md bg-white">
        <DialogClose asChild>
          <Button
            variant="ghost"
            className="absolute right-2 top-2"
            onClick={() => {
              setOpen(false);
              setFile(null);
            }}
          >
            <img src={clearSvg} alt="" className="h-4 w-4" />
          </Button>
        </DialogClose>

        <DialogHeader>
          <DialogTitle>
            {mode === "export"
              ? t("import_export.export")
              : t("import_export.import")}
          </DialogTitle>
          <DialogDescription>
            {mode === "export"
              ? t("import_export.export_description", { module: moduleName })
              : t("import_export.import_description", { module: moduleName })}
          </DialogDescription>
        </DialogHeader>

        {(isPending || loading) ? (
          <div className="text-center py-8">
            <div className="animate-spin h-6 w-6 border-b-2 mx-auto" />
            <p className="mt-2 text-sm">
              {mode === "import"
                ? t("import_export.importing")
                : t("import_export.preparing")}
            </p>
          </div>
        ) : (
          <>
            {mode === "import" && (
              <>
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    setFile(e.dataTransfer.files?.[0] ?? null);
                  }}
                  className={`flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-md cursor-pointer ${
                    isDragging ? "border-blue-400 bg-blue-50" : "border-gray-300"
                  } ${file ? "hidden" : ""}`}
                >
                  <UploadCloud />
                  <p className="font-medium">
                    {t("import_export.click_upload")}
                  </p>
                  <p className="text-xs">
                    {t("import_export.drag_drop")}
                  </p>
                  <input
                    type="file"
                    accept=".csv"
                    hidden
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  />
                </label>

                {file && (
                  <div className="flex justify-between mt-4 border p-3 rounded">
                    <div className="flex gap-2">
                      <FileIcon />
                      <div>
                        <p>{file.name}</p>
                        <p className="text-xs text-gray-500">
                          {(file.size / 1024).toFixed(0)} KB
                        </p>
                      </div>
                    </div>
                    <button onClick={() => setFile(null)}>
                      <Trash />
                    </button>
                  </div>
                )}

                <span
                  onClick={downloadSampleCSV}
                  className="text-sm text-blue-500 cursor-pointer"
                >
                  {t("import_export.sample_csv")}
                </span>
              </>
            )}

            {mode === "export" && (
              <div className="flex gap-3 mt-4">
                <Button variant="outline" onClick={() => handleExport("csv")}>
                  <FileText /> {t("import_export.export_csv")}
                </Button>
                <Button variant="outline" onClick={() => handleExport("pdf")}>
                  <FileDown /> {t("import_export.export_pdf")}
                </Button>
              </div>
            )}
          </>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            {t("common.cancel")}
          </Button>
          {mode === "import" && (
            <Button
              disabled={!file}
              onClick={() =>
                moduleName === "employees"
                  ? importEmployees()
                  : importContacts()
              }
            >
              {t("common.upload")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ExportImportDialog;
