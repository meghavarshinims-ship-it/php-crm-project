import { useState } from 'react'
import type { AxiosResponse } from 'axios'
import { FileDown, Mail } from 'lucide-react'
import { toast } from '@/lib/toast-utils'
import { exportHomeDesigns } from '@/api/HomeDesign'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { MailDialog } from '../components/MailDialog'

type Filters = {
  search: string
  stories: string[]
  series: string[]
  status_get: string
  beds: string[]
  baths: string[]
  squareFeet: string[]
  page?: number
}

type Props = {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  filters?: Filters
  qmiLot?: any
}

const ExportQmiDialog = ({ open, setOpen, filters, qmiLot }: Props) => {
  const [loading, setLoading] = useState(false)

  const handleExportPDF = async () => {
    setLoading(true)
    try {
      const response: AxiosResponse<Blob> = await exportHomeDesigns({
        type: 'PDF',
        search: filters?.search || '',
        stories: filters?.stories || [],
        series: filters?.series || [],
        status_get: filters?.status_get || '',
        beds: filters?.beds || [],
        baths: filters?.baths || [],
        squareFeet: filters?.squareFeet || [],
        page: 1,
      })

      let filename = 'home-designs-export.pdf'
      const disposition = response.headers?.['content-disposition']
      if (disposition && typeof disposition === 'string') {
        const match = disposition.split('filename=')[1]
        if (match) filename = match.replace(/["']/g, '')
      }

      const blob = new Blob([response.data], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', filename)
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      toast.success('Home Designs exported as PDF', { duration: 3000 })
      setOpen(false)
    } catch (err) {
      console.error('Export error:', err)
      toast.error('Failed to export PDF', { duration: 3000 })
    } finally {
      setLoading(false)
    }
  }
  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md sm:max-w-[425px] [&>button.absolute.top-4.right-4]:hidden">
          <DialogClose asChild>
            <Button
              onClick={() => setOpen(false)}
              className="ring-offset-background absolute top-2 right-4 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus:outline-none"
              aria-label="Close"
              variant="ghost"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                fill="currentColor"
                className="bi bi-x-lg"
                viewBox="0 0 16 16"
              >
                <path d="M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8z" />
              </svg>
            </Button>
          </DialogClose>

          <DialogHeader>
            <DialogTitle>Export Home Designs</DialogTitle>
          </DialogHeader>
          <DialogDescription>Export Home Designs as PDF or send via email</DialogDescription>

          <div className="py-4 text-center flex flex-col gap-4 items-center">
            {loading ? (
              <>
                <div className="mx-auto h-6 w-6 animate-spin rounded-full border-b-2 border-gray-900"></div>
                <p className="mt-2 text-sm text-gray-600">Preparing export...</p>
              </>
            ) : (
              <>
              <div className="flex justify-center items-center gap-3">
                <MailDialog
                    qmiLot={qmiLot}
                    trigger={
                    <Button
                        variant="outline"
                        className="flex h-[150px] w-[120px] flex-col items-center"
                    >
                        <Mail className="mb-4 h-5 w-5 scale-[3.5] text-gray-500" />
                        <p>Send Mail</p>
                    </Button>
                    }
                />
                <Button
                  variant="outline"
                  className="flex h-[150px] w-[120px] flex-col items-center"
                  onClick={handleExportPDF}
                  disabled={loading}
                >
                  <FileDown className="mb-4 h-5 w-5 scale-[3.5] text-gray-500" />
                  <p>Export as PDF</p>
                </Button>
                 </div>
              </>
            )}
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" onClick={() => setOpen(false)} disabled={loading}>
                Cancel
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default ExportQmiDialog
