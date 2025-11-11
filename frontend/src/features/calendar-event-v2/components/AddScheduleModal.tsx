"use client"

import { Dialog, DialogContent, DialogTitle, DialogHeader, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useState, useEffect, ChangeEvent, useRef } from "react"
import { getAllCalendarsList } from "../api/get-calendar"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"
import { MapPin, Info, Loader2, X, Link, NotebookText, Map, PlusCircle } from "lucide-react"
import { format } from "date-fns"
import { getAppointmentAvailability } from "../api/get-calendar-availability"
import { createAppointment } from "../api/create-appointment"
import MiniCalendar from "./mini-calendar"
import { toast } from "sonner"
import { useQueryClient } from "@tanstack/react-query"
// import { TextEditorToolbar } from "@/components/commonTextEditorToolbar/RichTextEditor"
// import { TeamMemberSearch } from "@/components/searchable-dropdowns/team-member-search"
// import TimezoneIconScheduleIcon from "@/assets/TimezoneIconSchedule.svg";
import { ContactSearch } from "@/components/searchable-dropdowns/contact-search"
import { TimezoneSearch } from "@/components/searchable-dropdowns/timezone-search"
import { getUserLocation } from "@/api/Employee"
import GuestIconsScheduleIcon from "@/assets/GuestIconsSchedule.svg";
import LocationIconScheduleIcon from "@/assets/LocationIconSchedule.svg";
import DateTimeIconScheduleIcon from "@/assets/DateTimeIconSchedule.svg";
import ZoomIconScheduleIcon from "@/assets/ZoomIconSchedule.svg"
import defaultcontactIMGSchedule from "@/assets/defaultcontactIMGSchedule.svg"
import calendarSvg from '@/assets/Calendar.svg'
import LostDealsReportsidebarIconSvg from '@/assets/LostDealsReportsidebarIcon.svg'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/components/ui/tooltip"

interface AddScheduleModalProps {
  open: boolean
  onClose: () => void
  contactId?: string
}

interface TimeSlot {
  start: string
  end: string
  label?: string
  start_time?: string
  end_time?: string
  calendar_timezone_time?: {
    start: string
    end: string
  }
}

