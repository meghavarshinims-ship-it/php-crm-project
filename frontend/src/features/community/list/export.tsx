import { useState } from 'react'
import type { AxiosResponse } from 'axios'
import { FileText, FileDown } from 'lucide-react'
import { toast } from '@/lib/toast-utils'
import { useTranslation } from 'react-i18next'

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
import { exportCommunity } from '../api/list-community'

type Props = {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  search?: string
  agent?: string
  statusAI?: string
}

const CommunityExportDailog = ({ open, setOpen,search,agent,statusAI }: Props) => {
  const { t } = useTranslation()

  const [loading, setLoading] = useState(false)

  const handleExport = async (type: 'PDF' | 'CSV') => {
  setLoading(true);

  try {
    const response: AxiosResponse<Blob> = await exportCommunity({type, filters: {
        page: 1,
        statusAI: statusAI,
        agent: agent,
        q: search,
      }} );

    // 👇 Create and trigger the download
    const blob = new Blob([response.data], {
      type: type === 'CSV'
        ? 'text/csv;charset=utf-8;'
        : 'application/pdf',
    });

    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `community-${new Date().toISOString()}.${type.toLowerCase()}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    toast.success(t('community.exportSuccess', { type }), { duration: 3000 });
    setOpen(false);
  } catch (err) {
    console.error('Export error:', err);
    toast.error(t('community.exportFailed', { type }), { duration: 3000 });
  } finally {
    setLoading(false);
  }
};


  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className='max-w-md sm:max-w-[425px] [&>button.absolute.top-4.right-4]:hidden bg-white'>
        <DialogClose asChild>
          <Button
            onClick={() => setOpen(false)}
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
          <DialogTitle>{t('community.exportCommunity')}</DialogTitle>
        </DialogHeader>
        <DialogDescription>{t('community.exportDescription')}</DialogDescription>
        <div className='py-2 text-center'>
          {loading ? (
            <>
              <div className='mx-auto h-6 w-6 animate-spin rounded-full border-b-2 border-gray-900'></div>
              <p className='mt-2 text-sm text-gray-600'>{t('community.preparingExport')}</p>
            </>
          ) : (
            <div className='flex items-center justify-center gap-3'>
              <Button
                variant='outline'
                className='flex h-[140px] w-[140px] flex-col items-center rounded-lg'
                onClick={() => handleExport('CSV')}
                disabled={loading}
              >
                <FileText className='mb-4 h-5 w-5 scale-[3] text-muted-foreground' />
                <p className='text-muted-foreground'>{t('community.exportAsCSV')}</p>
              </Button>
              <Button
                variant='outline'
                className='flex h-[140px] w-[140px] flex-col items-center rounded-lg'
                onClick={() => handleExport('PDF')}
                disabled={loading}
              >
                <FileDown className='mb-4 h-5 w-5 scale-[3] text-muted-foreground' />
                <p className='text-muted-foreground'>{t('community.exportAsPDF')}</p>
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
              {t('common.cancel')}
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default  CommunityExportDailog
