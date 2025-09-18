import { useState } from 'react'
import { X, Copy, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface ShareCalendarModalProps {
  isOpen: boolean
  onClose: () => void
  schedulingLink: string
}

export function ShareCalendarModal({
  isOpen,
  onClose,
  schedulingLink,
}: ShareCalendarModalProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(schedulingLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy text: ', err)
    }
  }

  if (!isOpen) return null

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4'
    >
      <div className='relative w-full max-w-2xl rounded-lg bg-white p-6 shadow-lg'>
        {/* Header */}
        <div className='mb-6 flex items-center justify-between'>
          <h2 className='text-2xl font-semibold text-gray-900'>
            Share Calendar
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
              className='mb-3 block text-base font-medium text-gray-900'
            >
              Scheduling Link
            </Label>
            <div className='flex gap-3'>
              <Input
                id='scheduling-link'
                value={schedulingLink}
                readOnly
                className='flex-1 rounded-lg border-2 border-blue-200 bg-white px-4 py-3 text-blue-600 focus:border-blue-400 focus:ring-0'
              />
              <Button
                onClick={handleCopy}
                className='flex min-w-[100px] items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700'
              >
                {copied ? (
                  <>
                    <Check className='h-4 w-4' />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className='h-4 w-4' />
                    Copy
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
