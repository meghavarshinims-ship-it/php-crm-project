import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import clearSvg from '@/assets/clearFilter.svg'
import { Trash, UploadCloud, FileIcon, FileDown, FileText } from 'lucide-react'
import { downloadContacts, getContacts, uploadContacts } from "@/api/contact"
import { FormattedContact, RawContact } from "@/types/contact"
import { transformContactData } from "../table"
import { useContactStore } from "@/stores/contactStore"
import { toast } from "sonner"
import { useImportEmployees } from "@/hooks/useEmployees"
import { useTranslation } from "react-i18next"

type Props = {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  mode: string
  moduleName?: string
}

// Deprecated standalone export handler (kept for backward compatibility, without i18n)
export const handleExport = async (format: 'csv' | 'pdf', t: any, search?: string) => {
  try {
    const blob = await downloadContacts(
      { type: format.toUpperCase(), search },
      { responseType: "blob" }
    );
    const mimeType =
      format === "csv" ? "text/csv;charset=utf-8;" : "application/pdf";
    const filename =
      format === "csv" ? t("import_export.contacts_csv") : t("import_export.contacts_pdf");

    const url = URL.createObjectURL(new Blob([blob], { type: mimeType }));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success(
      t("import_export.export_success", { format: format.toUpperCase() }),
      { duration: 3000 }
    )
  } catch (error) {
    toast.error(
      t("import_export.export_failed", { format: format.toUpperCase() }),
      { duration: 3000 }
    )
  }
};