export default function AddScheduleModal({ open, onClose, contactId }: AddScheduleModalProps) {
  const queryClient = useQueryClient()

  // For MiniCalendar
  const [currentDate, setCurrentDate] = useState(new Date())
  const [title, setTitle] = useState("")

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
  const [slots, setSlots] = useState<TimeSlot[]>([])
  // const [slotLoading, setSlotLoading] = useState<boolean>(false)
  const [selectedDateForAvailability, setSelectedDateForAvailability] = useState<string | null>(null)
  // const [hasLoadedSlots, setHasLoadedSlots] = useState<boolean>(false)

  // Location type: 'in_person' shows address, 'online' shows meeting link
  const [locationType, setLocationType] = useState<'In Person' | 'Online'>('Online')
  const [location, setLocation] = useState("")
  const [meetingLink, setMeetingLink] = useState("")
  const [description, setDescription] = useState("")
  const [reminderTime, setReminderTime] = useState<number>(5)
  const [errors, setErrors] = useState<{
    title?: string
    date?: string
    location?: string
    calendarId?: string
    description?: string
    teamMember?: string
    contact?: string
    timezone?: string
    slot?: string
    meetingUrl?: string
    person_address?: string
  }>({})
  const [isSaving, setIsSaving] = useState(false)

  const textRef = useRef<HTMLDivElement | null>(null)
  const [teamMember, setTeamMember] = useState<string>('')
  const [contacts, setContacts] = useState<string[]>([])

  useEffect(() => {
    getUserLocation().then((res) => {
      setPopTimezone(res?.timezone?.name || Intl.DateTimeFormat().resolvedOptions().timeZone)
    }).catch(() => {
      setPopTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone)
    })
  }, [])

  useEffect(() => {
    if (contactId) {
      setContacts([contactId])
    }
  }, [contactId])

  // Fetch calendars
  async function fetchCalendars() {
    try {
      const items: any = await getAllCalendarsList()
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
    //setSlotLoading(true)
    //setHasLoadedSlots(false)
    try {
      const tz = popTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone
      const res = await getAppointmentAvailability(calendarId, dateYmd, tz)

      const rawSlots = res?.slots || []

      if (!rawSlots || rawSlots.length === 0) {
        setSlots([])
        //setHasLoadedSlots(true)
        return
      }

      const normalized = rawSlots.map((s: any) => {
        const start = s.calendar_timezone_time?.start || s.start_time || s.start
        const end = s.calendar_timezone_time?.end || s.end_time || s.end

        const formatter = new Intl.DateTimeFormat('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
          timeZone: popTimezone || 'UTC'
        })

        const startLabel = formatter.format(new Date(start))
        const endLabel = formatter.format(new Date(end))

        return {
          ...s,
          start,
          end,
          start_time: extractTime(s.start_time || startLabel),
          end_time: extractTime(s.end_time || endLabel),
          label: `${startLabel} - ${endLabel}`,
          calendar_timezone_time: s.calendar_timezone_time || { start, end }
        }
      })

      setSlots(normalized)
      //setHasLoadedSlots(true)
    } catch (err) {
      console.error('fetchAvailability error', err)
      setSlots([])
      //setHasLoadedSlots(true)
    } finally {
      //setSlotLoading(false)
    }
  }

  useEffect(() => {
    fetchCalendars()
  }, [])

  useEffect(() => {
    if (calendars.length > 0 && !selectedCalendarId) {
      setSelectedCalendarId(calendars[0].id?.toString() || '')
    }
  }, [calendars, selectedCalendarId])

  useEffect(() => {
    if (selectedCalendarId && selectedDateForAvailability && popOpen) {
      fetchAvailability(selectedCalendarId, selectedDateForAvailability)
    }
  }, [selectedCalendarId, selectedDateForAvailability, popTimezone, popOpen])

  const handleSave = async () => {
    // Comprehensive validation
    const newErrors: any = {}

    if (!selectedCalendarId) newErrors.calendarId = "Select a calendar"
    if (!title.trim()) newErrors.title = "Title is required"
    if (!description.trim()) newErrors.description = "Description is required"
    if (!teamMember) newErrors.teamMember = "Please select a team member"
    if (contacts.length === 0) newErrors.contact = "Please select at least one contact"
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
      contact_ids: contacts.map(c => Number(c)),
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
    setContacts([])
    setLocationType("In Person")
    setLocation("")
    setMeetingLink("")
    setReminderTime(5)
    setPopSelectedSlot("")
    setSlots([])
    setErrors({})
    //setHasLoadedSlots(false)
    const now = new Date()
    setStartDate(toLocalInput(now))
    const endDefault = new Date(now.getTime() + 30 * 60 * 1000)
    setEndDate(toLocalInput(endDefault))
    setCurrentDate(new Date())
  }

  useEffect(() => {
    if (textRef.current && description !== textRef.current.innerHTML) {
      textRef.current.innerHTML = description || ''
    }
  }, [description])

  const handleContactAdd = (value: string) => {
    if (value && !contacts.includes(value)) {
      setContacts([...contacts, value])
    }
  }

  const handleContactRemove = (value: string) => {
    setContacts(contacts.filter(c => c !== value))
  }

  // Format date to YYYY-MM-DD in local timezone
  const formatDateToYMD = (date: Date): string => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const [popSelectedStartTime, setPopSelectedStartTime] = useState("");
  const [popSelectedEndTime, setPopSelectedEndTime] = useState("");

  const generate15MinTimes = () => {
    const times = [];
    let start = new Date();
    start.setHours(0, 0, 0, 0);

    for (let i = 0; i < 96; i++) {
      const h = start.getHours().toString().padStart(2, "0");
      const m = start.getMinutes().toString().padStart(2, "0");
      times.push(`${h}:${m}`);
      start.setMinutes(start.getMinutes() + 15);
    }

    return times;
  };

  const getNearest15MinSlot = (): string => {
    const now = new Date();
    const minutes = now.getMinutes();
    const rounded = Math.ceil(minutes / 15) * 15;
    now.setMinutes(rounded);
    now.setSeconds(0);
    now.setMilliseconds(0);

    const h = now.getHours().toString().padStart(2, "0");
    const m = now.getMinutes().toString().padStart(2, "0");
    return `${h}:${m}`;
  };

  const add30Minutes = (time: string): string => {
    const [h, m] = time.split(":").map(Number);
    const date = new Date();
    date.setHours(h, m, 0, 0);

    // ✅ Add 30 minutes
    date.setMinutes(date.getMinutes() + 30);

    const hh = date.getHours().toString().padStart(2, "0");
    const mm = date.getMinutes().toString().padStart(2, "0");
    return `${hh}:${mm}`;
  };

  useEffect(() => {
    const nearest = getNearest15MinSlot();
    const end = add30Minutes(nearest);

    setPopSelectedStartTime(nearest);
    setPopSelectedEndTime(end);

    // also update startDate and endDate fields
    const base = new Date();
    const [hh1, mm1] = nearest.split(":");

    base.setHours(Number(hh1), Number(mm1), 0, 0); // ✅ Fixed

    setStartDate(toLocalInput(base));

    const endDateObj = new Date(base.getTime() + 30 * 60 * 1000);
    setEndDate(toLocalInput(endDateObj));
  }, []);

  useEffect(() => {
    if (popOpen) {
      const nearest = getNearest15MinSlot();
      const end = add30Minutes(nearest);

      setPopSelectedStartTime(nearest);
      setPopSelectedEndTime(end);

      const base = new Date();
      const [hh1, mm1] = nearest.split(":");
      base.setHours(Number(hh1), Number(mm1), 0, 0);

      setStartDate(toLocalInput(base));

      const endDateObj = new Date(base.getTime() + 30 * 60 * 1000);
      setEndDate(toLocalInput(endDateObj));
    }
  }, [popOpen]);

  const [openExternalDialog, setOpenExternalDialog] = useState(false);
  const [externalInput, setExternalInput] = useState("");
  const [externalGuests, setExternalGuests] = useState<string[]>([]);
  const [externalError, setExternalError] = useState("");

  const isValidEmail = (email: string) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
  };

  const handleExternalSubmit = () => {
  if (!externalInput.trim()) {
    setExternalError("Email cannot be empty");
    return;
  }

  // Split by comma, trim, and remove empty items
  const enteredEmails = externalInput
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter((e) => e !== "");

    if (enteredEmails.length === 0) {
      setExternalError("Email cannot be empty");
      return;
    }

    // Validate all
    const invalidEmails = enteredEmails.filter((e) => !isValidEmail(e));
    if (invalidEmails.length > 0) {
      setExternalError(`Invalid email(s): ${invalidEmails.join(", ")}`);
      return;
    }

    // Filter duplicates
    const newEmails = enteredEmails.filter(
      (email) => !externalGuests.includes(email)
    );

    setExternalGuests((prev) => [...prev, ...newEmails]);

    setExternalInput("");
    setExternalError("");
    setOpenExternalDialog(false);
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) {
        clearForm()
        onClose()
      }
    }}>
      <DialogContent
        className="p-0 rounded-lg bg-white w-[95vw] md:max-w-[70%] lg:max-w-[900px] 2xl:max-w-[1024px] max-h-[95vh]"
      >
        <div className="h-full p-0 space-y-8">
          <div className="mb-1 sticky top-0 bg-white p-3 rounded-2xl">
            <DialogTitle className="text-lg font-semibold">Add Schedule</DialogTitle>
            {/* <DialogDescription className="text-sm text-muted-foreground">Create a new event and invite guests</DialogDescription> */}
          </div>

          <div className="space-y-5 overflow-y-auto max-h-[65vh] xl:min-h-[67vh] 2xl:min-h-[50vh] mb-0 px-3">

            {/* Title Name */}
            <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4 pt-1">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <img src={LostDealsReportsidebarIconSvg} className="w-3 h-3" />
                </div>
                <label className="text-sm font-medium">Title <span className="text-red-600">*</span></label>
              </div>
              <div className="min-w-0 w-full">
                <Input
                  className="h-10 w-full"
                  placeholder="Enter title"
                  value={title}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setTitle(e.target.value)}
                  disabled={!selectedCalendarId}
                />
                {errors.title && <p className="text-xs text-red-600 mt-1">{errors.title}</p>}
              </div>
            </div>

            {/* Date and Time */}
            <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <img src={DateTimeIconScheduleIcon} className="w-3 h-3" />
                </div>
                <label className="text-sm font-medium">Date & Time <span className="text-red-600">*</span></label>
              </div>
              <div className="space-y-2 min-w-0 w-full">
                <div className="text-sm text-muted-foreground flex">
                  {startDate && endDate ? (
                    <>
                      <Popover open={popOpen} onOpenChange={(open) => {
                        if (open) {
                          const s = new Date(startDate)
                          const dateYmd = formatDateToYMD(s)
                          setPopDate(dateYmd)
                          setSelectedDateForAvailability(dateYmd)
                          setPopSelectedSlot('')
                        }
                        setPopOpen(open)
                      }}>
                        <PopoverTrigger asChild>
                          <div className="underline text-blue-600 flex items-center gap-3 cursor-pointer">
                            <div className="flex items-center gap-1">
                              {/* <Calendar className="w-4 h-4 flex-shrink-0" /> */}
                              <span>{format(new Date(startDate), "p, MMM d")}</span>
                            </div>
                          </div>
                        </PopoverTrigger>

                        <PopoverContent side="right" align="start" className="w-auto px-3 pt-2 pb-2">
                          <div className="space-y-3">
                            <div className="text-xs font-medium">Select Date & Time</div>
                            <div className="grid grid-cols-1 gap-3">
                              <MiniCalendar
                                currentDate={currentDate}
                                setCurrentDate={setCurrentDate}
                                onDateChange={(ymd) => {
                                  setPopDate(ymd)
                                  setSelectedDateForAvailability(ymd)
                                  setPopSelectedSlot('')
                                }}
                              />

                              {/* Timezone */}
                              <div className="flex flex-col gap-1">
                                {/* <div className="flex items-center gap-1"> */}
                                  {/* <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                                    <img src={TimezoneIconScheduleIcon} className="w-3 h-3" />
                                  </div> */}
                                  {/* <label className="text-xs font-medium">Timezone <span className="text-red-600">*</span></label> */}
                                {/* </div> */}
                                <div className="min-w-0">
                                  <TimezoneSearch
                                    value={popTimezone}
                                    onValueChange={(value) => {
                                      setPopTimezone(value)
                                      setPopSelectedSlot("")
                                      setSlots([])
                                      //setHasLoadedSlots(false)
                                    }}
                                    errorMessage={errors.timezone}
                                    required
                                    showLabel={false}
                                  />
                                </div>
                              </div>

                              <>
                                <div className="flex flex-row gap-1 justify-between items-center">
                                    {/* Start Time */}
                                    <div className="w-[50%]">
                                      <label className="text-xs font-medium block mb-1">
                                        Start time <span className="text-red-600">*</span>
                                      </label>

                                      <Select
                                        value={popSelectedStartTime}
                                        onValueChange={(val) => {
                                          setPopSelectedStartTime(val);

                                          const date = new Date(popDate);
                                          const [h, m] = val.split(":");
                                          date.setHours(Number(h), Number(m));

                                          setStartDate(toLocalInput(date));
                                          setPopSelectedEndTime(""); // reset end time
                                        }}
                                      >
                                        <SelectTrigger className="h-10 w-full">
                                          <SelectValue placeholder="Select start time" />
                                        </SelectTrigger>

                                        <SelectContent>
                                          {generate15MinTimes().map((time, idx) => (
                                            <SelectItem key={idx} value={time}>
                                              {time}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    </div>

                                    {/* End Time */}
                                    <div className="w-[50%]">
                                      <label className="text-xs font-medium block mb-1">
                                        End time <span className="text-red-600">*</span>
                                      </label>

                                      <Select
                                        value={popSelectedEndTime}
                                        onValueChange={(val) => {
                                          setPopSelectedEndTime(val);

                                          const date = new Date(popDate);
                                          const [h, m] = val.split(":");
                                          date.setHours(Number(h), Number(m));

                                          setEndDate(toLocalInput(date));
                                        }}
                                      >
                                        <SelectTrigger className="h-10 w-full">
                                          <SelectValue placeholder="Select end time" />
                                        </SelectTrigger>

                                        <SelectContent>
                                          {generate15MinTimes()
                                            .filter((t) => {
                                              if (!popSelectedStartTime) return true;
                                              return t > popSelectedStartTime; // only times after start
                                            })
                                            .map((time, idx) => (
                                              <SelectItem key={idx} value={time}>
                                                {time}
                                              </SelectItem>
                                            ))}
                                        </SelectContent>
                                      </Select>
                                    </div>
                                </div>
                              </>


                              {/* <div>
                                <label className="text-xs font-medium block mb-1">
                                  Available slots <span className="text-red-600">*</span>
                                </label>
                                <Select
                                    value={popSelectedSlot}
                                    onValueChange={(val) => {
                                      setPopSelectedSlot(val)
                                      const s = slots.find((sl) => sl.label === val || `${sl.start}-${sl.end}` === val)
                                      if (s?.calendar_timezone_time) {
                                        const trySet = (isoOrHuman: string) => {
                                          try {
                                            const d = new Date(isoOrHuman)
                                            if (!isNaN(d.getTime())) return toLocalInput(d)
                                          } catch { }
                                          if (isoOrHuman.includes('T')) return isoOrHuman
                                          return isoOrHuman
                                        }
                                        const sLocal = trySet(s.calendar_timezone_time.start)
                                        const eLocal = trySet(s.calendar_timezone_time.end)
                                        if (sLocal) setStartDate(sLocal)
                                        if (eLocal) setEndDate(eLocal)
                                      }
                                    }}
                                >
                                  <SelectTrigger className="h-10 w-full">
                                    <SelectValue placeholder={
                                      slotLoading
                                        ? 'Loading...'
                                        : !hasLoadedSlots
                                          ? 'Select date first'
                                          : slots.length
                                            ? 'Select time'
                                            : 'No slots available'
                                    } />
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
                                    ) : hasLoadedSlots ? (
                                      <div className="p-2 text-sm text-muted-foreground text-center">
                                        No slots available
                                      </div>
                                    ) : null}
                                  </SelectContent>
                                </Select>
                              </div> */}
                            </div>
                            <div className="flex justify-end gap-2">
                              <Button variant="outline" size="sm" onClick={() => setPopOpen(false)}>
                                Discard
                              </Button>
                              <Button size="sm" onClick={() => setPopOpen(false)}>
                                Save
                              </Button>
                            </div>
                          </div>
                        </PopoverContent>
                      </Popover>
                      <span className="text-muted-foreground pl-3">to</span>
                      <div
                        className="inline-block underline ml-3 text-blue-600 cursor-pointer"
                        onClick={() => {
                          const s = new Date(startDate)
                          const dateYmd = formatDateToYMD(s)
                          setPopDate(dateYmd)
                          setSelectedDateForAvailability(dateYmd)
                          setPopSelectedSlot('')
                          setPopOpen(true)
                        }}
                      >
                        <div className="flex items-center gap-1">
                          {/* <Clock className="w-4 h-4 inline flex-shrink-0" /> */}
                          <span>{format(new Date(endDate), "p, MMM d")}</span>
                        </div>
                      </div>
                    </>
                  ) : null}
                </div>
                {errors.date && <p className="text-xs text-red-600 mt-1">{errors.date}</p>}
                {errors.slot && <p className="text-xs text-red-600 mt-1">{errors.slot}</p>}
              </div>
            </div>

            {/* Contact - Multi-select */}
            {!contactId && (
              <div className="flex flex-col items-start md:grid grid-cols-[160px_1fr] gap-1 md:gap-4">
                <div className="flex items-center gap-2 pt-2">
                  <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                    <img src={GuestIconsScheduleIcon} className="w-3 h-3" />
                  </div>
                  <label className="text-sm font-medium">Guests <span className="text-red-600">*</span></label>
                </div>
                <div className="flex items-start gap-2">
                  <div className="min-w-0 space-y-2 w-full">
                    <ContactSearch
                      value=""
                      onValueChange={handleContactAdd}
                      errorMessage={errors.contact}
                      label=" "
                      required
                    />
                    {contacts.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {contacts.map((contactId) => (
                          <div
                            key={contactId}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 rounded-md text-sm"
                          >
                            <img src={defaultcontactIMGSchedule} className="w-4 h-4" />
                            <span className="text-xs ">Contact #{contactId}</span>
                            <button
                              type="button"
                              onClick={() => handleContactRemove(contactId)}
                              className="hover:bg-gray-200 rounded p-0.5"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    {externalGuests.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {externalGuests.map((email) => (
                          <div
                            key={email}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 rounded-md text-sm"
                          >
                            <img src={defaultcontactIMGSchedule} className="w-4 h-4" />
                            <span className="text-xs">{email}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setExternalGuests((prev) => prev.filter((e) => e !== email))
                              }
                              className="hover:bg-blue-200 rounded p-0.5"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="pt-2" onClick={() => setOpenExternalDialog(true)}>
                            <PlusCircle className='text-[var(--crm-btn-color)] h-5 w-5 cursor-pointer hover:text-[var(--crm-btnHover-color)]' />
                          </div>
                        </TooltipTrigger>
                        <TooltipContent side="top" align="center" className="">
                          Add participants who are not in your contacts
                        </TooltipContent>
                      </Tooltip>
                  </TooltipProvider>

                  <Dialog open={openExternalDialog} onOpenChange={setOpenExternalDialog}>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle>Add External Users</DialogTitle>
                      </DialogHeader>

                      <div className="space-y-3 pt-2">
                        <label className="text-sm font-medium">Email address</label>
                        <Input
                          placeholder="Enter email(s), separated by commas"
                          value={externalInput}
                          onChange={(e) => {
                            setExternalInput(e.target.value);
                            setExternalError("");
                          }}
                          className="mt-1"
                        />
                        {externalError && (
                          <p className="text-red-600 text-xs mt-1">{externalError}</p>
                        )}
                      </div>

                      <DialogFooter className="pt-2">
                        <Button
                          variant="outline"
                          onClick={() => {
                            setExternalInput("");
                            setExternalError("");
                            setOpenExternalDialog(false);
                          }}
                        >
                          Discard
                        </Button>

                        <Button
                          onClick={handleExternalSubmit}
                        >
                          Submit
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            )}

            {/* Location Type */}
            <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <img src={LocationIconScheduleIcon} className="w-3 h-3" />
                </div>
                <label className="text-sm font-medium">Location</label>
              </div>
              <div className="min-w-0 w-full">
                <Select
                  value={locationType}
                  onValueChange={(v) => setLocationType(v as 'In Person' | 'Online')}
                  disabled={contacts.length === 0}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue placeholder="Choose Location" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Online">Online</SelectItem>
                    <SelectItem value="In Person">In person</SelectItem>
                  </SelectContent>
                </Select>
                {errors.location && <p className="text-xs text-red-600 mt-1">{errors.location}</p>}
              </div>
            </div>

            {/* Meeting URL for Online */}
            {locationType === 'Online' && (
              <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                    <Link className="w-3 h-3 text-muted-foreground" />
                  </div>
                  <label className="text-sm font-medium">Meeting Link</label>
                </div>
                <div className="min-w-0 w-full">
                  <div className="flex items-center gap-2">
                    <div className="rounded px-2 py-2 bg-white border border-[#444ce7] flex items-center gap-2 w-full min-w-0">
                      {/* <Video className="w-4 h-4 text-muted-foreground flex-shrink-0" /> */}
                      <img src={ZoomIconScheduleIcon} className="w-5 h-4" />
                      <Input
                        placeholder="https://zoom.us/..."
                        value={meetingLink}
                        onChange={(e: ChangeEvent<HTMLInputElement>) => setMeetingLink(e.target.value)}
                        disabled={contacts.length === 0}
                        className="border-0 p-0 h-auto focus-visible:ring-0 focus-visible:ring-offset-0"
                      />
                    </div>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button className="flex-shrink-0"><Info className="w-5 h-5" stroke="#444ce7" /></button>
                        </TooltipTrigger>
                        <TooltipContent side="top" align="center" className="">
                          Paste the full meeting link here. It will be shared with participants.
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  {errors.meetingUrl && <p className="text-xs text-red-600 mt-1">{errors.meetingUrl}</p>}
                </div>
              </div>
            )}

            {/* Address for In Person */}
            {locationType === 'In Person' && (
              <div className="flex flex-col items-start md:grid grid-cols-[160px_1fr] gap-1 md:gap-4">
                <div className="flex items-center gap-2 pt-2">
                  <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                    <Map className="w-3 h-3 text-muted-foreground" />
                  </div>
                  <label className="text-sm font-medium">Address</label>
                </div>
                <div className="min-w-0 w-full">
                  <div className="flex items-center gap-2">
                    <div className="rounded px-2 py-2 bg-white border flex items-center gap-2 w-full min-w-0">
                      <MapPin className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      <Input
                        placeholder="Enter address"
                        value={location}
                        onChange={(e: ChangeEvent<HTMLInputElement>) => setLocation(e.target.value)}
                        disabled={contacts.length === 0}
                        className="border-0 p-0 h-auto focus-visible:ring-0 focus-visible:ring-offset-0"
                      />
                    </div>
                  </div>
                  {errors.person_address && <p className="text-xs text-red-600 mt-1">{errors.person_address}</p>}
                </div>
              </div>
            )}

            {/* Description with Rich Text Editor */}
            <div className="flex flex-col items-start md:grid grid-cols-[160px_1fr] gap-1 md:gap-4">
              <div className="flex items-center gap-2 pt-2">
                  <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                    <NotebookText className="w-3 h-3 text-muted-foreground" />
                  </div>
                  <label className="text-sm font-medium">Description</label>
                </div>
              <div className="min-w-0 w-full">
                {/* <div className="rounded-md border border-gray-300 p-2"> */}
                  {/* <div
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
                  /> */}
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Add description"
                    aria-disabled={!selectedCalendarId}
                    className="w-full max-h-[80px] min-h-[60px] overflow-y-auto rounded-md border p-2 text-sm resize-none focus:outline-none"
                  />
                  {/* <TextEditorToolbar targetRef={textRef} /> */}
                {/* </div> */}
                {errors.description && <p className="text-xs text-red-600 mt-1">{errors.description}</p>}
              </div>
            </div>

            {/* Calendar selector */}
            <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <img src={calendarSvg} className="w-3 h-3" />
                </div>
                <label className="text-sm font-medium">Choose Calendar</label>
              </div>
              <div className="min-w-0 w-full">
                <Select
                  value={selectedCalendarId}
                  onValueChange={(v) => {
                    setSelectedCalendarId(v)
                    const dateYmd = popDate || (startDate ? startDate.split('T')[0] : '')
                    if (v && dateYmd) {
                      setSelectedDateForAvailability(dateYmd)
                    }
                  }}
                >
                  <SelectTrigger className="h-10 w-full">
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
            {/* <div className="grid grid-cols-[160px_1fr] items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <User className="w-3 h-3 text-muted-foreground" />
                </div>
                <label className="text-sm font-medium">Team Member <span className="text-red-600">*</span></label>
              </div>
              <div className="min-w-0">
                <TeamMemberSearch
                  value={teamMember}
                  onValueChange={(value) => setTeamMember(value)}
                  errorMessage={errors.teamMember}
                  label=" "
                  required
                />
              </div>
            </div> */}

            {/* Reminder Time */}
            {/* <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4">
              <div className="flex items-center gap-2"> */}
                {/* <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <img src={LocationIconScheduleIcon} className="w-3 h-3" />
                </div> */}
                {/* <label className="text-sm font-medium">Reminder <span className="text-red-600">*</span></label>
              </div>
              <div className="min-w-0 w-full">
                <Select
                  value={reminderTime.toString()}
                  onValueChange={(v) => setReminderTime(parseInt(v, 10))}
                  disabled={contacts.length === 0}
                >
                  <SelectTrigger className="h-10 w-full">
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
          </div>

          {/* Save Button */}
          <div className="flex justify-end gap-3 pt-2 p-3">
            <Button
              variant="outline"
              onClick={() => {
                clearForm()
                onClose()
              }}
              className="h-10 px-6"
            >
              Cancel
            </Button>
            <Button
              className="h-10 px-6"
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
