'use client'

import { useEffect, useRef, useState } from 'react'
import { format } from 'date-fns'
import { useQueryClient } from '@tanstack/react-query'
import { CalendarIcon, Loader2, LoaderCircle } from 'lucide-react'
import { toast } from 'sonner'
import { getUserLocation } from '@/api/Employee'
import { useContactStore } from '@/stores/contactStore'
import { cn } from '@/lib/utils'
import { useContacts } from '@/hooks/useContact'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { SearchableSelect as CustomSearchableSelect } from '@/components/ui/searchable-dropdown'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { TextEditorToolbar } from '@/components/commonTextEditorToolbar/RichTextEditor'
import { useUpdateAppointment } from '@/features/calendar-event/hooks/useUpdateAppointment'
import { useDebounce } from '@/features/media-storage/hooks/useDebounce'
import { createAppointment } from '../api/create-appointment'
import { getAllCalendarsList } from '../api/get-calendar'
import { getAppointmentAvailability } from '../api/get-calendar-availability'
import { useListTeamMembers } from '../hooks/useListTeamMember'
import { useListTimezones } from '../hooks/useListTimezones'

// interface TeamMember {
//   id: string
//   username: string
//   first_name: string
//   last_name: string
// }

interface Slot {
  id: string
  label: string
}

// interface SearchableSelectProps {
//   value: string
//   onChange: (val: string) => void
//   options: { id: string | number; name: string }[]
//   placeholder?: string
//   inputClass?: string
//   isCalendarSelected?: boolean
// }

// const SearchableSelect: React.FC<SearchableSelectProps> = ({
//   value,
//   onChange,
//   options,
//   placeholder = 'Select...',
//   inputClass = '',
//   isCalendarSelected,
// }) => {
//   const [search, setSearch] = useState('')

//   const filteredOptions = options.filter((o) =>
//     o.name.toLowerCase().includes(search.toLowerCase())
//   )

//   return (
//     <Select
//       value={value}
//       onValueChange={onChange}
//       disabled={!isCalendarSelected}
//     >
//       <SelectTrigger className={`${inputClass}`}>
//         <SelectValue placeholder={placeholder} />
//       </SelectTrigger>

//       <SelectContent className='min-h-[200px] p-0'>
//         {/* Sticky search input */}
//         <div className='sticky top-0 z-10 border-b border-gray-200 bg-white p-2'>
//           <Input
//             placeholder='Search...'
//             value={search}
//             onChange={(e) => {
//               e.preventDefault()
//               setSearch(e.target.value)
//             }}
//             onKeyDown={(e) => e.stopPropagation()} // Prevent Radix typeahead
//             autoFocus
//             className='w-full rounded-md border border-gray-300 px-2 py-1 text-sm focus:border-[var(--crm-btn-color)] focus:ring-0 focus-visible:border-[var(--crm-btn-color)] focus-visible:ring-0'
//           />
//         </div>

//         {/* Scrollable dropdown items */}
//         <div className='max-h-[200px] overflow-y-auto'>
//           {filteredOptions.length > 0 ? (
//             filteredOptions.map((o) => (
//               <SelectItem key={o.id} value={o.name}>
//                 {o.name}
//               </SelectItem>
//             ))
//           ) : (
//             <p className='text-muted-foreground w-full p-2 text-center text-sm'>
//               No data found
//             </p>
//           )}
//         </div>
//       </SelectContent>
//     </Select>
//   )
// }

function createAppointmentPayload(formData: any) {
  if (!formData.slot?.calendar_timezone_time) {
    throw new Error('Slot with calendar_timezone_time is required')
  }

  // helper to remove AM/PM
  const removeMeridiem = (time: string) => {
    return time.replace(/\s?(AM|PM)$/i, '')
  }

  return {
    calendar_id: formData.calendarId,
    appointment_title: formData.title,
    team_member: formData.teamMember,
    contact_id: formData.contact,
    additional_info: formData.description,
    start_time: removeMeridiem(formData.slot.calendar_timezone_time.start),
    end_time: removeMeridiem(formData.slot.calendar_timezone_time.end),
    meeting_location: formData.location,
    meeting_url: formData.meetingUrl,
    user_timezone: formData.timezone,
    person_address: formData.person_address,
    reminder_before_minutes: formData?.reminderTime,
  }
}

