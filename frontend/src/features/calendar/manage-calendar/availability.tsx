'use client'

import { useEffect } from 'react'
import { z } from 'zod'
import { useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Loader2, Plus, Trash2 } from 'lucide-react'
import { toast } from '@/lib/toast-utils'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useUpdateAvailability } from '../hooks/useUpdateAvailability'
import { ICalendar } from '../types'
import { useTranslation } from 'react-i18next'

const daysOfWeek = [
  { key: 'saturday', label: 'Saturday' },
  { key: 'monday', label: 'Monday' },
  { key: 'tuesday', label: 'Tuesday' },
  { key: 'wednesday', label: 'Wednesday' },
  { key: 'thursday', label: 'Thursday' },
  { key: 'friday', label: 'Friday' },
  { key: 'sunday', label: 'Sunday' },
]

export default function AvailabilityScheduler({
  id,
  availability,
  slot_interval,
  meeting_duration,
  timezone = '',
}: {
  id: string
  availability: ICalendar['weekly_availability']
  slot_interval?: ICalendar['slot_interval']
  meeting_duration?: ICalendar['meeting_duration']
  slot_interval_type?: string
  meeting_duration_type?: string
  timezone?: string
}) {
  const { t } = useTranslation()

  const timeSlotSchema = z
    .object({
      startTime: z
        .string()
        .min(1, t('calendar.validation.start_time_required'))
        .regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, t('calendar.validation.invalid_time_format')),
      endTime: z
        .string()
        .min(1, t('calendar.validation.end_time_required'))
        .regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, t('calendar.validation.invalid_time_format')),
    })
    .refine(
      (data) => {
        const [startHour, startMin] = data.startTime.split(':').map(Number)
        const [endHour, endMin] = data.endTime.split(':').map(Number)
        return endHour * 60 + endMin > startHour * 60 + startMin
      },
      {
        message: t('calendar.validation.end_time_after_start'),
        path: ['endTime'],
      }
    )

  const dayAvailabilitySchema = z.object({
    day: z.string(),
    isAvailable: z.boolean(),
    timeSlots: z
      .array(timeSlotSchema)
      .refine(
        (timeSlots) => !hasOverlap(timeSlots),
        t('calendar.validation.overlap_error')
      ),
  })

  const availabilitySchema = z
    .object({
      timezone: z.string().min(1, t('calendar.validation.timezone_required')),
      weeklyAvailability: z.array(dayAvailabilitySchema),
      meetingDuration: z
        .string()
        .min(1, t('calendar.validation.meeting_duration_required'))
        .refine((val) => !isNaN(Number(val)) && Number(val) > 0, {
          message: t('calendar.validation.positive_number'),
        }),
      durationType: z.enum(['minutes', 'hours'], {
        required_error: t('calendar.validation.duration_type_required'),
      }),
      slotInterval: z
        .string()
        .min(1, t('calendar.validation.slot_interval_required'))
        .refine((val) => !isNaN(Number(val)) && Number(val) > 0, {
          message: t('calendar.validation.positive_number'),
        }),
      slotIntervalType: z.enum(['minutes', 'hours'], {
        required_error: t('calendar.validation.slot_interval_type_required'),
      }),
    })
    .refine(
      (data) =>
        data.weeklyAvailability.some(
          (day) => day.isAvailable && day.timeSlots.length > 0
        ),
      {
        message: t('calendar.validation.at_least_one_day_available'),
        path: ['weeklyAvailability'],
      }
    )

  type AvailabilityForm = z.infer<typeof availabilitySchema>

  const form = useForm<AvailabilityForm>({
    resolver: zodResolver(availabilitySchema),
    defaultValues: {
      meetingDuration: '',
      durationType: 'minutes',
      slotInterval: '',
      slotIntervalType: 'minutes',
      timezone: 'GMT+04:00 Asia/Dubai (+04)',
      weeklyAvailability: daysOfWeek.map((day, index) => ({
        day: day.key,
        isAvailable: false, // Saturday + Sunday disabled
        timeSlots: ![0, 6].includes(index)
          ? [{ startTime: '08:00', endTime: '09:00' }]
          : [],
      })),
    },
  })

  const { fields, update } = useFieldArray({
    control: form.control,
    name: 'weeklyAvailability',
  })

  useEffect(() => {
    if (availability) {
      const converted = convertFromWeeklyAvailability({
        weekly_availability: availability,
      })
      form.reset({
        ...form.getValues(),
        weeklyAvailability: converted,
        slotInterval:
          typeof slot_interval === 'string'
            ? slot_interval.split(' ')[0]
            : slot_interval?.value?.toString(),
        slotIntervalType:
          typeof slot_interval === 'string'
            ? (slot_interval.split(' ')[1] as 'minutes') || 'hours'
            : (slot_interval?.unit as 'minutes') || 'hours',
        meetingDuration:
          typeof meeting_duration === 'string'
            ? meeting_duration.split(' ')[0]
            : meeting_duration?.value?.toString(),
        durationType:
          ((typeof meeting_duration === 'string'
            ? meeting_duration.split(' ')[1]
            : meeting_duration?.unit) as 'minutes') || 'hours',
      })
    }
  }, [availability])

  const { mutateAsync: updateAvailability, isPending: isUpdating } =
    useUpdateAvailability()

  const addTimeSlot = (dayIndex: number) => {
    const currentDay = form.getValues(`weeklyAvailability.${dayIndex}`)
    update(dayIndex, {
      ...currentDay,
      timeSlots: [
        ...currentDay.timeSlots,
        { startTime: '08:00', endTime: '09:00' },
      ],
    })
  }

  // const copyTimeSlot = (dayIndex: number, slotIndex: number) => {
  //   const currentDay = form.getValues(`weeklyAvailability.${dayIndex}`)
  //   const slotToCopy = currentDay.timeSlots[slotIndex]
  //   update(dayIndex, {
  //     ...currentDay,
  //     timeSlots: [...currentDay.timeSlots, { ...slotToCopy }],
  //   })
  // }

  const removeTimeSlot = (dayIndex: number, slotIndex: number) => {
    const currentDay = form.getValues(`weeklyAvailability.${dayIndex}`)
    update(dayIndex, {
      ...currentDay,
      timeSlots: currentDay.timeSlots.filter((_, i) => i !== slotIndex),
    })
  }

  const toggleDayAvailability = (dayIndex: number, isAvailable: boolean) => {
    const currentDay = form.getValues(`weeklyAvailability.${dayIndex}`)
    update(dayIndex, {
      ...currentDay,
      isAvailable,
      timeSlots: !isAvailable
        ? []
        : currentDay.timeSlots.length === 0
          ? [{ startTime: '08:00', endTime: '09:00' }]
          : currentDay.timeSlots,
    })
  }

  const onSubmit = (data: AvailabilityForm) => {
    console.log('Availability data:', data)
    updateAvailability({
      calendarId: id,
      updatedData: {
        timezone_id: 1,
        weekly_availability: convertToWeeklyAvailability(
          data.weeklyAvailability
        ).weekly_availability,
        slot_interval: `${data.slotInterval} ${data.slotIntervalType}`,
        meeting_duration: `${data.meetingDuration} ${data.durationType}`,
      },
    })
      .then(() => {
        toast.success(t('calendar.calendar_updated_success'), { duration: 3000 })
      })
      .catch((error) => {
        toast.error(`${t('calendar.update_availability_failed')}: ${error.message}`, {
          duration: 3000,
        })
      })
  }

  return (
    <div>
      {t('calendar.my_availability')}
      <p className='text-muted-foreground text-sm'>{timezone}</p>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4 pr-2'>
          {fields.map((fieldArrayItem, dayIndex) => {
            const dayData = form.watch(`weeklyAvailability.${dayIndex}`)

            return (
              <div
                key={fieldArrayItem.id}
                className='flex flex-col sm:flex-row items-start gap-2 sm:gap-4 py-1 last:border-b-0'
              >
                {/* Day checkbox */}
                <div className='flex min-w-[120px] items-center space-x-3'>
                  <FormField
                    control={form.control}
                    name={`weeklyAvailability.${dayIndex}.isAvailable`}
                    render={({ field }) => (
                      <FormItem className='flex items-center space-x-2'>
                        <FormControl>
                          <Checkbox
                            // disabled={[0, 6].includes(dayIndex)}
                            checked={field.value}
                            onCheckedChange={(checked) =>
                              toggleDayAvailability(
                                dayIndex,
                                checked as boolean
                              )
                            }
                          />
                        </FormControl>
                        <Label className='text-sm font-medium'>
                          {t(`days.${fieldArrayItem.day}`)}
                        </Label>
                      </FormItem>
                    )}
                  />
                </div>

                {/* Time slots */}
                <div className='flex-1'>
                  {!dayData.isAvailable ? (
                    <div className='text-muted-foreground flex items-center text-sm'>
                      {t('calendar.unavailable')}
                    </div>
                  ) : (
                    <div className='space-y-2'>
                      {dayData.timeSlots.map((_, slotIndex) => (
                        <div
                          key={slotIndex}
                          className='flex items-center gap-2 sm:gap-3'
                        >
                          {/* Start time */}
                          <FormField
                            control={form.control}
                            name={`weeklyAvailability.${dayIndex}.timeSlots.${slotIndex}.startTime`}
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <Input
                                    type='time'
                                    className='w-28 sm:w-32 border-blue-200 focus:border-blue-400'
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <span className='text-muted-foreground text-sm'>
                            {t('calendar.to')}
                          </span>

                          {/* End time */}
                          <FormField
                            control={form.control}
                            name={`weeklyAvailability.${dayIndex}.timeSlots.${slotIndex}.endTime`}
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <Input
                                    type='time'
                                    className='w-28 sm:w-32 border-blue-200 focus:border-blue-400'
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          {form.formState.errors.weeklyAvailability &&
                            form.formState.errors.weeklyAvailability[
                            dayIndex
                            ] &&
                            form.formState.errors.weeklyAvailability[dayIndex]
                              .timeSlots?.root?.message && (
                              <span className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                                <AlertCircle className='h-4 w-4' />
                                {
                                  form.formState.errors.weeklyAvailability[
                                    dayIndex
                                  ].timeSlots?.root?.message
                                }
                              </span>
                            )}
                          {/* Row actions */}
                          <div className='flex items-center gap-1'>
                            {/* <Button
                              type='button'
                              variant='ghost'
                              size='sm'
                              onClick={() => copyTimeSlot(dayIndex, slotIndex)}
                              className='h-8 w-8 p-0'
                            >
                              <Copy className='h-4 w-4' />
                            </Button> */}
                            <Button
                              type='button'
                              variant='ghost'
                              size='sm'
                              onClick={() =>
                                removeTimeSlot(dayIndex, slotIndex)
                              }
                              className='h-8 w-8 p-0 text-red-500 hover:text-red-700'
                            >
                              <Trash2 className='h-4 w-4' />
                            </Button>
                          </div>
                        </div>
                      ))}

                      {/* Add new slot */}
                      <Button
                        type='button'
                        variant='ghost'
                        size='sm'
                        onClick={() => addTimeSlot(dayIndex)}
                        className='mt-1 h-8 w-8 p-0'
                      >
                        <Plus className='h-4 w-4' />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )
          })}

          {/* Error */}
          {form.formState.errors.weeklyAvailability && (
            <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
              <AlertCircle className='h-4 w-4' />
              {form.formState.errors.weeklyAvailability?.root?.message}
            </p>
          )}

          <hr className='my-6 border-gray-300' />

          <div className='grid grid-cols-2 gap-2 sm:gap-4'>
            {/* Slot Interval */}
            <div>
              <FormField
                control={form.control}
                name='slotInterval'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel htmlFor='slotInterval'>{t('calendar.slot_interval')}</FormLabel>
                    <div className='flex'>
                      <FormControl>
                        <Input
                          id='slotInterval'
                          type='number'
                          placeholder={t('calendar.enter_duration')}
                          {...field}
                          className='rounded-r-none border-r-0 px-1.5 sm:px-2'
                        />
                      </FormControl>

                      <FormField
                        control={form.control}
                        name='slotIntervalType'
                        render={({ field }) => (
                          <FormControl>
                            <Select
                              value={field.value}
                              onValueChange={field.onChange}
                            >
                              <SelectTrigger className='w-28 sm:w-32 rounded-l-none border-l-0 [&>svg]:!text-black [&>svg]:opacity-100'>
                                <SelectValue placeholder={t('calendar.select_unit')} />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value='minutes'>{t('calendar.minutes')}</SelectItem>
                                <SelectItem value='hours'>{t('calendar.hours')}</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormControl>
                        )}
                      />
                    </div>
                    <FormMessage /> {/* shows error for slotInterval */}
                  </FormItem>
                )}
              />
            </div>

            {/* Meeting Duration */}
            <div>
              <FormField
                control={form.control}
                name='meetingDuration'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel htmlFor='meetingDuration'>
                      {t('calendar.duration')}
                    </FormLabel>
                    <div className='flex'>
                      <FormControl>
                        <Input
                          id='meetingDuration'
                          type='number'
                          placeholder={t('calendar.enter_duration')}
                          {...field}
                          className='rounded-r-none border-r-0 px-1.5 sm:px-2'
                        />
                      </FormControl>

                      <FormField
                        control={form.control}
                        name='durationType'
                        render={({ field }) => (
                          <FormControl>
                            <Select
                              value={field.value}
                              onValueChange={field.onChange}
                            >
                              <SelectTrigger className='w-28 sm:w-32 rounded-l-none border-l-0 [&>svg]:!text-black [&>svg]:opacity-100'>
                                <SelectValue placeholder={t('calendar.select_unit')} />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value='minutes'>{t('calendar.minutes')}</SelectItem>
                                <SelectItem value='hours'>{t('calendar.hours')}</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormControl>
                        )}
                      />
                    </div>
                    <FormMessage /> {/* shows error for meetingDuration */}
                  </FormItem>
                )}
              />
            </div>
          </div>

          {/* Save */}
          <div className='mb-6 flex justify-end pt-3'>
            <Button type='submit' className='px-8' disabled={isUpdating}>
              {isUpdating ? (
                <Loader2 className='mr-2 h-4 w-4 animate-spin' />
              ) : null}
              {t('calendar.save_availability')}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}