const ExportImportDialog = ({ open, setOpen, mode, moduleName }: Props) => {
  const fileRef = useRef<HTMLInputElement | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)
  const setIsAnyThingChangedInContactDetails = useContactStore((state) => state.setIsAnyThingChangedInContactDetails)
  const { mutate: uploadEmployees, isPending } = useImportEmployees();
  const { t, i18n } = useTranslation();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0]
    if (selected) {
      setFile(selected)
    }
  }

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault()
    setIsDragging(false)
    const droppedFile = e.dataTransfer.files?.[0]
    if (droppedFile) {
      setFile(droppedFile)
    }
  }

  const handleExport = async (format: 'csv' | 'pdf') => {
    setLoading(true)
    try {
      const blob = await downloadContacts({ type: format.toUpperCase() },
        { responseType: 'blob', });
      const mimeType =
        format === 'csv' ? 'text/csv;charset=utf-8;' : 'application/pdf';
      const filename = format === 'csv' ? t("import_export.contacts_csv") : t("import_export.contacts_pdf");

      const url = URL.createObjectURL(new Blob([blob], { type: mimeType }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(
        t("import_export.export_success", { format: format.toUpperCase() }),
        { duration: 3000 }
      )
      setOpen(false);
    } catch (error) {
      toast.error(
        t("import_export.export_failed", { format: format.toUpperCase() }),
        { duration: 3000 }
      )
    } finally {
      setLoading(false)
    }
  }

  const importContacts = async () => {
    if (!file) return
    if (file.size > 25 * 1024 * 1024) {
      return toast.error(t("import_export.file_size_error"), { duration: 3000 });
    }
    setLoading(true)

    const formData = new FormData()
    formData.append('file', file as File)
    try {
      await uploadContacts(formData)
      const response = await getContacts({ lang: i18n.language });
      const data: FormattedContact[] = transformContactData(response as unknown as RawContact[]);
      useContactStore.setState({ contacts: data })
      toast.success(t("opportunity.import_success"), { duration: 3000 })
      setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
      setOpen(false)
      setFile(null)
    } catch (error: any) {
      const resData = error.response.data;
      if (resData && resData.message) {
        toast.error(
          resData.failures_count
            ? t("import_export.failed_import_opportunity", {
              count: resData.failures_count,
            })
            : resData.message,
          { duration: 3000 }
        )
      } else {
        toast.error(t("import_export.import_failed"), { duration: 3000 })
      }
    } finally {
      setLoading(false)
    }
  }

  const importEmployees = async () => {
    if (!file) return
    if (file.size > 25 * 1024 * 1024) {
      return toast.error(t("import_export.file_size_error"), { duration: 3000 });
    }
    // setLoading(true)

    const formData = new FormData()
    formData.append('file', file as File)
    uploadEmployees(formData, {
      onSuccess: () => {
        setFile(null);
        setOpen(false);
      },
    });
  }

  const downloadSampleCSV = (moduleName: any) => {
    const link = document.createElement("a");
    if (moduleName === 'employees') {
      link.href = "/sample-employees-import.csv";
    } else {
      link.href = "/sample-contact-import.csv";
    }
    link.download = "sample.csv";
    link.click();
  }

  const getModuleName = () => {
    return moduleName === 'employees' ? 'employees' : 'contacts';
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md sm:max-w-[425px] [&>button.absolute.top-4.right-4]:hidden bg-white w-[95vw]">
        <DialogClose asChild>
          <Button
            onClick={() => {
              setOpen(false)
              setFile(null)
            }}
            className="absolute right-2 top-2 rounded-sm ring-offset-background transition-opacity hover:opacity-100 focus:outline-none"
            aria-label="Close"
            variant="ghost"
          >
            <img src={clearSvg} alt="" className='h-4 w-4' />
          </Button>
        </DialogClose>
        <DialogHeader>
          <DialogTitle>
            {mode === 'export' ? t("import_export.export") : t("import_export.import")}
          </DialogTitle>
          <DialogDescription>
            {mode === 'export'
              ? t("import_export.export_description", { module: getModuleName() })
              : t("import_export.import_description", { module: getModuleName() })}
          </DialogDescription>
        </DialogHeader>

        {(isPending || loading) ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-2 text-gray-600 text-sm">
              {mode === 'import' ? t("import_export.importing") : t("import_export.preparing")}
            </p>
          </div>
        ) : (
          <>
            {mode === 'import' && (
              <>
                {/* Upload Box with Drag-and-Drop */}
                <label
                  htmlFor="fileInput"
                  onDragOver={(e) => {
                    e.preventDefault()
                    setIsDragging(true)
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-md cursor-pointer bg-gray-50 text-center text-sm space-y-1 transition ${isDragging ? 'border-blue-400 bg-blue-50' : 'border-gray-300'
                    } ${file ? 'hidden' : ''}`}
                >
                  <UploadCloud className="w-6 h-6 text-gray-400" />
                  <div className="flex flex-wrap justify-center items-center gap-1">
                    <p className="font-medium">{t("import_export.click_upload")}</p>
                    <p className="text-gray-500">{t("import_export.drag_drop")}</p>
                  </div>
                  <p className="text-gray-400 text-xs">{t("import_export.csv_max_size")}</p>
                  <input
                    id="fileInput"
                    type="file"
                    accept=".csv"
                    className="hidden"
                    onChange={handleFileChange}
                    ref={fileRef}
                  />
                </label>

                {/* File Preview */}
                {file && (
                  <div className="flex items-center justify-between mt-4 p-3 bg-white border rounded shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="text-sm flex items-center gap-2">
                        <FileIcon className="w-6 h-6 text-gray-400" />
                        <div className="">
                          <p className="font-medium">{file.name}</p>
                          <p className="text-xs text-gray-500">
                            {(file.size / 1024).toFixed(0)} {t("import_export.kb_uploaded")}
                          </p>
                        </div>
                      </div>
                    </div>
                    <button onClick={() => {
                      if (fileRef.current) {
                        fileRef.current.value = ''
                      }
                      setFile(null)
                    }} className="text-sm text-red-500 hover:underline">
                      <Trash />
                    </button>
                  </div>
                )}
                <span className="text-sm text-blue-500 cursor-pointer hover:underline w-fit" onClick={() => downloadSampleCSV(moduleName)}>
                  {t('import_export.sample_csv')}
                </span>
              </>
            )}

            {mode === 'export' && (
              <div className="flex justify-center items-center gap-3 mt-4">
                <Button
                  variant="outline"
                  className="flex justify-between items-center h-[150px]"
                  onClick={() => handleExport('csv')}
                >
                  <div className="flex flex-col items-center gap-2">
                    <FileText className="w-5 h-5 text-gray-500 scale-[3.5] mb-4" />
                    <p>
                      {t("import_export.export_csv")}
                    </p>
                  </div>
                </Button>
                <Button
                  variant="outline"
                  className="flex justify-between items-center h-[150px]"
                  onClick={() => handleExport('pdf')}
                >
                  <div className="flex flex-col items-center gap-2">
                    <FileDown className="w-5 h-5 text-gray-500 scale-[3.5] mb-4" />
                    <p>
                      {t("import_export.export_pdf")}
                    </p>
                  </div>
                </Button>
              </div>
            )}
          </>
        )}
        <DialogFooter className="mt-6">
          <DialogClose asChild>
            <Button variant="outline" onClick={() => {
              setOpen(false)
              setFile(null)
            }}>{t("import_export.cancel")}</Button>
          </DialogClose>
          {mode === 'import' && <Button disabled={!file} onClick={() => {
            if (moduleName === 'employees') {
              importEmployees()
            } else {
              importContacts()
            }
          }} className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]">{t("import_export.upload")}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default ExportImportDialog