function DatePicker({
  isCalendarSelected,
  setDate,
  date,
}: {
  isCalendarSelected: boolean
  setDate: any
  date: any
}) {
  const [open, setOpen] = useState(false)

  const handleSelect = (selectedDate?: Date) => {
    setDate(selectedDate)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          disabled={!isCalendarSelected}
          variant='outline'
          className={`mt-1 w-full justify-start text-left font-normal`}
        >
          <CalendarIcon className='mr-2 h-4 w-4' />
          {date ? format(date, 'EEE, MMM do, yyyy') : <span>Pick a date</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className='p-0'>
        <Calendar
          mode='single'
          selected={date}
          onSelect={handleSelect} // ✅ handle selection + close
          initialFocus
          disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
        />
      </PopoverContent>
    </Popover>
  )
}

export function BookAppointmentDialog({
  open,
  onOpenChange,
  data = undefined,
  contactId = undefined,
}: {
  open: boolean
  onOpenChange: (val: boolean) => void
  data?: {
    id: string
    calendar: string
    calendarId: string
    title: string
    description: string
    teamMember: string
    contact: string
    timezone: string
    slot: {
      start_time: string
      end_time: string
      calendar_timezone_time: {
        start: string
        end: string
      }
    }
    timezoneSearch: string
    date?: string
    location: string
    meetingUrl: string
    person_address: string
    reminderTime: number
  }
  contactId?: string
}) {
  const [calendars, setCalendars] = useState<any[]>([])
  // const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [slots, setSlots] = useState<Slot[]>([])
  const [slotLoading, setSlotLoading] = useState(false)
  // const [timezone, setTimezone] = useState<any>([])
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<any>({})
  const queryClient = useQueryClient()

  // Team member search
  const [teamMemberSearch, setTeamMemberSearch] = useState('')
  const [contactSearch, setContactSearch] = useState('')
  const [timezoneSearch, setTimezoneSearch] = useState('')

  const debouncedSearchValue = useDebounce(teamMemberSearch, 500) // 300ms delay
  const debouncedContactSearchValue = useDebounce(contactSearch, 500) // 300ms delay
  const debouncedTimezoneSearch = useDebounce(timezoneSearch, 500) // 300ms delay

  // Fetch team members using the debounced search value
  const { data: teamMembersResponse, isLoading: teamMemberLoading } =
    useListTeamMembers({
      q: debouncedSearchValue,
      limit: 10,
    })
  // Fetch contacts using the debounced search value
  const { data: contactsResponse, isLoading: contactsLoading } = useContacts({
    name: debouncedContactSearchValue,
    limit: 10,
  })

  // Fetch timezones using the debounced search value
  const { data: timezonesResponse, isLoading: timezoneLoading } =
    useListTimezones({
      name: debouncedTimezoneSearch,
      limit: 10,
    })

  const [date, setDate] = useState<Date | undefined>()
  const { mutateAsync: updateAppointment } = useUpdateAppointment()
  const setIsAnyThingChangedInContactDetails = useContactStore(
    (state) => state.setIsAnyThingChangedInContactDetails
  )
  const isAnyThingChangedInContactDetails = useContactStore(
    (state) => state.isAnyThingChangedInContactDetails
  )

  const [formData, setFormData] = useState({
    calendar: '',
    calendarId: '',
    title: '',
    description: '',
    teamMember: '',
    contact: '',
    timezone: '',
    slot: {
      start_time: '',
      end_time: '',
      calendar_timezone_time: {
        start: '',
        end: '',
      },
    },
    timezoneSearch: '',
    location: '',
    meetingUrl: '',
    person_address: '',
    reminderTime: 5,
  })

  useEffect(() => {
    if (!data) {
      getUserLocation().then((res) => {
        setFormData((p) => ({
          ...p,
          timezone: res?.timezone?.name || '',
        }))
      })
    }
  }, [])

  useEffect(() => {
    if (data) {
      setFormData({
        ...data,
      })

      if (data.date) {
        setDate(new Date(data.date))
        fetchSlots(format(new Date(data.date), 'yyyy-MM-dd'), data.timezone)
      }
    }
  }, [data])

  useEffect(() => {
    if (contactId) {
      setFormData((p) => ({ ...p, contact: contactId }))
    }
  }, [contactId])

  const fetchInitialData = async () => {
    try {
      const [calendarsRes] = await Promise.allSettled([
        // getContact(),
        getAllCalendarsList(),
        // getEmployees(),
        // getAllTime(),
      ])

      // if (contactsRes.status === 'fulfilled') {
      //   const data: FormattedContact[] = transformContactData(
      //     contactsRes.value as unknown as RawContact[]
      //   )
      //   setContacts(data)
      // }

      if (calendarsRes.status === 'fulfilled') {
        console.log(calendarsRes.value, '@cal')
        setCalendars((calendarsRes.value as any)?.data)
      }

      // if (teamMembersRes.status === 'fulfilled') {
      //   setTeamMembers(teamMembersRes.value)
      // }

      // if (timezoneRes.status === 'fulfilled') {
      //   setTimezone(timezoneRes.value)
      // }
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => {
    fetchInitialData()
  }, [])

  function extractTime(datetime: string): string {
    // Split by space and take the last 2 parts (hour + AM/PM)
    const parts = datetime.split(' ')
    if (parts.length >= 2) {
      return parts.slice(1).join(' ') // returns "11:00 AM"
    }
    return datetime // fallback: return original if format unexpected
  }

  const fetchSlots = async (formattedDate: string, timezone: string) => {
    try {
      setSlotLoading(true)
      setFormData((prev) => ({ ...prev, date: formattedDate }))
      const availabilityRes = await getAppointmentAvailability(
        formData.calendarId,
        formattedDate,
        timezone
      )
      const slots = availabilityRes?.slots
      const formattedSlots = slots?.map((slot: any) => ({
        ...slot,
        start_time: extractTime(slot.start_time),
        end_time: extractTime(slot.end_time),
      }))
      setSlots(formattedSlots)

      if (
        formData?.slot?.start_time?.trim()?.length === 0 &&
        formData?.slot?.end_time?.trim()?.length === 0 &&
        formattedSlots?.length > 0
      ) {
        setFormData((p) => ({ ...p, slot: formattedSlots[0] }))
      }
    } catch (err) {
      console.error(err)
    } finally {
      setSlotLoading(false)
    }
  }

  useEffect(() => {
    if (date) {
      const formattedDate = format(date, 'yyyy-MM-dd')
      fetchSlots(formattedDate, formData.timezone)
    }
  }, [date, formData.timezone])

  // const handleSubmit = async () => {
  //     setLoading(true)
  //     const payload = createAppointmentPayload(formData)
  //     try {
  //         await createAppointment(payload)
  //         onOpenChange(false)
  //         toast.success("Appointment created successfully", { duration: 3000 })
  //     } catch (err) {
  //         console.error(err)
  //         // toast.error(`Failed! ${err}`, { duration: 3000 })
  //     } finally {
  //         setLoading(false)
  //     }
  // }
  const handleSubmit = async () => {
    const newErrors: any = {}

    if (!formData.calendarId) newErrors.calendarId = 'Please select a calendar'
    if (!formData.title) newErrors.title = 'Appointment title is required'
    if (!formData.description) newErrors.description = 'Description is required'
    if (!formData.teamMember)
      newErrors.teamMember = 'Please select a team member'
    if (!formData.contact) newErrors.contact = 'Please select a contact'
    if (!formData.timezone) newErrors.timezone = 'Please select a timezone'
    if (!date) newErrors.date = 'Please select a date'
    if (!formData.slot) newErrors.slot = 'Please select a slot'
    if (!formData.location) newErrors.location = 'Location is required'
    if (formData?.location === 'Online' && !formData.meetingUrl)
      newErrors.meetingUrl = 'Meeting URL is required'
    if (formData?.location === 'In Person' && !formData.person_address)
      newErrors.person_address = 'Address is required'

    setErrors(newErrors)

    // stop if errors exist
    if (Object.keys(newErrors).length > 0) {
      console.log('Validation errors:', newErrors)
      toast.error('Please fill all required fields', { duration: 3000 })
      return
    }

    setLoading(true)
    const payload = createAppointmentPayload(formData)

    const formattedStart = format(
      new Date(formData.slot.calendar_timezone_time.start),
      'yyyy-MM-dd HH:mm'
    )
    const formattedEnd = format(
      new Date(formData.slot.calendar_timezone_time.end),
      'yyyy-MM-dd HH:mm'
    )

    payload.start_time = formattedStart
    payload.end_time = formattedEnd

    try {
      if (data) {
        await updateAppointment({
          id: data.id,
          payload: {
            calendar_id: payload?.calendar_id,
            appointment_title: payload?.appointment_title,
            team_member: payload?.team_member,
            contact_id: payload?.contact_id,
            additional_info: payload?.additional_info,
            start_time: payload?.start_time,
            end_time: payload?.end_time,
            meeting_location: payload?.meeting_location,
            meeting_url: payload?.meeting_url,
            appointment_source: 'Calendar Master',
            user_timezone: payload?.user_timezone,
            person_address: payload?.person_address,
            reminder_before_minutes: formData?.reminderTime,
          },
        })
      } else {
        await createAppointment(payload)
          .then(() =>
            toast.success('Appointment created successfully', {
              duration: 3000,
            })
          )
          .catch(() =>
            toast.error('Failed to create appointment', { duration: 3000 })
          )
      }

      clearForm()
      onOpenChange(false)
      setSlots([])
      queryClient.invalidateQueries({ queryKey: ['list-appointments'] })
      if (contactId) {
        setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const clearForm = () => {
    setFormData({
      calendar: '',
      calendarId: '',
      title: '',
      description: '',
      teamMember: '',
      contact: '',
      timezone: '',
      slot: {
        start_time: '',
        end_time: '',
        calendar_timezone_time: {
          start: '',
          end: '',
        },
      },
      timezoneSearch: '',
      location: '',
      meetingUrl: '',
      person_address: '',
      reminderTime: 5,
    })
    setDate(undefined)
    setSlots([])
  }

  const inputClass =
    'mt-1 w-full rounded-md border focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]'
  const isCalendarSelected = !!formData.calendarId
  const textRef = useRef<HTMLDivElement | null>(null)
  console.log('textRef', textRef.current?.innerHTML)

  useEffect(() => {
    if (textRef.current && formData.description !== textRef.current.innerHTML) {
      textRef.current.innerHTML = formData.description || ''
    }
  }, [formData.description])
  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          clearForm()
        }

        onOpenChange(isOpen)
      }}
    >
      <DialogContent className='max-h-[90vh] w-full max-w-[95vw] overflow-y-auto rounded-2xl px-4 py-4 sm:px-6 md:max-w-[720px] lg:max-w-[900px] xl:max-w-[1000px]'>
        <DialogHeader>
          <DialogTitle className='text-center text-lg font-semibold md:text-left md:text-xl'>
            {data ? 'Edit Appointment' : 'Book Appointment'}
          </DialogTitle>
        </DialogHeader>

        {/* Calendar + Appointment Title */}
        <div className='mt-3 grid grid-cols-1 gap-4 md:grid-cols-2'>
          {/* Calendar */}
          <div>
            <Label>Calendar</Label>
            <Select
              value={formData.calendarId}
              onValueChange={(v) =>
                setFormData((p) => ({ ...p, calendarId: v }))
              }
            >
              <SelectTrigger className={inputClass}>
                <SelectValue placeholder='Select Calendar' />
              </SelectTrigger>
              <SelectContent>
                {calendars.map((calendar) => (
                  <SelectItem key={calendar.id} value={calendar.id}>
                    {calendar.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.calendarId && (
              <p className='mt-1 text-sm text-red-500'>{errors.calendarId}</p>
            )}
          </div>

          {/* Appointment Title */}
          <div>
            <Label>Appointment Title</Label>
            <Input
              disabled={!isCalendarSelected}
              placeholder='Enter Appointment Title'
              className='mt-1 w-full rounded-md border focus:border-[var(--crm-btn-color)] focus:ring-0'
              value={formData.title}
              onChange={(e) =>
                setFormData((p) => ({ ...p, title: e.target.value }))
              }
            />
            {errors.title && (
              <p className='mt-1 text-sm text-red-500'>{errors.title}</p>
            )}
          </div>
        </div>

        {/* Description */}
        <div className='mt-4 rounded-md border border-gray-300 p-2'>
          <div
            ref={textRef}
            contentEditable
            onInput={(e) =>
              setFormData((prev) => ({
                ...prev,
                description: (e.target as HTMLDivElement).innerHTML,
              }))
            }
            className='empty:before:text-muted-foreground max-h-[300px] min-h-[100px] overflow-y-auto rounded-md border p-2 text-sm break-words whitespace-pre-wrap empty:before:content-[attr(data-placeholder)]'
            suppressContentEditableWarning
            aria-disabled={!isCalendarSelected}
            data-placeholder='Body Text'
            onPaste={(e) => {
              e.preventDefault()
              const text = e.clipboardData.getData('text/plain')
              document.execCommand('insertText', false, text)
            }}
          ></div>
          <TextEditorToolbar targetRef={textRef} />
        </div>
        {errors.description && (
          <p className='mt-1 text-sm text-red-500'>{errors.description}</p>
        )}

        {/* Team Member + Contact */}
        <div className='mt-4 grid grid-cols-1 gap-4 md:grid-cols-2'>
          {/* Team Member */}
          <div>
            <Label>Team Member</Label>
            {/* <Select
              disabled={!isCalendarSelected}
              value={formData.teamMember}
              onValueChange={(v) => setFormData((p) => ({ ...p, teamMember: v }))}
            >
              <SelectTrigger className={inputClass}>
                <SelectValue placeholder="Select Team Member" />
              </SelectTrigger>
              <SelectContent>
                {teamMembers.length > 0 ? (
                  teamMembers.map((tm) => (
                    <SelectItem key={tm.id} value={tm.id}>
                      {tm.first_name || ''} {tm.last_name || ''}
                    </SelectItem>
                  ))
                ) : (
                  <p className="p-2 text-sm text-muted-foreground">No data found</p>
                )}
              </SelectContent>
            </Select> */}
            <CustomSearchableSelect
              value={formData.teamMember}
              onValueChange={(value) =>
                setFormData((prev) => ({ ...prev, teamMember: value }))
              }
              placeholder='Select Team Member'
              searchPlaceholder='Search team members...'
              emptyMessage='No team member found.'
              className={cn(
                'w-full',
                errors.teamMember && 'border-destructive'
              )}
              onSearch={async (value) => {
                setTeamMemberSearch(value)
                return []
              }}
              searchResults={
                teamMembersResponse?.data?.map((el) => ({
                  label: `${el.first_name ?? 'Unknown'} ${el.last_name ?? ''}`,
                  value: el.id?.toString(),
                })) ?? []
              }
              isLoading={teamMemberLoading}
              debounceMs={300}
            />
            {errors.teamMember && (
              <p className='mt-1 text-sm text-red-500'>{errors.teamMember}</p>
            )}
          </div>

          {/* Contact */}
          {!contactId ? (
            <div>
              <Label>Select Contact</Label>
              {/* <Select
                disabled={!isCalendarSelected}
                value={formData.contact}
                onValueChange={(v) =>
                  setFormData((p) => ({ ...p, contact: v }))
                }
              >
                <SelectTrigger className={inputClass}>
                  <SelectValue placeholder='Select Contact' />
                </SelectTrigger>
                <SelectContent>
                  {contacts.length > 0 ? (
                    contacts.map((c: any) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))
                  ) : (
                    <p className='text-muted-foreground p-2 text-sm'>
                      No data found
                    </p>
                  )}
                </SelectContent>
              </Select> */}

              <CustomSearchableSelect
                value={formData.contact}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, contact: value }))
                }
                placeholder='Select Contact'
                searchPlaceholder='Search contacts...'
                emptyMessage='No contacts found.'
                className={cn('w-full', errors.contact && 'border-destructive')}
                onSearch={async (value) => {
                  setContactSearch(value)
                  return []
                }}
                searchResults={
                  contactsResponse?.map((el) => ({
                    label: `${el.first_name ?? 'Unknown'} ${el.last_name ?? ''}`,
                    value: el.id?.toString(),
                  })) ?? []
                }
                isLoading={contactsLoading}
                debounceMs={300}
              />
              {errors.contact && (
                <p className='mt-1 text-sm text-red-500'>{errors.contact}</p>
              )}
            </div>
          ) : (
            <input type='hidden' name='contact' value={contactId} readOnly />
          )}
        </div>

        {/* Date & Time Section */}
        <div className='mt-6 border-t pt-4'>
          <p className='mb-4 text-base font-bold md:text-lg'>Date & Time</p>

          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
            {/* Timezone */}
            <div>
              <Label>Timezone</Label>
              {/* <CustomSearchableSelect
                value={formData.timezone}
                onChange={(v) =>
                  setFormData((p) => ({
                    ...p,
                    timezone: v,
                    slot: {
                      start_time: '',
                      end_time: '',
                      calendar_timezone_time: { start: '', end: '' },
                    },
                  }))
                }
                options={timezone}
                placeholder='Select Timezone'
                inputClass='mt-1 w-full rounded-md'
              /> */}
              <CustomSearchableSelect
                value={formData.timezone}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, timezone: value }))
                }
                placeholder='Select Timezone'
                searchPlaceholder='Search timezones ...'
                emptyMessage='No timezones found.'
                className={cn(
                  'w-full',
                  errors.timezone && 'border-destructive'
                )}
                onSearch={async (value) => {
                  setTimezoneSearch(value)
                  return []
                }}
                searchResults={
                  timezonesResponse?.map((el) => ({
                    label: `${el.name ?? 'Unknown'}`,
                    value: el.name,
                  })) ?? []
                }
                isLoading={timezoneLoading}
                debounceMs={300}
              />
              {errors.timezone && (
                <p className='mt-1 text-sm text-red-500'>{errors.timezone}</p>
              )}
            </div>

            {/* Date */}
            <div>
              <Label>Date</Label>
              <DatePicker
                isCalendarSelected={isCalendarSelected}
                // @ts-ignore
                setDate={(date) => {
                  setDate(date)
                  setFormData((p) => ({
                    ...p,
                    slot: {
                      start_time: '',
                      end_time: '',
                      calendar_timezone_time: { start: '', end: '' },
                    },
                  }))
                }}
                date={date}
              />
              {errors.date && (
                <p className='mt-1 text-sm text-red-500'>{errors.date}</p>
              )}
            </div>

            {/* Slot */}
            <div>
              <Label>Slot</Label>
              <Select
                disabled={!isCalendarSelected}
                value={
                  formData.slot
                    ? `${formData.slot.start_time}-${formData.slot.end_time}`
                    : ''
                }
                onValueChange={(val) => {
                  const selected = slots.find(
                    (s: any) => `${s.start_time}-${s.end_time}` === val
                  )
                  if (selected)
                    setFormData((p: any) => ({ ...p, slot: selected }))
                }}
              >
                <SelectTrigger className={inputClass}>
                  <SelectValue placeholder='Select Slot'>
                    {formData.slot
                      ? `${formData.slot.start_time} - ${formData.slot.end_time}`
                      : 'Select Slot'}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {slotLoading ? (
                    <div className='flex w-full justify-center'>
                      <LoaderCircle className='h-4 w-4 animate-spin' />
                    </div>
                  ) : slots.length > 0 ? (
                    slots.map((s: any) => (
                      <SelectItem
                        key={`${s.start_time}-${s.end_time}`}
                        value={`${s.start_time}-${s.end_time}`}
                      >
                        {s.start_time} - {s.end_time}
                      </SelectItem>
                    ))
                  ) : (
                    <p className='text-muted-foreground p-2 text-center text-sm'>
                      No data found
                    </p>
                  )}
                </SelectContent>
              </Select>
              {errors.slot && (
                <p className='mt-1 text-sm text-red-500'>{errors.slot}</p>
              )}
            </div>

            {/* Location */}
            <div className='col-span-full sm:col-span-1 lg:col-span-1'>
              <Label>Location</Label>
              <Select
                value={formData.location}
                onValueChange={(v) => {
                  setFormData((p) => ({ ...p, location: v }))
                  setErrors((prev: any) => ({
                    ...prev,
                    location: null,
                    meetingUrl: null,
                  }))
                }}
              >
                <SelectTrigger
                  className={inputClass}
                  disabled={!formData?.contact}
                >
                  <SelectValue placeholder='Select Location' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='Online'>Online</SelectItem>
                  <SelectItem value='In Person'>In Person</SelectItem>
                </SelectContent>
              </Select>
              {errors.location && (
                <p className='mt-1 text-sm text-red-500'>{errors.location}</p>
              )}
            </div>

            {/* Address or Meeting Link */}
            {formData.location === 'In Person' && (
              <div className='col-span-full'>
                <Label>Address</Label>
                <Input
                  placeholder='Enter Address'
                  value={formData.person_address}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      person_address: e.target.value,
                    }))
                  }
                  className='mt-1 w-full rounded-md border focus:border-[var(--crm-btn-color)] focus:ring-0'
                  disabled={!formData?.contact}
                />
              </div>
            )}

            {formData.location === 'Online' && (
              <div className='col-span-full'>
                <Label>Meeting Link</Label>
                <Input
                  placeholder='Enter Meeting Link'
                  value={formData.meetingUrl}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, meetingUrl: e.target.value }))
                  }
                  className='mt-1 w-full rounded-md border focus:border-[var(--crm-btn-color)] focus:ring-0'
                  disabled={!formData?.contact}
                />
              </div>
            )}

            {/* Reminder */}
            <div className='col-span-full sm:col-span-1 lg:col-span-1'>
              <Label>Reminder (Before)</Label>
              <Select
                value={formData.reminderTime?.toString()}
                onValueChange={(v) =>
                  setFormData((p) => ({
                    ...p,
                    reminderTime: parseInt(v, 10),
                  }))
                }
              >
                <SelectTrigger
                  className={inputClass}
                  disabled={!formData?.contact}
                >
                  <SelectValue placeholder='Select Reminder Time' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='0'>At time of event</SelectItem>
                  <SelectItem value='5'>5 minutes before</SelectItem>
                  <SelectItem value='10'>10 minutes before</SelectItem>
                  <SelectItem value='15'>15 minutes before</SelectItem>
                  <SelectItem value='30'>30 minutes before</SelectItem>
                  <SelectItem value='60'>1 hour before</SelectItem>
                  <SelectItem value='120'>2 hours before</SelectItem>
                  <SelectItem value='1440'>1 day before</SelectItem>
                  <SelectItem value='2880'>2 days before</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className='mt-6 flex flex-col justify-end gap-3 sm:flex-row'>
          <Button
            variant='outline'
            onClick={() => {
              onOpenChange(false)
              clearForm()
            }}
            className='h-[46px] w-full sm:w-[150px]'
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading}
            className='h-[46px] w-full sm:w-[150px]'
          >
            {loading && <Loader2 className='h-4 w-4 animate-spin' />}
            {data ? 'Save Changes' : 'Book Appointment'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
