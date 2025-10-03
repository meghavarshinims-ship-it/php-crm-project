'use client'

import { LoaderCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { useAppointments } from './appointment-provider'

function extractTime(datetime: string): string {
  // Split by space and take the last 2 parts (hour + AM/PM)
  const parts = datetime.split(" ");
  if (parts.length >= 2) {
    return parts.slice(1).join(" "); // returns "11:00 AM"
  }
  return datetime; // fallback: return original if format unexpected
}
export function TimeSlots() {
  const { calendarAvailability, formData, setFormData, isLoading } =
    useAppointments()
  const timeSlots = calendarAvailability?.slots?.map((slot) => ({
    time: slot.start_time,
    available: true,
    highlighted: false, // You can add logic to determine if a slot should be highlighted
  }))

  const onTimeSelect = (time: string) => {
    setFormData((prev) => ({ ...prev, selected_time: time }))
  }

  if (isLoading) {
    return (
      <div className='text-muted-foreground py-8 text-center'>
        <LoaderCircle className='mx-auto animate-spin' />
      </div>
    )
  }

  if (!formData.start_time) {
    return (
      <div className='text-muted-foreground py-8 text-center'>
        Please select a date first
      </div>
    )
  }

  if (timeSlots?.length === 0) {
    return (
      <div className='text-muted-foreground py-8 text-center'>
        No available time slots for the selected date
      </div>
    )
  }

  return (
    <div className='grid h-[413px] grid-cols-2 gap-3 overflow-y-scroll px-8'>
      {timeSlots?.map((slot, index) => (
        <Button
          key={index}
          variant='outline'
          size='sm'
          disabled={!slot.available}
          className={cn(
            'h-10 justify-start text-sm',
            formData.selected_time === slot.time &&
            'bg-primary text-primary-foreground border-primary',
            slot.highlighted && 'bg-warning/10 text-warning border-warning/30',
            !slot.available && 'cursor-not-allowed opacity-50'
          )}
          onClick={() => slot.available && onTimeSelect(slot.time)}
        >
          {extractTime(slot.time)}
        </Button>
      ))}
    </div>
  )
}
