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
import { Trash, UploadCloud, FileIcon, FileDown, FileText } from 'lucide-react'
import { getOpportunityData, uploadOpportunity } from "@/api/Opportunity"
import { toast } from "sonner"
import { downloadOpportunity } from "@/api/Opportunity"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore"
import { useTranslation } from "react-i18next"

type Props = {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  mode: string
}

const ExportImportDialog = ({ open, setOpen, mode }: Props) => {
  const fileRef = useRef<HTMLInputElement | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const { t } = useTranslation();
  const selectedPipeline = useOpportunitiesStore((state) => state.selectedPipeline);
  const searchedValue = useOpportunitiesStore((state) => state.searchedValue);
  const activeFilters = useOpportunitiesStore((state) => state.activeFilters)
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

  const getKeysOfFilter = (key: string) => {
    let filterKey = '';

    if (key?.toLowerCase()?.includes("source")) {
      filterKey = 'opportunity_source[]'
    } else if (key?.toLowerCase()?.includes("owner")) {
      filterKey = 'owner_id[]'
    } else if (key?.toLowerCase()?.includes("status")) {
      filterKey = 'opportunity_status_id[]'
    } else if (key?.toLowerCase()?.includes("follower")) {
      filterKey = 'followers_id[]'
    }
    return filterKey;
  }

  const handleExport = async (format: 'csv' | 'pdf') => {
    setLoading(true)
    const queryParams: any = {}
    if (selectedPipeline) {
      queryParams['pipline_id'] = selectedPipeline
    }
    if (searchedValue && typeof searchedValue === 'object') {
      if (searchedValue.opportunity_name) queryParams['opportunity_name'] = searchedValue.opportunity_name;
      if (searchedValue.opportunity_source) queryParams['opportunity_source'] = searchedValue.opportunity_source;
    }

    for (const key in activeFilters) {
      const filterKey = getKeysOfFilter(key)
      if (filterKey && activeFilters[key]) {
        queryParams[filterKey] = activeFilters[key]
      }
    }
    try {
      const blob = await downloadOpportunity(
        { type: format.toUpperCase() },
        { responseType: 'blob' },
        queryParams
      );
      const mimeType =
        format === 'csv' ? 'text/csv;charset=utf-8;' : 'application/pdf';
      const filename = format === 'csv' ? 'opportunities.csv' : 'opportunities.pdf';

      const url = URL.createObjectURL(new Blob([blob], { type: mimeType }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(
        t("opportunities_exported_as", { format: format.toUpperCase() }),
        { duration: 3000 }
      );
      setOpen(false);
    } catch (error) {
      toast.error(
        t("opportunities_export_failed_as", { format: format.toUpperCase() }),
        { duration: 3000 }
      );
    } finally {
      setLoading(false)
    }
  }

  const importOpportunity = async () => {
    if (!file) return
    setLoading(true)

    const formData = new FormData()
    formData.append('file', file as File)
    try {
      await uploadOpportunity(formData)
      const response = await getOpportunityData()
      // const data: FormattedOpportunity[] = transformContactData(response as unknown as RawOpportunity[]);
      useOpportunitiesStore.setState({ opportunities: response })
      toast.success(t('opportunity.import_success'), { duration: 3000 })
      setOpen(false)
      setFile(null)
    } catch (error) {
      console.log(error)
      toast.error(t('import_export.failed_import_opportunity'), { duration: 3000 })
    } finally {
      setLoading(false)
    }
  }

  const downloadSampleCSV = () => {
    const link = document.createElement("a");
    link.href = "/sample-opportunity-import.csv"
    link.download = "sample.csv";
    link.click();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-[95vw] sm:max-w-[425px] [&>button.absolute.top-4.right-4]:hidden bg-white">
        <DialogClose asChild>
          <Button
            onClick={() => {
              setOpen(false)
              // setFile(null)
            }}
            className="absolute right-2 top-2 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none"
            aria-label="Close"
            variant="ghost"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-x-lg" viewBox="0 0 16 16">
              <path d="M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8z" />
            </svg>
          </Button>
        </DialogClose>
        <DialogHeader>
          <DialogTitle>{mode === 'export' ? t("opportunity.export_title") : t("opportunity.import_title")}</DialogTitle>
          <DialogDescription>
            {mode === 'export'
              ? t("opportunity.export_description")
              : t("opportunity.import_description")}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-2 text-gray-600 text-sm">
              {mode === 'import' ? t("opportunity.importing") : t("opportunity.preparing_download")}
            </p>
          </div>
        ) : (
          <>
            {mode === 'import' && (
              <>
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
                  <div className="flex items-center gap-1 flex-wrap justify-center">
                    <p className="font-medium"> {t("opportunity.click_to_upload")}</p>
                    <p className="text-gray-500">{t("opportunity.drag_and_drop")}</p>
                  </div>
                  <p className="text-gray-400 text-xs"> {t("opportunity.csv_max_size")}</p>
                  <input
                    id="fileInput"
                    type="file"
                    accept=".csv"
                    className="hidden"
                    onChange={handleFileChange}
                    ref={fileRef}
                  />
                </label>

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
                <span className="text-sm text-blue-500 cursor-pointer hover:underline w-fit" onClick={downloadSampleCSV}> {t("opportunity.sample_csv")}</span>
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
                      {t("opportunity.export_csv")}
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
                      {t("opportunity.export_pdf")}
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
              // setFile(null)
            }}>  {t("common.cancel")}</Button>
          </DialogClose>
          {mode === 'import' && <Button disabled={!file} onClick={importOpportunity}>{t("common.upload")}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default ExportImportDialog
