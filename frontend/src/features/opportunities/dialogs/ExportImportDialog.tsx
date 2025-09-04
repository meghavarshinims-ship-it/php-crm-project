import { /*useRef,*/ useState } from "react"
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
import { /*Trash, UploadCloud, FileIcon, */FileDown, FileText } from 'lucide-react'
// import { downloadContacts, getContacts, uploadContacts } from "@/api/contact"
// import { FormattedContact, RawContact } from "@/types/contact"
// import { transformContactData } from "../table"
// import { useContactStore } from "@/stores/contactStore"
import { toast } from "sonner"
import { downloadOpportunity } from "@/api/Opportunity"

type Props = {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  mode: string
}

const ExportImportDialog = ({ open, setOpen, mode }: Props) => {
  // const fileRef = useRef<HTMLInputElement | null>(null)
  // const [file, setFile] = useState<File | null>(null)
  // const [isDragging, setIsDragging] = useState(false)
  const [loading, setLoading] = useState(false)

  // const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  //   const selected = e.target.files?.[0]
  //   if (selected) {
  //     setFile(selected)
  //   }
  // }

  // const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
  //   e.preventDefault()
  //   setIsDragging(false)
  //   const droppedFile = e.dataTransfer.files?.[0]
  //   if (droppedFile) {
  //     setFile(droppedFile)
  //   }
  // }

  const handleExport = async (format: 'csv' | 'pdf') => {
    setLoading(true)
    try {
      const blob = await downloadOpportunity({ type: format.toUpperCase() },
        { responseType: 'blob', });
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

      toast.success(`Opportunities exported as ${format.toUpperCase()}`, { duration: 3000 })
      setOpen(false);
    } catch (error) {
      toast.error(`Failed to export opportunities as ${format.toUpperCase()}`, { duration: 3000 })
    } finally {
      setLoading(false)
    }
  }

  // const importContacts = async () => {
  //   if (!file) return
  //   setLoading(true)

  //   const formData = new FormData()
  //   formData.append('file', file as File)
  //   try {
  //     await uploadContacts(formData)
  //     const response = await getContacts()
  //     const data: FormattedContact[] = transformContactData(response as unknown as RawContact[]);
  //     useContactStore.setState({ contacts: data })
  //     toast.success("Contacts imported successfully")
  //     setOpen(false)
  //     setFile(null)
  //   } catch (error) {
  //     console.log(error)
  //     toast.error("Failed to import contacts. Please try again.")
  //   } finally {
  //     setLoading(false)
  //   }
  // }

  // const downloadSampleCSV = () => {
  //   const link = document.createElement("a");
  //   link.href = "/src/assets/sample-contact-import.csv";
  //   link.download = "sample.csv";
  //   link.click();
  // }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md sm:max-w-[425px] [&>button.absolute.top-4.right-4]:hidden">
        <DialogClose asChild>
          <Button
            onClick={() => {
              setOpen(false)
              // setFile(null)
            }}
            className="absolute right-4 top-2 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none"
            aria-label="Close"
            variant="ghost"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-x-lg" viewBox="0 0 16 16">
              <path d="M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8z" />
            </svg>
          </Button>
        </DialogClose>
        <DialogHeader>
          <DialogTitle>{mode === 'export' ? 'Export' : 'Import'}</DialogTitle>
          <DialogDescription>
            {mode === 'export'
              ? 'Export Opportunities to CSV or PDF'
              : 'Import Opportunities from CSV'}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-2 text-gray-600 text-sm">
              {mode === 'import' ? 'Importing contacts...' : 'Preparing download...'}
            </p>
          </div>
        ) : (
          <>
            {/* {mode === 'import' && (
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
                  <div className="flex items-center gap-1">
                    <p className="font-medium">Click to upload</p>
                    <p className="text-gray-500">or drag and drop</p>
                  </div>
                  <p className="text-gray-400 text-xs">CSV (max 1MB)</p>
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
                            {(file.size / 1024).toFixed(0)} KB – 100% uploaded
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
                <span className="text-sm text-blue-500 cursor-pointer hover:underline w-fit" onClick={downloadSampleCSV}>Sample CSV format</span>
              </>
            )} */}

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
                      Export as CSV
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
                      Export as PDF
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
            }}>Cancel</Button>
          </DialogClose>
          {/* {mode === 'import' && <Button disabled={!file} onClick={importContacts}>Upload</Button>} */}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default ExportImportDialog
