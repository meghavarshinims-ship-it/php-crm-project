import { useState } from "react"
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

type Props = {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  mode: string
}

const ExportImportDialog = ({ open, setOpen, mode }: Props) => {
  const [file, setFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)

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

  // Simulate export logic
  const handleExport = (format: 'csv' | 'pdf') => {
    // TODO: Replace with actual export logic (e.g., fetch, generate file, download)
    alert(`Exporting as ${format.toUpperCase()}`)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{mode === 'export' ? 'Export' : 'Import'}</DialogTitle>
          <DialogDescription>
            {mode === 'export'
              ? 'Export contacts to CSV or PDF'
              : 'Import contacts from CSV'}
          </DialogDescription>
        </DialogHeader>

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
                }`}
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
                        {(file.size / 1024).toFixed(0)} KB – 100% uploaded
                      </p>
                    </div>
                  </div>
                </div>
                <button onClick={() => setFile(null)} className="text-sm text-red-500 hover:underline">
                  <Trash />
                </button>
              </div>
            )}
            <span className="text-sm text-blue-500 cursor-pointer hover:underline w-fit">Sample CSV format</span>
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
        <DialogFooter className="mt-6">
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          {mode === 'import' && <Button disabled={!file}>Upload</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default ExportImportDialog
