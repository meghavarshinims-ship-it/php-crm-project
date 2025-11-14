'use client'

import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { useQueryClient } from '@tanstack/react-query'
import { CalendarIcon, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { getContact } from '@/api/Opportunity'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { TeamMemberSearch } from '@/components/searchable-dropdowns/team-member-search'
import { TimezoneSearch } from '@/components/searchable-dropdowns/timezone-search'
import { useUpdateAppointment } from '@/features/calendar-event/hooks/useUpdateAppointment'
import { createAppointment } from '@/features/calendar/api/create-appointment'
import { getAllCalendarsList } from '@/features/calendar/api/get-calendar'
import { getAppointmentAvailability } from '@/features/calendar/api/get-calendar-availability'
import { transformContactData } from '@/features/contacts/components/ContactTable/table'
import AddScheduleModal from '@/features/calendar-event-v2/components/AddScheduleModal'

interface Slot {
  id: string
  label: string
  start_time: string
  end_time: string
  calendar_timezone_time: {
    start: string
    end: string
  }
}

export default function BookAppointmentForm({
  data = undefined,
  contactId = undefined,
  opportunityId = undefined,
  open,
  onOpenChange,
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
  opportunityId?: string
}) {
  const [contacts, setContacts] = useState<any[]>([])
  const [calendars, setCalendars] = useState<any[]>([])
  const [slots, setSlots] = useState<Slot[]>([])
  const [date, setDate] = useState<Date | undefined>()
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<any>({})
  const queryClient = useQueryClient()
  const { mutateAsync: updateAppointment } = useUpdateAppointment()

  const [formData, setFormData] = useState({
    calendarId: '',
    title: '',
    description: '',
    teamMember: '',
    contact: '',
    timezone: '',
    slot: {
      start_time: '',
      end_time: '',
      calendar_timezone_time: { start: '', end: '' },
    },
    location: '',
    meetingUrl: '',
    person_address: '',
    reminderTime: 5,
  })

  useEffect(() => {
    if (data) {
      setFormData(data)
      if (data.date) setDate(new Date(data.date))
    }
  }, [data])

  useEffect(() => {
    if (contactId) {
      setFormData((p) => ({ ...p, contact: contactId }))
    }
  }, [contactId])

  // Fetch data
  useEffect(() => {
    async function load() {
      try {
        const [contactsRes, calendarsRes] = await Promise.allSettled([
          getContact(),
          getAllCalendarsList(),
        ])

        if (contactsRes.status === 'fulfilled') {
          setContacts(transformContactData(contactsRes.value))
        }
        if (calendarsRes.status === 'fulfilled') {
          // @ts-ignore
          setCalendars(calendarsRes.value?.data || [])
        }
      } catch (e) {
        console.error(e)
      }
    }
    load()
  }, [])

  const fetchSlots = async (formattedDate: string, timezone: string) => {
    try {
      const res = await getAppointmentAvailability(
        formData.calendarId,
        formattedDate,
        timezone
      )
      const slotsData = res?.slots?.map((s: any) => ({
        ...s,
        start_time: s.start_time.split(' ').slice(1).join(' '),
        end_time: s.end_time.split(' ').slice(1).join(' '),
      }))
      setSlots(slotsData)
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => {
    if (date) {
      const formatted = format(date, 'yyyy-MM-dd')
      fetchSlots(formatted, formData.timezone)
    }
  }, [date, formData.timezone])

  // const handleSubmit = async () => {
  //   const newErrors: any = {}
  //   if (!formData.calendarId) newErrors.calendarId = 'Select a calendar'
  //   if (!formData.title) newErrors.title = 'Title is required'
  //   if (!formData.description) newErrors.description = 'Description is required'
  //   if (!formData.teamMember) newErrors.teamMember = 'Select a team member'
  //   if (!formData.contact) newErrors.contact = 'Select a contact'
  //   if (!formData.timezone) newErrors.timezone = 'Select a timezone'
  //   if (!date) newErrors.date = 'Select a date'
  //   if (!formData.slot.start_time) newErrors.slot = 'Select a slot'
  //   if (!formData.location) newErrors.location = 'Select a location'
  //   if (formData.location === 'Online' && !formData.meetingUrl)
  //     newErrors.meetingUrl = 'Meeting URL required'

  //   setErrors(newErrors)
  //   if (Object.keys(newErrors).length) {
  //     toast.error('Please fill all required fields')
  //     return
  //   }

  //   setLoading(true)
  //   try {
  //     const formattedStart = format(
  //       new Date(formData.slot.calendar_timezone_time.start),
  //       'yyyy-MM-dd HH:mm'
  //     )
  //     const formattedEnd = format(
  //       new Date(formData.slot.calendar_timezone_time.end),
  //       'yyyy-MM-dd HH:mm'
  //     )

  //     const payload = {
  //       calendar_id: formData.calendarId,
  //       appointment_title: formData.title,
  //       team_member: formData.teamMember,
  //       contact_id: formData.contact,
  //       additional_info: formData.description,
  //       start_time: formattedStart,
  //       end_time: formattedEnd,
  //       meeting_location: formData.location,
  //       meeting_url: formData.meetingUrl,
  //       appointment_source: 'oppurtunity Source',
  //       opportunity_id: opportunityId,
  //       person_address: formData.person_address,
  //       reminder_time: formData.reminderTime,
  //     }

  //     if (data) {
  //       await updateAppointment({ id: data.id, payload })
  //     } else {
  //       await createAppointment(payload)
  //     }

  //     setFormData({
  //       calendarId: '',
  //       title: '',
  //       description: '',
  //       teamMember: '',
  //       contact: '',
  //       timezone: '',
  //       slot: {
  //         start_time: '',
  //         end_time: '',
  //         calendar_timezone_time: { start: '', end: '' },
  //       },
  //       location: '',
  //       meetingUrl: '',
  //       person_address: '',
  //       reminderTime: 5,
  //     })

  //     toast.success('Appointment saved successfully')
  //     queryClient.invalidateQueries({ queryKey: ['list-appointments'] })
  //   } catch (e) {
  //     console.error(e)
  //     toast.error('Something went wrong')
  //   } finally {
  //     setLoading(false)
  //   }
  // }

  // const inputClass =
  //   'mt-1 w-full rounded-md border focus:border-[var(--crm-btn-color)] focus:ring-0'

  return (

    <AddScheduleModal
      inlineMode={true}
      open={true}
      onClose={() => { }}
      isEditMode={!!data}        // true when editing
      editData={data}            // pass existing data for edit
      appointmentId={data?.id}   // only for edit mode
      appointmentSource="Opportunity Source"
      contactId={contactId} />
    // <div className='rounded-2xl bg-white p-8 shadow'>
    //   {/* <h2 className='mb-6 text-2xl font-semibold'>
    //     {data ? 'Edit Appointment' : 'Book Appointment'}
    //   </h2> */}

    //   {/* Calendar + Title */}
    //   <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
    //     <div>
    //       <Label>Calendar</Label>
    //       <Select
    //         value={formData.calendarId}
    //         onValueChange={(v) => setFormData((p) => ({ ...p, calendarId: v }))}
    //       >
    //         <SelectTrigger className={inputClass}>
    //           <SelectValue placeholder='Select Calendar' />
    //         </SelectTrigger>
    //         <SelectContent>
    //           {calendars.map((cal) => (
    //             <SelectItem key={cal.id} value={cal.id}>
    //               {cal.name}
    //             </SelectItem>
    //           ))}
    //         </SelectContent>
    //       </Select>
    //       {errors.calendarId && (
    //         <p className='text-sm text-red-500'>{errors.calendarId}</p>
    //       )}
    //     </div>

    //     <div>
    //       <Label>Appointment Title</Label>
    //       <Input
    //         placeholder='Enter Appointment Title'
    //         value={formData.title}
    //         onChange={(e) =>
    //           setFormData((p) => ({ ...p, title: e.target.value }))
    //         }
    //         className={inputClass}
    //       />
    //       {errors.title && (
    //         <p className='text-sm text-red-500'>{errors.title}</p>
    //       )}
    //     </div>
    //   </div>

    //   {/* Description */}
    //   <div className='mt-6'>
    //     <Label>Description</Label>
    //     <Textarea
    //       placeholder='Enter Description'
    //       value={formData.description}
    //       onChange={(e) =>
    //         setFormData((p) => ({ ...p, description: e.target.value }))
    //       }
    //       className={inputClass}
    //     />
    //     {errors.description && (
    //       <p className='text-sm text-red-500'>{errors.description}</p>
    //     )}
    //   </div>

    //   {/* Team member + Contact */}
    //   <div className='mt-6 grid grid-cols-1 gap-6 md:grid-cols-2'>
    //     <div>
    //       {/* <Label>Team Member</Label>
    //       <Select
    //         value={formData.teamMember}
    //         onValueChange={(v) => setFormData((p) => ({ ...p, teamMember: v }))}
    //       >
    //         <SelectTrigger className={inputClass}>
    //           <SelectValue placeholder='Select Team Member' />
    //         </SelectTrigger>
    //         <SelectContent>
    //           {teamMembers.map((tm) => (
    //             <SelectItem key={tm.id} value={tm.id}>
    //               {tm.first_name} {tm.last_name}
    //             </SelectItem>
    //           ))}
    //         </SelectContent>
    //       </Select> */}
    //       {/* {errors.teamMember && (
    //         <p className='text-sm text-red-500'>{errors.teamMember}</p>
    //       )} */}

    //       <TeamMemberSearch
    //         value={formData.teamMember}
    //         onValueChange={(value) =>
    //           setFormData((prev) => ({ ...prev, teamMember: value }))
    //         }
    //         errorMessage={errors.teamMember}
    //       />
    //     </div>

    //     <div>
    //       <Label>Select Contact</Label>
    //       <Select
    //         value={contactId || formData.contact}
    //         onValueChange={(v) => setFormData((p) => ({ ...p, contact: v }))}
    //       >
    //         <SelectTrigger className={inputClass} disabled={!!contactId}>
    //           <SelectValue placeholder='Select Contact' />
    //         </SelectTrigger>
    //         <SelectContent>
    //           {contacts.map((c) => (
    //             <SelectItem key={c.id} value={c.id}>
    //               {c.name}
    //             </SelectItem>
    //           ))}
    //         </SelectContent>
    //       </Select>
    //       {errors.contact && (
    //         <p className='text-sm text-red-500'>{errors.contact}</p>
    //       )}
    //     </div>
    //   </div>

    //   {/* Date & Time */}
    //   <div className='mt-8 border-t pt-6'>
    //     <h3 className='mb-4 text-lg font-bold'>Date & Time</h3>
    //     <div className='grid grid-cols-1 gap-6 md:grid-cols-3'>
    //       <div>
    //         {/* <Label>Timezone</Label>
    //         <Select
    //           value={formData.timezone}
    //           onValueChange={(v) => setFormData((p) => ({ ...p, timezone: v }))}
    //         >
    //           <SelectTrigger className={inputClass}>
    //             <SelectValue placeholder='Select Timezone' />
    //           </SelectTrigger>
    //           <SelectContent>
    //             {timezone.map((t) => (
    //               <SelectItem key={t.id} value={t.name}>
    //                 {t.name}
    //               </SelectItem>
    //             ))}
    //           </SelectContent>
    //         </Select> */}
    //         {/* {errors.timezone && (
    //           <p className='text-sm text-red-500'>{errors.timezone}</p>
    //         )} */}
    //         <TimezoneSearch
    //           value={formData.timezone}
    //           onValueChange={(value) =>
    //             setFormData((prev) => ({ ...prev, timezone: value }))
    //           }
    //           errorMessage={errors.timezone}
    //         />
    //       </div>

    //       <div>
    //         <Label>Date</Label>
    //         <Popover>
    //           <PopoverTrigger asChild>
    //             <Button
    //               variant='outline'
    //               className='mt-1 w-full justify-start text-left font-normal border border-[var(--crm-btn-color)] ring-[var(--crm-btn-color)] bg-white'
    //             >
    //               <CalendarIcon className='mr-2 h-4 w-4' />
    //               {date ? format(date, 'EEE, MMM do, yyyy') : 'Pick a date'}
    //             </Button>
    //           </PopoverTrigger>
    //           <PopoverContent className='p-0'>
    //             <Calendar
    //               mode='single'
    //               selected={date}
    //               onSelect={setDate}
    //               initialFocus
    //             />
    //           </PopoverContent>
    //         </Popover>
    //         {errors.date && (
    //           <p className='text-sm text-red-500'>{errors.date}</p>
    //         )}
    //       </div>

    //       <div>
    //         <Label>Slot</Label>
    //         <Select
    //           value={
    //             formData.slot?.start_time
    //               ? `${formData.slot.start_time}-${formData.slot.end_time}`
    //               : ''
    //           }
    //           onValueChange={(v) => {
    //             const selected = slots.find(
    //               (s) => `${s.start_time}-${s.end_time}` === v
    //             )
    //             if (selected) setFormData((p) => ({ ...p, slot: selected }))
    //           }}
    //         >
    //           <SelectTrigger className={inputClass}>
    //             <SelectValue placeholder='Select Slot' />
    //           </SelectTrigger>
    //           <SelectContent>
    //             {slots.length > 0 ? (
    //               slots.map((s) => (
    //                 <SelectItem
    //                   key={s.start_time}
    //                   value={`${s.start_time}-${s.end_time}`}
    //                 >
    //                   {s.start_time} - {s.end_time}
    //                 </SelectItem>
    //               ))
    //             ) : (
    //               <p className='text-muted-foreground p-2 text-sm'>
    //                 No slots found
    //               </p>
    //             )}
    //           </SelectContent>
    //         </Select>
    //         {errors.slot && (
    //           <p className='text-sm text-red-500'>{errors.slot}</p>
    //         )}
    //       </div>
    //     </div>

    //     {/* Location */}
    //     <div className='mt-6 grid grid-cols-1 gap-6 md:grid-cols-2'>
    //       <div>
    //         <Label>Location</Label>
    //         <Select
    //           value={formData.location}
    //           onValueChange={(v) =>
    //             setFormData((p) => ({
    //               ...p,
    //               location: v,
    //               meetingUrl: v === 'In Person' ? '' : p.meetingUrl,
    //             }))
    //           }
    //         >
    //           <SelectTrigger className={inputClass}>
    //             <SelectValue placeholder='Select Location' />
    //           </SelectTrigger>
    //           <SelectContent>
    //             <SelectItem value='Online'>Online</SelectItem>
    //             <SelectItem value='In Person'>In Person</SelectItem>
    //           </SelectContent>
    //         </Select>
    //         {errors.location && (
    //           <p className='text-sm text-red-500'>{errors.location}</p>
    //         )}
    //       </div>

    //       {/* Reminder */}
    //       <div className='col-span-full sm:col-span-1 lg:col-span-1'>
    //         <Label>Reminder (Before)</Label>
    //         <Select
    //           value={formData.reminderTime?.toString()}
    //           onValueChange={(v) =>
    //             setFormData((p) => ({
    //               ...p,
    //               reminderTime: parseInt(v, 10),
    //             }))
    //           }
    //         >
    //           <SelectTrigger
    //             className={inputClass}
    //             disabled={!formData?.contact}
    //           >
    //             <SelectValue placeholder='Select Reminder Time' />
    //           </SelectTrigger>
    //           <SelectContent>
    //             <SelectItem value='0'>At time of event</SelectItem>
    //             <SelectItem value='5'>5 minutes before</SelectItem>
    //             <SelectItem value='10'>10 minutes before</SelectItem>
    //             <SelectItem value='15'>15 minutes before</SelectItem>
    //             <SelectItem value='30'>30 minutes before</SelectItem>
    //             <SelectItem value='60'>1 hour before</SelectItem>
    //             <SelectItem value='120'>2 hours before</SelectItem>
    //             <SelectItem value='1440'>1 day before</SelectItem>
    //             <SelectItem value='2880'>2 days before</SelectItem>
    //           </SelectContent>
    //         </Select>
    //       </div>

    //       {formData.location === 'Online' && (
    //         <div>
    //           <Label>Meeting Link</Label>
    //           <Input
    //             placeholder='Enter Meeting URL'
    //             value={formData.meetingUrl}
    //             onChange={(e) =>
    //               setFormData((p) => ({ ...p, meetingUrl: e.target.value }))
    //             }
    //             className={inputClass}
    //           />
    //           {errors.meetingUrl && (
    //             <p className='text-sm text-red-500'>{errors.meetingUrl}</p>
    //           )}
    //         </div>
    //       )}

    //       {formData.location === 'In Person' && (
    //         <div className='col-span-full'>
    //           <Label>Address</Label>
    //           <Input
    //             placeholder='Enter Address'
    //             value={formData.person_address}
    //             onChange={(e) =>
    //               setFormData((p) => ({
    //                 ...p,
    //                 person_address: e.target.value,
    //               }))
    //             }
    //             className='mt-1 w-full rounded-md border focus:border-[var(--crm-btn-color)] focus:ring-0'
    //             disabled={!formData?.contact}
    //           />
    //         </div>
    //       )}
    //     </div>
    //   </div>

    //   {/* Actions */}
    //   <div className='mt-8 flex justify-end gap-3'>
    //     <Button variant='outline' className='h-[46px] w-[150px]'>
    //       Cancel
    //     </Button>
    //     <Button
    //       onClick={handleSubmit}
    //       disabled={loading}
    //       className='h-[46px] w-[150px]'
    //     >
    //       {loading && <Loader2 className='mr-2 h-4 w-4 animate-spin' />}
    //       {data ? 'Save Changes' : 'Book Appointment'}
    //     </Button>
    //   </div>
    // </div>
  )
}
