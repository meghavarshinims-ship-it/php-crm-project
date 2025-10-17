import { differenceInMinutes, format, parse } from 'date-fns'
import { useSearch } from '@tanstack/react-router'
import { Calendar, Clock, Globe, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useGetAppointment } from '../../hooks/useGetAppointment'

export default function MeetingScheduled() {
  const { appointment_id } = useSearch({
    from: '/$identifier/widget/booking/$calendarName/success/',
  })

  const { data: appointment, isLoading } = useGetAppointment(
    appointment_id as string
  )

  console.log('Appointment Data:', appointment, isLoading)

  if (isLoading) {
    return (
      <main className='bg-background flex min-h-screen items-center justify-center px-4 py-8'>
        <div className='w-full max-w-2xl'>
          {/* Icon Skeleton */}
          <div className='mb-8 flex justify-center'>
            <div className='bg-muted h-20 w-20 animate-pulse rounded-full' />
          </div>

          {/* Heading Skeleton */}
          <div className='mb-6 space-y-3'>
            <div className='bg-muted mx-auto h-10 w-3/4 animate-pulse rounded-lg' />
          </div>

          {/* Description Skeleton */}
          <div className='mb-12 space-y-2'>
            <div className='bg-muted h-4 w-full animate-pulse rounded-lg' />
            <div className='bg-muted h-4 w-full animate-pulse rounded-lg' />
            <div className='bg-muted mx-auto h-4 w-5/6 animate-pulse rounded-lg' />
          </div>

          {/* Meeting Details Card Skeleton */}
          <div className='border-border bg-card mb-12 rounded-lg border p-6 md:p-8'>
            <div className='space-y-4'>
              {/* Duration Skeleton */}
              <div className='flex items-center gap-4'>
                <div className='bg-muted h-5 w-5 flex-shrink-0 animate-pulse rounded' />
                <div className='bg-muted h-5 w-24 animate-pulse rounded-lg' />
              </div>

              {/* Date and Time Skeleton */}
              <div className='flex items-center gap-4'>
                <div className='bg-muted h-5 w-5 flex-shrink-0 animate-pulse rounded' />
                <div className='bg-muted h-5 w-48 animate-pulse rounded-lg' />
              </div>

              {/* Timezone Skeleton */}
              <div className='flex items-center gap-4'>
                <div className='bg-muted h-5 w-5 flex-shrink-0 animate-pulse rounded' />
                <div className='bg-muted h-5 w-40 animate-pulse rounded-lg' />
              </div>
            </div>
          </div>

          {/* Calendar Integration Buttons Skeleton */}
          <div className='mb-6 flex flex-col flex-wrap justify-center gap-4 sm:flex-row'>
            {/* Google Calendar Button Skeleton */}
            <div className='border-border flex w-full items-center justify-center gap-3 rounded-lg border px-6 py-3 sm:w-auto'>
              <div className='bg-muted h-5 w-5 flex-shrink-0 animate-pulse rounded' />
              <div className='bg-muted h-5 w-32 animate-pulse rounded-lg' />
            </div>

            {/* Outlook Calendar Button Skeleton */}
            <div className='border-border flex w-full items-center justify-center gap-3 rounded-lg border px-6 py-3 sm:w-auto'>
              <div className='bg-muted h-5 w-5 flex-shrink-0 animate-pulse rounded' />
              <div className='bg-muted h-5 w-32 animate-pulse rounded-lg' />
            </div>
          </div>

          {/* iCloud Calendar Button Skeleton */}
          <div className='flex justify-center'>
            <div className='border-border flex w-full items-center justify-center gap-3 rounded-lg border px-6 py-3 sm:w-auto'>
              <div className='bg-muted h-5 w-5 flex-shrink-0 animate-pulse rounded' />
              <div className='bg-muted h-5 w-32 animate-pulse rounded-lg' />
            </div>
          </div>
        </div>
      </main>
    )
  }

  if (!appointment) {
    return (
      <main className='bg-background flex min-h-screen items-center justify-center px-4 py-8'>
        <div className='w-full max-w-2xl'>
          <div className='text-muted-foreground py-8 text-center'>
            Appointment not found.
          </div>
        </div>
      </main>
    )
  }

  const start = parse(appointment.start_time, 'MMM d, yyyy hh:mm a', new Date())
  const end = parse(appointment.end_time, 'MMM d, yyyy hh:mm a', new Date())

  const duration = differenceInMinutes(end, start)

  return (
    <main className='bg-background flex min-h-screen items-center justify-center px-4 py-8'>
      <div className='w-full max-w-2xl'>
        {/* Icon */}
        <div className='mb-8 flex justify-center'>
          <div className='flex h-20 w-20 items-center justify-center rounded-full bg-blue-100'>
            <Mail className='h-10 w-10 text-blue-600' strokeWidth={1.5} />
          </div>
        </div>

        {/* Heading */}
        <h1 className='text-foreground mb-6 text-center text-3xl font-bold md:text-4xl'>
          Your Meeting has been Scheduled
        </h1>

        {/* Description */}
        <p className='text-muted-foreground mb-12 text-center text-base leading-relaxed md:text-lg'>
          Thank you for your appointment request. We will contact you shortly to
          confirm your request. Please call our office at if you have any
          questions.
        </p>

        {/* Meeting Details Card */}
        <div className='border-border bg-card mb-12 rounded-lg border p-6 md:p-8'>
          <div className='space-y-4'>
            {/* Duration */}
            <div className='flex items-center gap-4'>
              <Clock
                className='text-muted-foreground h-5 w-5 flex-shrink-0'
                strokeWidth={1.5}
              />
              <span className='text-foreground font-medium'>
                {duration} Mins
              </span>
            </div>

            {/* Date and Time */}
            <div className='flex items-center gap-4'>
              <Calendar
                className='text-muted-foreground h-5 w-5 flex-shrink-0'
                strokeWidth={1.5}
              />
              <span className='text-foreground'>
                {format(new Date(appointment?.start_time), 'hh:mm a')} -{' '}
                {format(new Date(appointment?.end_time), 'hh:mm a')} ,{' '}
                {format(new Date(appointment?.start_time), 'EEE, MMM d, yyyy')}
              </span>
            </div>

            {/* Timezone */}
            <div className='flex items-center gap-4'>
              <Globe
                className='text-muted-foreground h-5 w-5 flex-shrink-0'
                strokeWidth={1.5}
              />
              <span className='text-foreground'>
                {appointment?.user_timezone}
              </span>
            </div>
          </div>
        </div>

        {/* Calendar Integration Buttons */}
        <div className='mb-6 flex flex-col flex-wrap justify-center gap-4 sm:flex-row'>
          {/* Google Calendar */}
          <Button
            variant={'ghost'}
            size='lg'
            className='border-border hover:bg-secondary flex h-12 items-center justify-center gap-3 rounded-lg border px-6 py-3 transition-colors'
          >
            <img
              src='https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Google_Calendar_icon_%282020%29.svg/512px-Google_Calendar_icon_%282020%29.svg.png'
              className='h-5 w-5'
            />
            <span className='text-foreground font-medium'>Google Calendar</span>
          </Button>

          {/* Outlook Calendar */}
          <Button
            variant={'ghost'}
            size='lg'
            className='border-border hover:bg-secondary flex h-12 items-center justify-center gap-3 rounded-lg border px-6 py-3 transition-colors'
          >
            <img
              src='https://avatars.slack-edge.com/2021-03-10/1838871109573_71ad0844bfc452d4fb6e_512.png'
              className='h-5 w-5'
            />
            <span className='text-foreground font-medium'>
              Outlook Calendar
            </span>
          </Button>
        </div>

        {/* iCloud Calendar */}
        <div className='flex justify-center'>
          <Button
            variant={'ghost'}
            size='lg'
            className='border-border hover:bg-secondary flex h-12 items-center justify-center gap-3 rounded-lg border px-6 py-3 transition-colors'
          >
            <img
              src='https://cdn0.iconfinder.com/data/icons/apple-apps/100/Apple_Mail-512.png'
              className='h-5 w-5'
            />
            <span className='text-foreground font-medium'>iCloud Calendar</span>
          </Button>
        </div>
      </div>
    </main>
  )
}
