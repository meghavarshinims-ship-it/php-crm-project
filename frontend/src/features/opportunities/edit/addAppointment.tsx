'use client'

import { useEffect, useState } from 'react'
import { getContact } from '@/api/Opportunity'
import { getAllCalendarsList } from '@/features/calendar/api/get-calendar'
import AddScheduleModal from '@/features/calendar-event-v2/components/AddScheduleModal'
import { useTranslation } from 'react-i18next'

export default function BookAppointmentForm({
  data = undefined,
  contactId = undefined,
  opportunityId = undefined,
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
  const {  i18n } = useTranslation()
  const [setCalendars] = useState<any[]>([])
  const [date, setDate] = useState<Date | undefined>()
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

  useEffect(() => {
    if (opportunityId) {
      console.log("Selected Opportunity ID:", opportunityId);
    }
  }, [opportunityId]);

  // Fetch data
  useEffect(() => {
    async function load() {
      try {
        const [contactsRes, calendarsRes] = await Promise.allSettled([
          getContact(i18n.language),
          getAllCalendarsList(i18n.language),
        ])

        if (contactsRes.status === 'fulfilled') {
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
  }, [i18n.language])

  useEffect(() => {
    if (date) {
    }
  }, [date, formData.timezone])

  return (

    <AddScheduleModal
      inlineMode={true}
      open={true}
      onClose={() => { }}
      isEditMode={!!data}        // true when editing
      editData={data}            // pass existing data for edit
      appointmentId={data?.id}   // only for edit mode
      appointmentSource="Opportunity Source"
      contactId={contactId}
      opportunityId={opportunityId} 
      onReset={() => {}}
    />
  )
}
