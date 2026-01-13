import { useState } from 'react'
import { X, Copy, Check, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useShareCalendar } from '../hooks/useShareCalendar'
import { useTranslation } from 'react-i18next'

interface ShareCalendarModalProps {
  isOpen: boolean
  onClose: () => void
  id: string
}

export function ShareCalendarModal({
  isOpen,
  onClose,
  id,
}: ShareCalendarModalProps) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  const { data, isLoading } = useShareCalendar(id && isOpen ? id : undefined)

  if (!isOpen) return null
  const URL = window.location.origin + data?.data?.custom_url

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(URL as string)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy text: ', err)
    }
  }

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4'
    >
      <div className='relative w-full max-w-2xl rounded-lg bg-white p-6 shadow-lg'>
        {/* Header */}
        <div className='pb-6 flex items-center justify-between cursor-default'>
          <h2 className='text-2xl font-semibold text-gray-900 cursor-default'>
            {t('calendar.share_calendar')}
          </h2>
          <Button
            variant='ghost'
            size='icon'
            onClick={onClose}
            className='h-8 w-8 rounded-full border hover:bg-gray-100'
          >
            <X className='h-5 w-5' />
          </Button>
        </div>

        {/* Content */}
        <div className='space-y-4'>
          <div>
            <Label
              htmlFor='scheduling-link'
              className='mb-2 block text-base font-medium text-gray-900 cursor-default'
            >
              {t('calendar.scheduling_link')}
            </Label>
            <div className='flex flex-col sm:flex-row gap-3'>
              <Input
                id='scheduling-link'
                value={isLoading ? '' : URL}
                readOnly
                disabled={isLoading}
                className='flex-1 rounded-md border-2 border-blue-200 bg-white px-2 sm:px-4 py-2 text-blue-600 focus:border-blue-400 focus:ring-0 h-[36px]'
                placeholder={isLoading ? t('common.loading') : ''}
              />
              <Button
                onClick={handleCopy}
                disabled={isLoading || !data?.data?.custom_url}
                className='flex min-w-[100px] items-center gap-2 rounded-md px-6 py-3 font-medium text-white'
              >
                {isLoading ? (
                  <>
                    <Loader2 className='h-4 w-4 animate-spin' />
                    {t('common.loading')}
                  </>
                ) : copied ? (
                  <>
                    <Check className='h-4 w-4' />
                    {t('common.copied')}
                  </>
                ) : (
                  <>
                    <Copy className='h-4 w-4' />
                    {t('common.copy_link')}
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