type InputSlot = {
  startTime: string
  endTime: string
}

type InputDay = {
  day: string
  isAvailable: boolean
  timeSlots: InputSlot[]
}

type OutputSlot = {
  start_time: string
  end_time: string
}

type WeeklyAvailability = Record<string, OutputSlot[]>

function convertToWeeklyAvailability(data: InputDay[]): {
  weekly_availability: WeeklyAvailability
} {
  const result: WeeklyAvailability = {}

  data.forEach(({ day, isAvailable, timeSlots }) => {
    const shortDay = dayMap[day.toLowerCase()]
    if (isAvailable && shortDay) {
      result[shortDay] = timeSlots.map((slot) => ({
        start_time: slot.startTime,
        end_time: slot.endTime,
      }))
    }
  })

  return { weekly_availability: result }
}

const reverseDayMap: Record<string, string> = {
  Sat: 'saturday',
  Mon: 'monday',
  Tue: 'tuesday',
  Wed: 'wednesday',
  Thu: 'thursday',
  Fri: 'friday',
  Sun: 'sunday',
}

const dayMap: Record<string, string> = {
  saturday: 'Sat',
  monday: 'Mon',
  tuesday: 'Tue',
  wednesday: 'Wed',
  thursday: 'Thu',
  friday: 'Fri',
  sunday: 'Sun',
}

