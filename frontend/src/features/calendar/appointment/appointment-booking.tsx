'use client'

import { useState } from 'react'
import { format, parse, set } from 'date-fns'
import { useParams, useRouter } from '@tanstack/react-router'
import { toast } from '@/lib/toast-utils'
import { useUpdateAppointment } from '../hooks/useUpdateAppointment'
import { useAppointments } from './appointment-provider'
import { AppointmentStep } from './appointment-step'
import { ContactStep } from './contact-step'

export type BookingData = {
  selectedDate: Date | null
  selectedTime: string | null
  firstName: string
  lastName: string
  phone: string
  email: string
  additionalInfo: string
  consent: boolean
}

export function AppointmentBooking() {
  const router = useRouter()
  const { identifier, calendarName } = useParams({
    from: '/$identifier/widget/booking/$calendarName/',
  })
  const [currentStep, setCurrentStep] = useState<'appointment' | 'contact'>(
    'appointment'
  )

  const { formData, calendarAvailability, calendarId } = useAppointments()
  const { mutateAsync: updateAppointment, isPending } = useUpdateAppointment()
  const [bookingData, setBookingData] = useState<BookingData>({
    selectedDate: null,
    selectedTime: null,
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    additionalInfo: '',
    consent: false,
  })

  const handleNext = () => {
    setCurrentStep('contact')
  }

  const handleBack = () => {
    setCurrentStep('appointment')
  }

  const handleBookingDataChange = (data: Partial<BookingData>) => {
    setBookingData((prev) => ({ ...prev, ...data }))
  }

  const handleSchedule = () => {
    console.log('Scheduling appointment:', bookingData)

    function combineDateAndTime(date: Date, time: string): string {
      // Extract only the time portion (e.g., "05:32 AM" from "2025-10-13 05:32 AM")
      const timePart = time.split(' ').slice(-2).join(' ') // -> "05:32 AM"

      const parsedTime = parse(timePart, 'hh:mm a', new Date())
      if (isNaN(parsedTime.getTime())) {
        console.error('Invalid time string:', time)
        throw new Error('Invalid time value')
      }

      const combined = set(date, {
        hours: parsedTime.getHours(),
        minutes: parsedTime.getMinutes(),
        seconds: 0,
        milliseconds: 0,
      })

      return format(combined, 'yyyy-MM-dd HH:mm')
    }

    const endTime = calendarAvailability?.slots.find(
      (el) => el.start_time === formData.selected_time
    )?.end_time

    console.log(endTime, formData.selected_time)

    // Handle appointment scheduling logic here
    updateAppointment({
      first_name: bookingData.firstName,
      last_name: bookingData.lastName,
      email: bookingData.email,
      phone: bookingData.phone,
      calendar_id: parseInt(calendarId as string, 10),
      start_time: combineDateAndTime(
        formData.start_time,
        formData.selected_time as string
      ),
      end_time: combineDateAndTime(formData.start_time, endTime as string),
      additional_info: bookingData.additionalInfo,
      appointment_source: 'Calendar',
    })
      .then((result) => {
        toast.success('Appointment scheduled successfully!', { duration: 3000 })

        console.log(result, 'RESULT')
        router.navigate({
          to: '/$identifier/widget/booking/$calendarName/success',
          params: {
            identifier: identifier,
            calendarName,
          },
          search: () => ({
            appointment_id: result?.data?.id,
          }),
        })
      })
      .catch(() => {
        toast.error('Failed to schedule appointment. Please try again.', {
          duration: 3000,
        })
      })
  }

  return (
    <div className='mx-auto max-w-6xl rounded-md p-12 pt-8'>
      {currentStep === 'appointment' ? (
        <AppointmentStep
          bookingData={bookingData}
          onDataChange={handleBookingDataChange}
          onNext={handleNext}
        />
      ) : (
        <ContactStep
          bookingData={bookingData}
          onDataChange={handleBookingDataChange}
          onBack={handleBack}
          onSchedule={handleSchedule}
          isPending={isPending}
        />
      )}
    </div>
  )
}
