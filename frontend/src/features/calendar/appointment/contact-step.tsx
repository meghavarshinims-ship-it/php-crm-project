'use client'

import { LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { BookingData } from './appointment-booking'
import { AppointmentSidebar } from './appointment-sidebar'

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
            Enter Details
          </h2>

          <div className='mb-6 grid gap-6 md:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor='firstName'>First Name*</Label>
              <Input
                id='firstName'
                placeholder='Enter First Name'
                value={bookingData.firstName}
                onChange={(e) => onDataChange({ firstName: e.target.value })}
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='lastName'>Last Name</Label>
              <Input
                id='lastName'
                placeholder='Enter Last Name'
                value={bookingData.lastName}
                onChange={(e) => onDataChange({ lastName: e.target.value })}
              />
            </div>
          </div>

          <div className='mb-6 grid gap-6 md:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor='phone'>Phone No*</Label>
              <Input
                id='phone'
                placeholder='Enter Phone No'
                value={bookingData.phone}
                onChange={(e) => onDataChange({ phone: e.target.value })}
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='email'>Email*</Label>
              <Input
                id='email'
                type='email'
                placeholder='Enter Email'
                value={bookingData.email}
                onChange={(e) => onDataChange({ email: e.target.value })}
              />
            </div>
          </div>

          <div className='mb-6 space-y-2'>
            <Label htmlFor='additionalInfo'>Additional Information</Label>
            <Textarea
              id='additionalInfo'
              placeholder='Enter Description'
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
              I confirm that I want to receive content from this company using
              any contact information I provide.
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
            Cancel
          </Button>
          <Button
            onClick={onSchedule}
            disabled={!isScheduleEnabled || isPending}
            size={'lg'}
            className='w-[150px] p-2'
          >
            {isPending && <LoaderCircle className='h-4 w-4 animate-spin' />}
            Schedule Meeting
          </Button>
        </div>
      </div>
    </div>
  )
}
