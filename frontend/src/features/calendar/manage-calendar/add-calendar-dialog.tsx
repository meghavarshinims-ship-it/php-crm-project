'use client'

import { useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useParams } from '@tanstack/react-router'
import { AlertCircle, CirclePlus, Loader, X } from 'lucide-react'
import { usePermissionStore } from '@/stores/permissionStore'
import { toast } from '@/lib/toast-utils'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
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
import { SearchableSelect } from '@/components/ui/searchable-dropdown'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useDebounce } from '@/features/media-storage/hooks/useDebounce'
import { useCreateCalendar } from '../hooks/useCreateCalendar'
import { useListTeamMembers } from '../hooks/useListTeamMember'
import { CALENDAR_TYPE } from '../types'

import { useTranslation } from 'react-i18next'

// const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

interface CompanyTimezone {
  id: number
  name: string
  offset: string | null
  abbreviation: string | null
}

interface AddCalendarModalProps {
  timeZone: CompanyTimezone | null
}

export default function AddCalendarModal({ timeZone }: AddCalendarModalProps) {
  const { t } = useTranslation()
  const { identifier } = useParams({
    from: '/$identifier/_authenticated/calendar/',
  })

  const calendarFormSchema = z
    .object({
      calendarName: z
        .string()
        .min(1, t('calendar.validation.calendar_name_required'))
        .min(3, t('calendar.validation.calendar_name_min'))
        .max(50, t('calendar.validation.calendar_name_max')),
      teamMember: z.string().min(1, t('calendar.validation.team_member_required')),
      description: z
        .string()
        .min(1, t('calendar.validation.description_required'))
        .min(10, t('calendar.validation.description_min'))
        .max(500, t('calendar.validation.description_max')),
      customUrl: z.string().optional(),
      meetingDuration: z
        .string()
        .min(1, t('calendar.validation.meeting_duration_required'))
        .refine((val) => {
          const num = Number.parseInt(val, 10)
          return !isNaN(num) && num > 0 && num <= 480
        }, t('calendar.validation.meeting_duration_invalid')),
      durationType: z.enum(['minutes', 'hour'], {
        required_error: t('calendar.validation.duration_type_required'),
      }),
      selectedDays: z
        .array(z.string())
        .min(1, t('calendar.validation.days_required'))
        .refine(
          (days) => days.some((day) => !['Sun', 'Sat'].includes(day)),
          t('calendar.validation.weekday_required')
        ),
      startTime: z
        .string()
        .min(1, t('calendar.validation.start_time_required'))
        .regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, t('calendar.validation.invalid_time_format')),
      endTime: z
        .string()
        .min(1, t('calendar.validation.end_time_required'))
        .regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, t('calendar.validation.invalid_time_format')),
      type: z.enum(['Personal', 'Event'], {
        required_error: t('calendar.validation.calendar_type_required'),
      }),
    })
    .refine(
      (data) => {
        // Validate that end time is after start time
        if (data.startTime && data.endTime) {
          const [startHour, startMin] = data.startTime.split(':').map(Number)
          const [endHour, endMin] = data.endTime.split(':').map(Number)
          const startMinutes = startHour * 60 + startMin
          const endMinutes = endHour * 60 + endMin
          return endMinutes > startMinutes
        }
        return true
      },
      {
        message: t('calendar.validation.end_time_after_start'),
        path: ['endTime'],
      }
    )

  type CalendarFormData = z.infer<typeof calendarFormSchema>

  const { mutateAsync: createCalendar, isPending: isCreating } =
    useCreateCalendar()
  const [open, setOpen] = useState(false)
  const form = useForm<CalendarFormData>({
    resolver: zodResolver(calendarFormSchema),
    defaultValues: {
      calendarName: '',
      teamMember: '',
      description: '',
      customUrl: '',
      meetingDuration: '',
      durationType: 'minutes',
      selectedDays: [],
      startTime: '',
      endTime: '',
      type: undefined,
    },
  })

  const [searchValue, setSearchValue] = useState('')
  const { i18n } = useTranslation()
  // Debounce search value to avoid too many API calls
  const debouncedSearchValue = useDebounce(searchValue, 500) // 300ms delay

  // Fetch team members using the debounced search value
  const { data: teamMember, isLoading: teamMemberLoading } = useListTeamMembers(
    {
      q: debouncedSearchValue,
      lang: i18n.language,
    }
  )

  const handleDayToggle = (dayId: string, checked: boolean) => {
    const currentDays = form.getValues('selectedDays')
    const newDays = checked
      ? [...currentDays, dayId]
      : currentDays.filter((d) => d !== dayId)

    form.setValue('selectedDays', newDays)
    form.trigger('selectedDays') // Trigger validation
  }

  // const handleSubmit = async (e: React.FormEvent) => {
  //   e.preventDefault()
  //   try {
  //     const schedule: Record<string, any> = {}

  //     formData.selectedDays.forEach((day) => {
  //       if (!schedule[day]) {
  //         schedule[day] = []
  //       }
  //       schedule[day].push({
  //         start_time: formData.startTime,
  //         end_time: formData.endTime,
  //       })
  //     })

  //     const payload = {
  //       type: formData.type as CALENDAR_TYPE,
  //       name: formData.calendarName,
  //       custom_url: formData?.calendarName?.replace(/\s+/g, '-').toLowerCase(),
  //       meeting_duration: `${formData.meetingDuration} ${formData.durationType}`,
  //       description: formData.description,
  //       team_member_id: parseInt(formData.teamMember, 10),
  //       weekly_availability: schedule,
  //     }

  //     await createCalendar(payload)

  //     toast.success(`Calendar created successfully!`, { duration: 2000 })
  //   } catch (error) {
  //     toast.error(`Calendar creation failed!`, { duration: 2000 })
  //   } finally {
  //     setOpen(false) // close
  //   }
  // }

  // const handleCancel = () => {
  //   setOpen(false)
  // }

  const handleSubmit = async (data: CalendarFormData) => {
    try {
      const schedule: Record<string, any> = {}

      data.selectedDays.forEach((day) => {
        if (!schedule[day]) {
          schedule[day] = []
        }
        schedule[day].push({
          start_time: data.startTime,
          end_time: data.endTime,
        })
      })

      const payload = {
        type: data.type as CALENDAR_TYPE,
        name: data.calendarName,
        custom_url: `/${identifier}/widget/booking/${data.calendarName.replace(/\s+/g, '-').toLowerCase()}`,
        meeting_duration: `${data.meetingDuration} ${data.durationType}`,
        description: data.description,
        team_member_id: Number.parseInt(data.teamMember, 10),
        weekly_availability: schedule,
        timezone_id: timeZone?.id ?? null,
      }

      await createCalendar(payload)

      toast.success(t('calendar.calendar_created_success'), { duration: 2000 })
      form.reset() // Reset form after successful submission
    } catch (error) {
      toast.error(t('calendar.calendar_creation_failed'), { duration: 2000 })
    } finally {
      setOpen(false) // close
    }
  }

  const handleCancel = () => {
    form.reset()
    setOpen(false)
  }

  const calendarName = form.watch('calendarName')
  const permission = usePermissionStore((state) => state.permissions)
  const weekDays = [
    { key: 'Sun', label: t('days.Sun') },
    { key: 'Mon', label: t('days.Mon') },
    { key: 'Tue', label: t('days.Tue') },
    { key: 'Wed', label: t('days.Wed') },
    { key: 'Thu', label: t('days.Thu') },
    { key: 'Fri', label: t('days.Fri') },
    { key: 'Sat', label: t('days.Sat') },
  ];
  // const weekDays = [t('days.Sun'), t('days.Mon'), t('days.Tue'), t('days.Wed'), t('days.Thu'), t('days.Fri'), t('days.Sat')] // ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const MandatoryLabel = ({ text }: { text: string }) => (
    <FormLabel>
      {text} <span className='text-destructive'>*</span>
    </FormLabel>
  )
  return (
    <Dialog
      open={open}
      onOpenChange={(open) => {
        if (!open) form.reset()
        setOpen(open)
      }}
    >
      <DialogTrigger asChild>
        {permission.includes('settings.calendar_master.add') && (
          <Button>
            <CirclePlus className='h-4 w-4' />
            {t('common.add')}
          </Button>
        )}
      </DialogTrigger>

      <DialogContent
        hideClose
        className='flex max-h-[90vh] flex-col p-0 bg-white w-[95vw] rounded-2xl md:max-w-[85%] lg:max-w-[900px] xl:max-w-[1024px] overflow-hidden'
      >
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className='flex max-h-[90vh] flex-col overflow-hidden'
          >
            <DialogHeader className='flex-shrink-0 px-3 lg:px-6 py-4'>
              <div className='flex items-center justify-between'>
                <DialogTitle>{t('calendar.create_calendar')}</DialogTitle>
                <Button
                  type='button'
                  variant={'ghost'}
                  size={'icon'}
                  onClick={handleCancel}
                >
                  <X className='h-5 w-5' />
                </Button>
              </div>
            </DialogHeader>

            <div className='min-h-0 flex-1 space-y-8 overflow-y-auto px-3 lg:px-6 py-4'>
              {/* Calendar Name and Team Member Row */}
              <div className='grid grid-cols-1 items-start gap-6 lg:grid-cols-3'>
                <FormField
                  control={form.control}
                  name='calendarName'
                  render={({ field }) => (
                    <FormItem className='flex h-full flex-col'>
                      <MandatoryLabel text={t('calendar.calendar_name')} />
                      <FormControl>
                        <Input placeholder={t('calendar.enter_calendar_name')} {...field} />
                      </FormControl>
                      <FormMessage className='text-xs text-destructive' />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name='teamMember'
                  render={({ field }) => (
                    <FormItem className='flex h-full flex-col'>
                      <MandatoryLabel text={t('calendar.select_team_member')} />
                      <FormControl>
                        <SearchableSelect
                          value={field.value}
                          onValueChange={field.onChange}
                          placeholder={t('calendar.select_team_member')}
                          searchPlaceholder={t('calendar.search_team_members')}
                          emptyMessage={t('calendar.no_team_member_found')}
                          className={cn(
                            'w-full',
                            form.formState.errors.teamMember &&
                            'border-destructive'
                          )}
                          onSearch={async (value) => {
                            setSearchValue(value)
                            return []
                          }}
                          searchResults={
                            teamMember?.data?.map((el) => ({
                              label: `${el.first_name ?? 'Unknown'} ${el.last_name ?? ''}`,
                              value: el.id?.toString(),
                            })) ?? []
                          }
                          isLoading={teamMemberLoading}
                          debounceMs={300}
                        />
                      </FormControl>
                      <FormMessage className='text-xs text-destructive' />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name='type'
                  render={({ field }) => (
                    <FormItem className='flex h-full flex-col'>
                      <MandatoryLabel text={t('calendar.calendar_type')} />
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className='w-full [&>svg]:!text-black [&>svg]:opacity-100'>
                            <SelectValue placeholder={t('calendar.select_type')} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value='Personal'>{t('calendar.personal')}</SelectItem>
                          <SelectItem value='Event'>{t('calendar.event')}</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage className='text-xs text-destructive' />
                    </FormItem>
                  )}
                />
              </div>

              {/* Description */}
              <FormField
                control={form.control}
                name='description'
                render={({ field }) => (
                  <FormItem>
                    <MandatoryLabel text={t('calendar.description')} />
                    <FormControl>
                      <Textarea
                        placeholder={t('calendar.enter_description')}
                        className='min-h-[120px] w-full resize-none'
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Custom URL and Meeting Duration Row */}
              <div className='grid grid-cols-1 gap-6 lg:grid-cols-12'>
                <div className='space-y-2 lg:col-span-8'>
                  <Label htmlFor='customUrl'>{t('calendar.custom_url')}</Label>
                  {/* <div className='flex'>
                    <div className='border-muted flex items-center rounded-l-md border border-r-0 pl-2 text-sm text-gray-500'>
                      /{identifier}/widget/bookings/
                    </div>
                    <Input
                      id='customUrl'
                      placeholder='Enter URL'
                      value={
                        calendarName?.replace(/\s+/g, '-').toLowerCase() || ''
                      }
                      disabled
                      className='rounded-l-none border-l-0 pl-1 focus:border-l'
                    />
                  </div> */}
                  <div className='flex items-stretch'>
                    <div className='flex items-center rounded-l-md border border-r-0 border-gray-300 bg-gray-50 px-3 text-sm text-gray-500'>
                      /{identifier}/widget/bookings/
                    </div>
                    <Input
                      id='customUrl'
                      placeholder={t('calendar.enter_url')}
                      value={
                        calendarName?.replace(/\s+/g, '-').toLowerCase() || ''
                      }
                      disabled
                      className='rounded-l-none border-l-0 focus-visible:border-l-0 focus-visible:ring-offset-0 h-auto'
                    />
                  </div>
                </div>

                <div className='space-y-2 lg:col-span-4'>
                  <MandatoryLabel text={t('calendar.duration')} />

                  {/* Outer wrapper handles the border */}
                  <div
                    className={cn(
                      'flex items-stretch overflow-hidden rounded-md border transition-colors',
                      form.formState.errors.meetingDuration ||
                        form.formState.errors.durationType
                        ? 'border-destructive' // red border when error
                        : 'border-gray-300' // normal gray border
                    )}
                  >
                    {/* Input field (no border itself) */}
                    <FormField
                      control={form.control}
                      name='meetingDuration'
                      render={({ field }) => (
                        <FormItem className='flex-1'>
                          <FormControl>
                            <Input
                              placeholder={t('calendar.enter_duration')}
                              className={cn(
                                'rounded-none border-0 focus-visible:ring-0 focus-visible:ring-offset-0',
                                (form.formState.errors.meetingDuration ||
                                  form.formState.errors.durationType) &&
                                'text-destructive'
                              )}
                              {...field}
                              onChange={(e) => {
                                // remove non-numeric characters
                                const value = e.target.value.replace(
                                  /[^0-9]/g,
                                  ''
                                )
                                field.onChange(value)
                              }}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    {/* Select field (no border itself) */}
                    <FormField
                      control={form.control}
                      name='durationType'
                      render={({ field }) => (
                        <FormItem>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger
                                className={cn(
                                  'w-32 rounded-none border-0 focus-visible:ring-0 focus-visible:ring-offset-0 [&>svg]:!text-black [&>svg]:opacity-100'
                                )}
                              >
                                <SelectValue placeholder='Minutes' />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value='minutes'>{t('calendar.minutes')}</SelectItem>
                              <SelectItem value='hour'>{t('calendar.hours')}</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Unified error message */}
                  {(form.formState.errors.meetingDuration ||
                    form.formState.errors.durationType) && (
                      <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                        <AlertCircle className='h-4 w-4' />
                        {form.formState.errors.meetingDuration?.message ||
                          form.formState.errors.durationType?.message}
                      </p>
                    )}
                </div>
              </div>

              {/* Booking Availability */}
              <div className='space-y-4'>
                <div>
                  <h3 className='text-primary text-lg font-medium'>
                    {t('calendar.booking_availability')}
                  </h3>
                  <p className='text-sm text-[#64748B]'>{timeZone?.name}</p>
                </div>

                <div className='space-y-4'>
                  <div className='flex flex-col md:flex-row md:flex-wrap items-start justify-between gap-4'>
                    {/* Days of Week */}
                    <div className='mt-2 flex flex-1 flex-wrap justify-start lg:justify-around gap-2 lg:gap-4'>
                      {weekDays.map(({ key, label }) => (
                        <div key={key} className="flex items-center space-x-2">
                          <Checkbox
                            id={key}
                            checked={form.watch('selectedDays').includes(key)}
                            onCheckedChange={(checked) =>
                              handleDayToggle(key, checked as boolean)
                            }
                          />
                          <Label
                            htmlFor={key}
                            className="cursor-pointer text-sm leading-none font-medium"
                          >
                            {label}
                          </Label>
                        </div>
                      ))}
                    </div>

                    {/* Time Range */}
                    <div className='flex items-start gap-2'>
                      <FormField
                        control={form.control}
                        name='startTime'
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                type='time'
                                className='w-28 pr-8'
                                onClick={(e) => {
                                  e.currentTarget.showPicker?.()
                                }}
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <span className='mt-2 text-sm text-gray-500'>to</span>
                      <FormField
                        control={form.control}
                        name='endTime'
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                type='time'
                                className='w-28 pr-8'
                                onClick={(e) => {
                                  e.currentTarget.showPicker?.()
                                }}
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                  {(form.formState.errors.selectedDays ||
                    form.formState.errors.startTime ||
                    form.formState.errors.endTime) && (
                      <div className='space-y-1'>
                        {form.formState.errors.selectedDays && (
                          <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                            <AlertCircle className='h-4 w-4' />
                            {form.formState.errors.selectedDays.message}
                          </p>
                        )}
                      </div>
                    )}
                </div>
              </div>

              {/* Action Buttons */}
            </div>
            <DialogFooter className='flex-shrink-0 border-t px-3 lg:px-6 py-4'>
              <div className='flex flex-col gap-3 pt-2 md:pt-6 sm:flex-row sm:justify-end'>
                <Button
                  type='button'
                  variant='outline'
                  onClick={handleCancel}
                >
                  {t('calendar.cancel')}
                </Button>
                <Button type='submit' disabled={isCreating}>
                  {isCreating && <Loader className='h-4 w-4 animate-spin' />}
                  {t('calendar.submit')}
                </Button>
              </div>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
