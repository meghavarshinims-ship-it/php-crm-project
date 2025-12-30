import { useState } from 'react'
import { FileDown, Mail } from 'lucide-react'
import { toast } from '@/lib/toast-utils'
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
import { useTranslation } from 'react-i18next'
type Props = {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  selectedRowIds?: number[]
  selectedRowsCount?: number
}

const ExportQmiDialog = ({
  open,
  setOpen,
  selectedRowIds = [],
  selectedRowsCount = 0,
}: Props) => {
  const [loading, setLoading] = useState(false)
  const [mailDialogOpen, setMailDialogOpen] = useState(false)

  const handleDownloadPDF = async () => {
    if (selectedRowsCount === 0) {
      toast.error(t('qmi.no_rows_selected') , {
        duration: 3000,
      })
      return
    }

    setLoading(true)
    try {
      // Generate and download the PDF immediately
      const { downloadQmiListPdf } = await import('@/api/QMI')
      const response = await downloadQmiListPdf({
        selected_ids: selectedRowIds,
      })

      const blob = new Blob([response.data], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)

      // Open in new tab
      window.open(url, '_blank')

      toast.success(t('qmi.download_success'), {
        duration: 3000,
      })
      setOpen(false)
    } catch (err) {
      console.error('Download error:', err)
      toast.error(t('qmi.download_error'), { duration: 3000 })
    } finally {
      setLoading(false)
    }
  }

  const handleSendMail = () => {
    if (selectedRowsCount === 0) {
      toast.error(t('qmi.no_rows_selected_qmi'), { duration: 3000 })
      return
    }

    // Just open the mail dialog immediately, no PDF generation yet
    setMailDialogOpen(true)
  }

  const handleClose = () => {
    setOpen(false)
    setMailDialogOpen(false)
  }

  const { t } = useTranslation()

  return (
    <>
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className='max-w-md sm:max-w-[425px] [&>button.absolute.top-4.right-4]:hidden bg-white'>
          <DialogClose asChild>
            <Button
              onClick={handleClose}
              className='ring-offset-background absolute top-2 right-4 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus:outline-none'
              aria-label='Close'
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
            <DialogTitle>{t('qmi.export_qmi_lots')}</DialogTitle>
          </DialogHeader>
          <DialogDescription>
            {t('qmi.download_pdf_email',{selectedRowsCount})}
            
          </DialogDescription>

          <div className='flex flex-col items-center gap-4 py-4 text-center'>
            {loading ? (
              <>
                <div className='mx-auto h-6 w-6 animate-spin rounded-full border-b-2 border-gray-900'></div>
                <p className='mt-2 text-sm text-gray-600'>
                  {t('qmi.preparing_your_request')}
                </p>
              </>
            ) : (
              <>
                <div className='flex items-center justify-center gap-3'>
                  <Button
                    variant='outline'
                    className='flex h-[140px] w-[140px] flex-col items-center rounded-lg'
                    onClick={handleSendMail}
                    disabled={loading}
                  >
                    <Mail className='mb-4 h-5 w-5 scale-[3] text-muted-foreground' />
                    <p className='text-muted-foreground'>{t('qmi.send_email')}</p>
                  </Button>
                  <Button
                    variant='outline'
                    className='flex h-[140px] w-[140px] flex-col items-center rounded-lg'
                    onClick={handleDownloadPDF}
                    disabled={loading}
                  >
                    <FileDown className='mb-4 h-5 w-5 scale-[3] text-muted-foreground' />
                    <p className='text-muted-foreground'>{t('qmi.download_pdf')}</p>
                  </Button>
                </div>
                <p className='mt-2 text-sm text-gray-600'>
                  {t('qmi.lots_seleced',{selectedRowsCount})}
                </p>
              </>
            )}
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button
                variant='outline'
                onClick={handleClose}
                disabled={loading}
              >
                {t('common.cancel')}
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MailDialog for sending the combined PDF */}
      <MailDialog
        selectedQmiLots={selectedRowIds}
        isMultiple={true}
        isCombinedPdf={true}
        open={mailDialogOpen}
        onOpenChange={setMailDialogOpen}
      />
    </>
  )
}

export default ExportQmiDialog
