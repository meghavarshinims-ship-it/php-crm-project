import { useState } from 'react'
import type { AxiosResponse } from 'axios'
import { FileText, FileDown } from 'lucide-react'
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
  DialogTitle
} from '@/components/ui/dialog'
import { useTranslation } from 'react-i18next'

type HomeDesign = {
  id: number
  name: string
  design_code: string
  product_type: string
  status_id: number
  square_footage: string
  number_of_bedrooms: string
  number_of_bathrooms: string
  garage_capacity: number
  starting_price: string | null
  end_price: string | null
  plan_description: string | null
  status?: string
}

type Props = {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  exportData?: HomeDesign[]
  filters?: Filters
}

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

const ExportHomeDesignDialog = ({ open, setOpen, filters }: Props) => {
  const [loading, setLoading] = useState(false)
  const { t } = useTranslation()

  const handleExport = async (type: 'PDF' | 'CSV') => {
    setLoading(true)
    try {
      const response: AxiosResponse<Blob> = await exportHomeDesigns({
        type,
        search: filters?.search || '',
        stories: filters?.stories || [],
        series: filters?.series || [],
        status_get: filters?.status_get || '',
        beds: filters?.beds || [],
        baths: filters?.baths || [],
        squareFeet: filters?.squareFeet || [],
        page: 1
      })

      // filename
      const disposition = response.headers?.['content-disposition']
      let filename =
        'home-designs-export.' + (type === 'PDF' ? 'pdf' : 'csv')

      if (disposition && typeof disposition === 'string') {
        const filenameMatch = disposition.split('filename=')[1]
        if (filenameMatch) {
          filename = filenameMatch.replace(/["']/g, '')
        }
      }

      const blob = new Blob([response.data], {
        type: type === 'PDF'
          ? 'application/pdf'
          : 'text/csv;charset=utf-8'
      })
      const url = URL.createObjectURL(blob)

      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', filename)
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      toast.success(
        t('homeDesign.toasts.export_success', { type }),
        { duration: 3000 }
      )

      setOpen(false)
    } catch (err) {
      console.error('Export error:', err)
      toast.error(
        t('homeDesign.toasts.export_failed', { type }),
        { duration: 3000 }
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md sm:max-w-[425px] [&>button.absolute.top-4.right-4]:hidden bg-white">
        <DialogClose asChild>
          <Button
            onClick={() => setOpen(false)}
            className='ring-offset-background absolute top-2 right-4 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus:outline-none'
            aria-label={t('homeDesign.actions.close')}
            variant='ghost'
          >
            <svg
              xmlns='http://www.w3.org/2000/svg'
              width='16'
              height='16'
              fill='currentColor'
              className='bi bi-x-lg'
              viewBox='0 0 16 16'
            >
              <path d='M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8z' />
            </svg>
          </Button>
        </DialogClose>

        <DialogHeader>
          <DialogTitle>
            {t('homeDesign.export.title')}
          </DialogTitle>
        </DialogHeader>

        <DialogDescription>
          {t('homeDesign.export.description')}
        </DialogDescription>

        <div className="py-2 text-center">
          {loading ? (
            <>
              <div className="mx-auto h-6 w-6 animate-spin rounded-full border-b-2 border-gray-900"></div>
              <p className="mt-2 text-sm text-gray-600">
                {t('homeDesign.export.preparing')}
              </p>
            </>
          ) : (
            <div className="flex items-center justify-center gap-3">
              <Button
                variant="outline"
                className="flex h-[140px] w-[140px] flex-col items-center rounded-lg"
                onClick={() => handleExport('CSV')}
                disabled={loading}
              >
                <FileText className="mb-4 h-5 w-5 scale-[3] text-muted-foreground" />
                <p className='text-muted-foreground'>{t('homeDesign.export.csv')}</p>
              </Button>
              <Button
                variant="outline"
                className="flex h-[140px] w-[140px] flex-col items-center rounded-lg"
                onClick={() => handleExport('PDF')}
                disabled={loading}
              >
                <FileDown className="mb-4 h-5 w-5 scale-[3] text-muted-foreground" />
                <p className='text-muted-foreground'>{t('homeDesign.export.pdf')}</p>
              </Button>
            </div>
          )}
        </div>

        <DialogFooter className=''>
          <DialogClose asChild>
            <Button
              variant='outline'
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              {t('homeDesign.actions.cancel')}
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default ExportHomeDesignDialog
