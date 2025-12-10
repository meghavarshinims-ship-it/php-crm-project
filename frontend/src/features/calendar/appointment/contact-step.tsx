'use client'

import { LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { BookingData } from './types'
import { AppointmentSidebar } from './appointment-sidebar'
import { useTranslation } from 'react-i18next'

interface ContactStepProps {
  bookingData: BookingData
  onDataChange: (data: Partial<BookingData>) => void
  onBack: () => void
  onSchedule: () => void
  isPending: boolean
}

export function ContactStep({
  bookingData,
  onDataChange,
  onBack,
  onSchedule,
  isPending,
}: ContactStepProps) {
  const { t } = useTranslation()
  const isScheduleEnabled =
    bookingData.firstName &&
    bookingData.phone &&
    bookingData.email &&
    bookingData.consent

  return (
    <div className='bg-card grid h-auto min-h-[600px] gap-8 rounded-xl p-0 shadow-lg lg:grid-cols-3'>
      <div className='border-b p-5 lg:col-span-1 lg:border-r lg:border-b-0 lg:p-7'>
        <AppointmentSidebar />
      </div>

      <div className='flex flex-col space-y-8 p-5 lg:col-span-2 lg:p-7'>
        <div className='flex-1'>
          <h2 className='text-foreground mb-6 text-lg font-medium'>
            {t('calendar.enter_details')}
          </h2>

          <div className='mb-6 grid gap-6 md:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor='firstName'>{t('calendar.first_name_required')}</Label>
              <Input
                id='firstName'
                placeholder={t('calendar.enter_first_name')}
                value={bookingData.firstName}
                onChange={(e) => onDataChange({ firstName: e.target.value })}
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='lastName'>{t('calendar.last_name')}</Label>
              <Input
                id='lastName'
                placeholder={t('calendar.enter_last_name')}
                value={bookingData.lastName}
                onChange={(e) => onDataChange({ lastName: e.target.value })}
              />
            </div>
          </div>

          <div className='mb-6 grid gap-6 md:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor='phone'>{t('calendar.phone_required')}</Label>
              <Input
                id='phone'
                placeholder={t('calendar.enter_phone')}
                value={bookingData.phone}
                onChange={(e) => onDataChange({ phone: e.target.value })}
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='email'>{t('calendar.email_required')}</Label>
              <Input
                id='email'
                type='email'
                placeholder={t('calendar.enter_email')}
                value={bookingData.email}
                onChange={(e) => onDataChange({ email: e.target.value })}
              />
            </div>
          </div>

          <div className='mb-6 space-y-2'>
            <Label htmlFor='additionalInfo'>{t('calendar.additional_info')}</Label>
            <Textarea
              id='additionalInfo'
              placeholder={t('calendar.enter_description')}
              value={bookingData.additionalInfo}
              onChange={(e) => onDataChange({ additionalInfo: e.target.value })}
              rows={4}
            />
          </div>

          <div className='mb-8 flex items-start space-x-3'>
            <Checkbox
              id='consent'
              checked={bookingData.consent}
              onCheckedChange={(checked) =>
                onDataChange({ consent: checked as boolean })
              }
            />
            <Label htmlFor='consent' className='text-sm leading-relaxed'>
              {t('calendar.consent_text')}
            </Label>
          </div>
        </div>

        <div className='cols-2 flex justify-end gap-4 pt-6'>
          <Button
            size={'lg'}
            className='w-[150px] p-2'
            variant={'outline'}
            onClick={onBack}
          >
            {t('calendar.cancel')}
          </Button>
          <Button
            onClick={onSchedule}
            disabled={!isScheduleEnabled || isPending}
            size={'lg'}
            className='w-[150px] p-2'
          >
            {isPending && <LoaderCircle className='h-4 w-4 animate-spin' />}
            {t('calendar.schedule_meeting')}
          </Button>
        </div>
      </div>
    </div>
  )
}
