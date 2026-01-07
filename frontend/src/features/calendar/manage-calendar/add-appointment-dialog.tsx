'use client'

import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { getUserLocation } from '@/api/Employee'
import { getAllCalendarsList } from '../api/get-calendar'
import { getAppointmentAvailability } from '../api/get-calendar-availability'
import AddScheduleModal from '@/features/calendar-event-v2/components/AddScheduleModal'
import { useInvalidateContactQueries } from '@/hooks/queries/useContactQueries'
import { useTranslation } from 'react-i18next'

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
  const [date, setDate] = useState<Date | undefined>()
  const invalidateContactQueries = useInvalidateContactQueries()
  const normalizedContactId = contactId ? Number(contactId) : undefined
  const {i18n} = useTranslation()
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
    if (normalizedContactId) {
      setFormData((p) => ({ ...p, contact: String(normalizedContactId) }))
    }
  }, [normalizedContactId])

  const fetchInitialData = async () => {
    try {
      const [calendarsRes] = await Promise.allSettled([
        // getContact(),
        getAllCalendarsList(i18n.language),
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
  }, [i18n.language])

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
    }
  }

  useEffect(() => {
    if (date) {
      const formattedDate = format(date, 'yyyy-MM-dd')
      fetchSlots(formattedDate, formData.timezone)
    }
  }, [date, formData.timezone])

  // const textRef = useRef<HTMLDivElement | null>(null)
  // console.log('textRef', textRef.current?.innerHTML)

  // useEffect(() => {
  //   if (textRef.current && formData.description !== textRef.current.innerHTML) {
  //     textRef.current.innerHTML = formData.description || ''
  //   }
  // }, [formData.description])

  return (
    <AddScheduleModal
      open={open}
      onClose={() => onOpenChange(false)}
      isEditMode={!!data}        // true when editing
      editData={data}            // pass existing data for edit
      appointmentId={data?.id}   // only for edit mode
      appointmentSource="Contact Source"
      contactId={normalizedContactId ? String(normalizedContactId) : undefined}
      contactInvalidateQueries={
        normalizedContactId
          ? () => invalidateContactQueries(normalizedContactId)
          : undefined
      }
      onReset={() => {}}
    />
  )
}
