"use client"

import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { useState, useEffect, ChangeEvent, useMemo, useRef } from "react"
import { getAllCalendarsList } from "../api/get-calendar"
import { getTimeZones } from "../api/get-timezone"
import { getContactsForAppointment } from "@/api/contact"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"
import { X, Calendar, Clock, MapPin, Video, User, Info, Loader2, LoaderCircle } from "lucide-react"
import { format } from "date-fns"
import { getAppointmentAvailability } from "../api/get-calendar-availability"
import { createAppointment } from "../api/create-appointment"
import MiniCalendar from "./mini-calendar"
import { toast } from "sonner"
import { useQueryClient } from "@tanstack/react-query"
import { TextEditorToolbar } from "@/components/commonTextEditorToolbar/RichTextEditor"
import { ContactSearch } from "@/components/searchable-dropdowns/contact-search"
import { TeamMemberSearch } from "@/components/searchable-dropdowns/team-member-search"
import { TimezoneSearch } from "@/components/searchable-dropdowns/timezone-search"
import { getUserLocation } from "@/api/Employee"

interface AddScheduleModalProps {
  open: boolean
  onClose: () => void
  contactId?: string
}

export default function AddScheduleModal({ open, onClose, contactId }: AddScheduleModalProps) {
  const queryClient = useQueryClient()

  // For MiniCalendar
  const [currentDate, setCurrentDate] = useState(new Date());
  const [title, setTitle] = useState("")
  const [contacts, setContacts] = useState<Array<{ id: number; name: string; avatar?: string }>>([])
  const [selectedGuests, setSelectedGuests] = useState<number[]>([]);

  // Date/time as local-datetime strings (for <input type="datetime-local">)
  const toLocalInput = (d: Date) => {
    const pad = (n: number) => n.toString().padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
  }
  const now = new Date()
  const [startDate, setStartDate] = useState<string>(toLocalInput(now))
  const endDefault = new Date(now.getTime() + 30 * 60 * 1000)
  const [endDate, setEndDate] = useState<string>(toLocalInput(endDefault))

  // popover state for date/time editor
  const [popDate, setPopDate] = useState<string>('')
  const [popSelectedSlot, setPopSelectedSlot] = useState<string>('')
  const [popOpen, setPopOpen] = useState<boolean>(false)
  const [popTimezone, setPopTimezone] = useState<string>(Intl.DateTimeFormat().resolvedOptions().timeZone)

  // calendars & availability
  const [calendars, setCalendars] = useState<any[]>([])
  const [selectedCalendarId, setSelectedCalendarId] = useState<string>('')
  const [slots, setSlots] = useState<Array<{ start: string; end: string; label?: string; start_time?: string; end_time?: string; calendar_timezone_time?: any }>>([])
  const [slotLoading, setSlotLoading] = useState<boolean>(false)
  const [selectedDateForAvailability, setSelectedDateForAvailability] = useState<string | null>(null)
  const [timezoneList, setTimezoneList] = useState([]);

  // Location type: 'in_person' shows address, 'online' shows meeting link
  const [locationType, setLocationType] = useState<'In Person' | 'Online'>('In Person')
  const [location, setLocation] = useState("") // address when in_person
  const [meetingLink, setMeetingLink] = useState("")
  const [description, setDescription] = useState("")
  const [reminderTime, setReminderTime] = useState<number>(5)
  const [errors, setErrors] = useState<{
    title?: string;
    date?: string;
    location?: string;
    calendarId?: string;
    description?: string;
    teamMember?: string;
    contact?: string;
    timezone?: string;
    slot?: string;
    meetingUrl?: string;
    person_address?: string;
  }>({})
  const [isSaving, setIsSaving] = useState(false)

  const textRef = useRef<HTMLDivElement | null>(null)
  const [teamMember, setTeamMember] = useState<string>('')
  const [contact, setContact] = useState<string>('')

  useEffect(() => {
    async function loadTimezones() {
      try {
        const res = await getTimeZones();
        setTimezoneList(res);
      } catch (error) {
        console.error("Timezone load error:", error);
      }
    }
    loadTimezones();
  }, []);

  useEffect(() => {
    getUserLocation().then((res) => {
      setPopTimezone(res?.timezone?.name || Intl.DateTimeFormat().resolvedOptions().timeZone)
    })
  }, [])

  useEffect(() => {
    if (contactId) {
      setContact(contactId)
    }
  }, [contactId])

  // Fetch calendars
  async function fetchCalendars() {
    try {
      const items = await getAllCalendarsList()
      if (Array.isArray(items.data) && items.data.length > 0) {
        setCalendars(items.data)
      } else {
        setCalendars([{ id: '1', name: 'Default Calendar' }])
      }
    } catch (error) {
      console.error('fetchCalendars error:', error)
      setCalendars([{ id: '1', name: 'Default Calendar' }])
    }
  }

  function extractTime(datetime: string): string {
    const parts = datetime.split(' ')
    if (parts.length >= 2) {
      return parts.slice(1).join(' ')
    }
    return datetime
  }

  async function fetchAvailability(calendarId: string, dateYmd: string) {
    if (!calendarId || !dateYmd) {
      setSlots([])
      return
    }
    setSlotLoading(true)
    try {
      const tz = popTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
      const res = await getAppointmentAvailability(calendarId, dateYmd, tz)

      const rawSlots = res?.slots || []

      const normalized = rawSlots.map((s: any) => {
        const start = s.calendar_timezone_time?.start || s.start_time || s.start;
        const end = s.calendar_timezone_time?.end || s.end_time || s.end;

        const formatter = new Intl.DateTimeFormat('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
          timeZone: popTimezone || 'UTC'
        });

        const startLabel = formatter.format(new Date(start));
        const endLabel = formatter.format(new Date(end));

        return {
          ...s,
          start,
          end,
          start_time: extractTime(s.start_time || startLabel),
          end_time: extractTime(s.end_time || endLabel),
          label: `${startLabel} - ${endLabel}`,
          calendar_timezone_time: s.calendar_timezone_time || { start, end }
        };
      });

      if (!normalized || normalized.length === 0) {
        setSlots(getDummySlots(dateYmd))
      } else {
        setSlots(normalized)
      }
    } catch (err) {
      console.error('fetchAvailability error', err)
      setSlots(getDummySlots(dateYmd))
    } finally {
      setSlotLoading(false)
    }
  }

  function getDummySlots(dateYmd: string) {
    const make = (startH: string, startM: string, durMin: number) => {
      const start = `${dateYmd}T${startH}:${startM}:00`
      const d = new Date(dateYmd + 'T' + `${startH}:${startM}:00`)
      d.setMinutes(d.getMinutes() + durMin)
      const end = `${dateYmd}T${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:00`
      return {
        start,
        end,
        start_time: `${startH}:${startM}`,
        end_time: `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`,
        label: `${startH}:${startM} - ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`,
        calendar_timezone_time: { start, end }
      }
    }
    return [make('09', '00', 30), make('11', '00', 30), make('14', '00', 30)]
  }

  useEffect(() => {
    fetchCalendars();
  }, [])

  useEffect(() => {
    if (calendars.length > 0 && !selectedCalendarId) {
      setSelectedCalendarId(calendars[0].id?.toString() || '')
    }
  }, [calendars])

  useEffect(() => {
    if (selectedCalendarId && selectedDateForAvailability) {
      fetchAvailability(selectedCalendarId, selectedDateForAvailability)
    } else {
      setSlots([])
    }
  }, [selectedCalendarId, selectedDateForAvailability, popTimezone])

  // Fetch contacts
  async function fetchContacts() {
    try {
      const items = await getContactsForAppointment()
      if (Array.isArray(items) && items.length > 0) {
        setContacts(items.map(c => ({
          id: c.id,
          name: `${c.first_name} ${c.last_name}`.trim(),
          avatar: ""
        })))
      }
    } catch (err) {
      console.error('fetchContacts error:', err)
      setContacts([])
    }
  }

  useEffect(() => {
    fetchContacts()
  }, [])

  const addGuest = (value: string) => {
    const id = Number(value);
    setSelectedGuests((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleRemoveGuest = (id: number) => {
    setSelectedGuests((prev) => prev.filter((g) => g !== id));
  };

  const getInitials = (name: string = "") => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  };

  const removeMeridiem = (time: string) => {
    return time.replace(/\s?(AM|PM)$/i, '')
  }

  const handleSave = async () => {
    // Comprehensive validation
    const newErrors: any = {}

    if (!selectedCalendarId) newErrors.calendarId = "Select a calendar"
    if (!title.trim()) newErrors.title = "Title is required"
    if (!description.trim()) newErrors.description = "Description is required"
    if (!teamMember) newErrors.teamMember = "Please select a team member"
    if (!contact) newErrors.contact = "Please select a contact"
    if (!popTimezone) newErrors.timezone = "Please select a timezone"
    if (!startDate || !endDate) newErrors.date = "Start + End time required"
    if (!popSelectedSlot) newErrors.slot = "Please select a slot"
    if (!locationType) newErrors.location = "Location is required"

    if (locationType === 'Online' && !meetingLink.trim()) {
      newErrors.meetingUrl = "Meeting link is required for online events"
    }
    if (locationType === 'In Person' && !location.trim()) {
      newErrors.person_address = "Address is required for in-person events"
    }

    setErrors(newErrors)

    if (Object.keys(newErrors).length > 0) {
      toast.error("Please fill all required fields", { duration: 3000 })
      return
    }

    setIsSaving(true)

    // Find selected slot
    const selectedSlot = slots.find((s) =>
      s.label === popSelectedSlot || `${s.start}-${s.end}` === popSelectedSlot
    )

    if (!selectedSlot?.calendar_timezone_time) {
      toast.error("Invalid slot selection", { duration: 3000 })
      setIsSaving(false)
      return
    }

    // Format times
    const formattedStart = format(
      new Date(selectedSlot.calendar_timezone_time.start),
      'yyyy-MM-dd HH:mm'
    )
    const formattedEnd = format(
      new Date(selectedSlot.calendar_timezone_time.end),
      'yyyy-MM-dd HH:mm'
    )

    const payload = {
      appointment_title: title,
      calendar_id: Number(selectedCalendarId),
      contact_id: contact ? Number(contact) : null,
      team_member: teamMember ? Number(teamMember) : null,
      start_time: formattedStart,
      end_time: formattedEnd,
      meeting_location: locationType,
      person_address: locationType === "In Person" ? location : null,
      meeting_url: locationType === "Online" ? meetingLink : null,
      additional_info: description || "",
      user_timezone: popTimezone || "UTC",
      reminder_enabled: true,
      reminder_before_minutes: reminderTime,
      reminder_type: "email",
      appointment_source: "Manual",
    }

    try {
      await createAppointment(payload)
      toast.success("Appointment created successfully", { duration: 3000 })
      queryClient.invalidateQueries({ queryKey: ['list-appointments'] })
      clearForm()
      onClose()
    } catch (err) {
      console.error("❌ Failed:", err)
      toast.error("Failed to create appointment", { duration: 3000 })
    } finally {
      setIsSaving(false)
    }
  }

  const clearForm = () => {
    setTitle("")
    setDescription("")
    setTeamMember("")
    setContact("")
    setSelectedGuests([])
    setLocationType("In Person")
    setLocation("")
    setMeetingLink("")
    setReminderTime(5)
    setPopSelectedSlot("")
    setSlots([])
    setErrors({})
    const now = new Date()
    setStartDate(toLocalInput(now))
    const endDefault = new Date(now.getTime() + 30 * 60 * 1000)
    setEndDate(toLocalInput(endDefault))
  }

  useEffect(() => {
    if (textRef.current && description !== textRef.current.innerHTML) {
      textRef.current.innerHTML = description || ''
    }
  }, [description])

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) {
        clearForm()
        onClose()
      }
    }}>
      <DialogContent
        className="p-0 rounded-lg bg-white !max-w-[600px]"
        style={{ width: "600px", height: "85vh" }}
      >
        <div className="h-full overflow-y-auto p-0 space-y-8">
          <div className="mb-2 sticky top-0 bg-white p-3 rounded-2xl">
            <DialogTitle className="text-lg font-semibold">Add Schedule</DialogTitle>
            {/* <DialogDescription className="text-sm text-muted-foreground">Create a new event and invite guests</DialogDescription> */}
          </div>

          <div className="space-y-6 p-3 pt-0">

            {/* Title Name */}
            <div className="grid items-center gap-4">
              {/* <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center">
                  <Calendar className="w-3 h-3 text-muted-foreground" />
                </div>
                <label className="text-sm font-medium">Title name <span className="text-red-600">*</span></label>
              </div> */}
              <div>
                <Input
                  className="h-10"
                  placeholder="Enter title"
                  value={title}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setTitle(e.target.value)}
                  disabled={!selectedCalendarId}
                />
                {errors.title && <p className="text-xs text-red-600 mt-1">{errors.title}</p>}
              </div>
            </div>
            {/* Date and Time */}
            <div className="grid grid-cols-[150px_1fr] items-start gap-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center">
                  <Calendar className="w-3 h-3 text-muted-foreground" />
                </div>
                <label className="text-sm font-medium">Date and Time <span className="text-red-600">*</span></label>
              </div>
              <div className="space-y-2">
                <div className="text-sm text-muted-foreground flex">
                  {startDate && endDate ? (
                    <>
                      <Popover open={popOpen} onOpenChange={(open) => {
                        if (open) {
                          const s = new Date(startDate)
                          setPopDate(`${s.getFullYear()}-${(s.getMonth() + 1).toString().padStart(2, '0')}-${s.getDate().toString().padStart(2, '0')}`)
                          setPopSelectedSlot('')
                          if (selectedCalendarId) fetchAvailability(selectedCalendarId, (startDate || '').split('T')[0])
                        }
                        setPopOpen(open)
                      }}>
                        <PopoverTrigger>
                          <div className="underline text-[#444CE7] flex items-center gap-3 cursor-pointer">
                            <div className="flex items-center gap-1">
                              {/* <Calendar className="w-4 h-4" />  */}
                              <span>{format(new Date(startDate), "p, MMM d")}</span></div>
                          </div>
                        </PopoverTrigger>

                        <PopoverContent>
                          <div className="space-y-3">
                            <div className="text-sm font-medium">Select Date & Time</div>
                            <div className="grid grid-cols-1 gap-2">
                              <MiniCalendar
                                currentDate={currentDate}
                                setCurrentDate={setCurrentDate}
                                onDateChange={(ymd) => {
                                  setSelectedDateForAvailability(ymd)
                                  fetchAvailability(selectedCalendarId, ymd)
                                }}
                              />

                              <div>
                                <label className="text-xs font-medium block mb-1">Available slots <span className="text-red-600">*</span></label>
                                <Select
                                  value={popSelectedSlot}
                                  onValueChange={(val) => {
                                    setPopSelectedSlot(val)
                                    const s = slots.find((sl) => sl.label === val || `${sl.start}-${sl.end}` === val)
                                    if (s) {
                                      const trySet = (isoOrHuman: string) => {
                                        try {
                                          const d = new Date(isoOrHuman)
                                          if (!isNaN(d.getTime())) return toLocalInput(d)
                                        } catch { }
                                        if (isoOrHuman.includes('T')) return isoOrHuman
                                        return isoOrHuman
                                      }
                                      const sLocal = trySet(s.start)
                                      const eLocal = trySet(s.end)
                                      if (sLocal) setStartDate(sLocal)
                                      if (eLocal) setEndDate(eLocal)
                                      const yyyy = (sLocal || s.start).split('T')[0]
                                      setSelectedDateForAvailability(yyyy)
                                    }
                                  }}
                                >
                                  <SelectTrigger className="h-10">
                                    <SelectValue placeholder={slotLoading ? 'Loading...' : slots.length ? 'Select time' : 'No slots'} />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {slotLoading ? (
                                      <div className="p-2 text-center text-sm flex justify-center">
                                        <LoaderCircle className="h-4 w-4 animate-spin" />
                                      </div>
                                    ) : slots.length > 0 ? (
                                      slots.map((s, idx) => (
                                        <SelectItem key={idx} value={s.label || `${s.start}-${s.end}`}>
                                          {s.label || `${s.start} - ${s.end}`}
                                        </SelectItem>
                                      ))
                                    ) : (
                                      <div className="p-2 text-sm text-muted-foreground">No slots</div>
                                    )}
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>
                            <div className="flex justify-end gap-2">
                              <button className="px-3 py-1 rounded border" onClick={() => { setPopOpen(false) }}>Discard</button>
                              <button className="px-3 py-1 rounded bg-indigo-600 text-white" onClick={() => {
                                setPopOpen(false)
                              }}>Save</button>
                            </div>
                          </div>
                        </PopoverContent>
                      </Popover>
                      <span className="text-black pl-3">to</span>
                      <div
                        className="inline-block underline ml-3 text-[#444CE7] cursor-pointer"
                        onClick={() => {
                          const s = new Date(startDate)
                          setPopDate(`${s.getFullYear()}-${(s.getMonth() + 1).toString().padStart(2, '0')}-${s.getDate().toString().padStart(2, '0')}`)
                          setPopSelectedSlot('')
                          if (selectedCalendarId) fetchAvailability(selectedCalendarId, (startDate || '').split('T')[0])
                          setPopOpen(true)
                        }}
                      >
                        <div className="flex items-center gap-1">
                          {/* <Clock className="w-4 h-4 inline" /> */}
                          <span>{format(new Date(endDate), "p, MMM d")}</span></div>
                      </div>
                    </>
                  ) : null}
                </div>
                {errors.date && <p className="text-xs text-red-600 mt-1">{errors.date}</p>}
                {errors.slot && <p className="text-xs text-red-600 mt-1">{errors.slot}</p>}
              </div>
            </div>

            {/* Calendar selector */}
            <div className="grid grid-cols-[150px_1fr] items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center">
                  <Calendar className="w-3 h-3 text-muted-foreground" />
                </div>
                <label className="text-sm font-medium">Calendar <span className="text-red-600">*</span></label>
              </div>
              <div>
                <Select
                  value={selectedCalendarId}
                  onValueChange={(v) => {
                    setSelectedCalendarId(v)
                    const dateYmd = popDate || (startDate ? startDate.split('T')[0] : '')
                    if (v && dateYmd) {
                      setSelectedDateForAvailability(dateYmd)
                      fetchAvailability(v, dateYmd)
                    }
                  }}
                >
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="Select calendar" />
                  </SelectTrigger>
                  <SelectContent>
                    {calendars.map((c) => (
                      <SelectItem key={c.id} value={c.id?.toString?.() || c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.calendarId && <p className="text-xs text-red-600 mt-1">{errors.calendarId}</p>}
              </div>
            </div>

            {/* Team Member */}
            <div className="grid grid-cols-[150px_1fr] items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center">
                  <User className="w-3 h-3 text-muted-foreground" />
                </div>
                <label className="text-sm font-medium">Guests <span className="text-red-600">*</span></label>
              </div>
              <div>
                <TeamMemberSearch
                  value={teamMember}
                  onValueChange={(value) => setTeamMember(value)}
                  errorMessage={errors.teamMember}
                  required
                  hideLabel={true}
                  placeholder="Add guests"
                />
              </div>
            </div>

            {/* Location Type */}
            <div className="grid grid-cols-[150px_1fr] items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center">
                  <MapPin className="w-3 h-3 text-muted-foreground" />
                </div>
                <label className="text-sm font-medium">Location <span className="text-red-600">*</span></label>
              </div>
              <div>
                <Select
                  value={locationType}
                  onValueChange={(v) => setLocationType(v as 'In Person' | 'Online')}
                  disabled={!contact}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue placeholder="Choose Location" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="In Person">In person</SelectItem>
                    <SelectItem value="Online">Online</SelectItem>
                  </SelectContent>
                </Select>
                {errors.location && <p className="text-xs text-red-600 mt-1">{errors.location}</p>}
              </div>
            </div>

            {/* Contact */}
            {/* {!contactId && (
              <div className="grid grid-cols-[150px_1fr] items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center">
                    <User className="w-3 h-3 text-muted-foreground" />
                  </div>
                  <label className="text-sm font-medium">Contact <span className="text-red-600">*</span></label>
                </div>
                <div>
                  <ContactSearch
                    value={contact}
                    onValueChange={(value) => setContact(value)}
                    errorMessage={errors.contact}
                    required
                  />
                </div>
              </div>
            )} */}

            {/* Timezone */}
            {/* <div className="grid grid-cols-[150px_1fr] items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center">
                  <Clock className="w-3 h-3 text-muted-foreground" />
                </div>
                <label className="text-sm font-medium">Timezone <span className="text-red-600">*</span></label>
              </div>
              <div>
                <TimezoneSearch
                  value={popTimezone}
                  onValueChange={(value) => {
                    setPopTimezone(value)
                    setPopSelectedSlot("")
                  }}
                  errorMessage={errors.timezone}
                  required
                />
              </div>
            </div> */}

            {/* Meeting URL for Online */}
            {locationType === 'Online' && (
              <div className="grid grid-cols-[150px_1fr] items-start gap-4">
                <div className="flex items-center gap-2 pt-2">
                  <label className="text-sm font-medium">Meeting Link <span className="text-red-600">*</span></label>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <div className="rounded px-2 py-2 bg-white border flex items-center gap-2 w-full">
                      <Video className="w-4 h-4 text-muted-foreground" />
                      <Input
                        placeholder="https://zoom.us/..."
                        value={meetingLink}
                        onChange={(e: ChangeEvent<HTMLInputElement>) => setMeetingLink(e.target.value)}
                        disabled={!contact}
                      />
                    </div>
                    <button className="p-1"><Info className="w-4 h-4" /></button>
                  </div>
                  {errors.meetingUrl && <p className="text-xs text-red-600 mt-1">{errors.meetingUrl}</p>}
                </div>
              </div>
            )}

            {/* Address for In Person */}
            {/* {locationType === 'In Person' && (
              <div className="grid grid-cols-[150px_1fr] items-start gap-4">
                <div className="flex items-center gap-2 pt-2">
                  <label className="text-sm font-medium">Address <span className="text-red-600">*</span></label>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <div className="rounded px-2 py-2 bg-white border flex items-center gap-2 w-full">
                      <MapPin className="w-4 h-4 text-muted-foreground" />
                      <Input
                        placeholder="Enter address"
                        value={location}
                        onChange={(e: ChangeEvent<HTMLInputElement>) => setLocation(e.target.value)}
                        disabled={!contact}
                      />
                    </div>
                  </div>
                  {errors.person_address && <p className="text-xs text-red-600 mt-1">{errors.person_address}</p>}
                </div>
              </div>
            )} */}

            {/* Reminder Time */}
            {/* <div className="grid grid-cols-[150px_1fr] items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center">
                  <Clock className="w-3 h-3 text-muted-foreground" />
                </div>
                <label className="text-sm font-medium">Reminder (Before) <span className="text-red-600">*</span></label>
              </div>
              <div>
                <Select
                  value={reminderTime.toString()}
                  onValueChange={(v) => setReminderTime(parseInt(v, 10))}
                  disabled={!contact}
                >
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="Select Reminder Time" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">At time of event</SelectItem>
                    <SelectItem value="5">5 minutes before</SelectItem>
                    <SelectItem value="10">10 minutes before</SelectItem>
                    <SelectItem value="15">15 minutes before</SelectItem>
                    <SelectItem value="30">30 minutes before</SelectItem>
                    <SelectItem value="60">1 hour before</SelectItem>
                    <SelectItem value="120">2 hours before</SelectItem>
                    <SelectItem value="1440">1 day before</SelectItem>
                    <SelectItem value="2880">2 days before</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div> */}

            {/* Description with Rich Text Editor */}
            <div className="grid grid-cols-[150px_1fr] items-start gap-4">
              <label className="text-sm font-medium pt-2">Description <span className="text-red-600">*</span></label>
              <div>
                <div className="rounded-md border border-gray-300 p-2">
                  <div
                    ref={textRef}
                    contentEditable
                    onInput={(e) => setDescription((e.target as HTMLDivElement).innerHTML)}
                    className="empty:before:text-muted-foreground max-h-[200px] min-h-[90px] overflow-y-auto rounded-md border p-2 text-sm break-words whitespace-pre-wrap empty:before:content-[attr(data-placeholder)]"
                    suppressContentEditableWarning
                    aria-disabled={!selectedCalendarId}
                    data-placeholder="Add description"
                    onPaste={(e) => {
                      e.preventDefault()
                      const text = e.clipboardData.getData('text/plain')
                      document.execCommand('insertText', false, text)
                    }}
                  />
                  <TextEditorToolbar targetRef={textRef} />
                </div>
                {errors.description && <p className="text-xs text-red-600 mt-1">{errors.description}</p>}
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => {
                clearForm()
                onClose()
              }}
              className="h-11 px-6 text-base"
            >
              Cancel
            </Button>
            <Button
              className="h-11 px-6 text-base"
              onClick={handleSave}
              disabled={isSaving}
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Save
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}