function convertFromWeeklyAvailability(data: {
  weekly_availability: WeeklyAvailability
}): InputDay[] {
  const result: InputDay[] = []

  // Loop over all 7 days to keep consistency
  Object.entries(reverseDayMap).forEach(([shortDay, fullDay]) => {
    const slots = data.weekly_availability[shortDay] || []
    result.push({
      day: fullDay,
      isAvailable: slots.length > 0,
      timeSlots: slots.map((slot) => ({
        startTime: slot.start_time,
        endTime: slot.end_time,
      })),
    })
  })

  return result
}

function hasOverlap(timeSlots: { startTime: string; endTime: string }[]) {
  if (timeSlots.length < 2) return false

  const sorted = [...timeSlots].sort((a, b) =>
    a.startTime.localeCompare(b.startTime)
  )

  for (let i = 0; i < sorted.length - 1; i++) {
    const currentEnd = sorted[i].endTime
    const nextStart = sorted[i + 1].startTime

    // Convert to minutes for accurate comparison
    const [currentEndHour, currentEndMin] = currentEnd.split(':').map(Number)
    const [nextStartHour, nextStartMin] = nextStart.split(':').map(Number)

    const currentEndMinutes = currentEndHour * 60 + currentEndMin
    const nextStartMinutes = nextStartHour * 60 + nextStartMin

    // Overlap occurs if current slot ends after (or at) the next slot starts
    if (currentEndMinutes > nextStartMinutes) {
      return true
    }
  }
  return false
}
