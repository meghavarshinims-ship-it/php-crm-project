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
import { format, isValid, parse } from "date-fns"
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
import GoogleMeetIcon from "@/assets/GoogleMeetIcon.svg"
import TeamsIcon from "@/assets/teamsIcon.svg"
import defaultcontactIMGSchedule from "@/assets/defaultcontactIMGSchedule.svg"
import calendarSvg from '@/assets/Calendar.svg'
import LostDealsReportsidebarIconSvg from '@/assets/LostDealsReportsidebarIcon.svg'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/components/ui/tooltip"
import { getContactById } from "@/api/contact";
import { useAuth } from "@/context/AuthContext"
import { getEmployeeDefaultCalendar } from "../api/get-default-calendar"
import { getTimeZones } from "../api/get-timezone"
import axios from "axios"
import ColorPickerPopover from "@/components/ui/ColorPicker"

interface AddScheduleModalProps {
  open: boolean
  onClose: () => void
  contactId?: string
  editData?: any
  isEditMode?: boolean
  appointmentId?: string
  appointmentSource?: string;
  inlineMode?: boolean;
  opportunityId?: string | number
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

export default function AddScheduleModal({ open, onClose, contactId, editData, isEditMode = false, appointmentId, opportunityId, inlineMode = false, appointmentSource = "Calendar Source", }: AddScheduleModalProps) {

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
  const [popSelectedStartTime, setPopSelectedStartTime] = useState("");
  const [popSelectedEndTime, setPopSelectedEndTime] = useState("");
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
  const { user } = useAuth()
  const colors = [
    "#4DB251", "#FFBF00", "#02BCD9", "#DF2D75",
    "#DE682C", "#A32CDE",
  ];

  useEffect(() => {
    if (!open || !isEditMode || !editData) return;

    // Basic fields
    setTitle(editData.appointment_title || "")
    setDescription(editData.additional_info || "")
    setLocationType(editData.meeting_location === "In Person" ? "In Person" : "Online")
    setLocation(editData.person_address || "")
    setMeetingLink(editData.meeting_url || "")
    setPopTimezone(editData.user_timezone || Intl.DateTimeFormat().resolvedOptions().timeZone)
    setSelectedCalendarId(editData.calendar_id ? String(editData.calendar_id) : "")

    const guestsArray = Array.isArray(editData.guest_list)
      ? editData.guest_list.map((g: any, idx: number) => {
        if (typeof g === "string") {
          // Non-contact guest — plain email
          return { id: `external-${idx}`, email: g };
        }

        // ✅ Use contact_id if present
        return {
          id: g.contact_id?.toString() || g.id?.toString() || `contact-${idx}`,
          email: g.email || `${g.first_name ?? ""} ${g.last_name ?? ""}`.trim() || `Contact-${idx}`,
        };
      })
      : [];

    setContacts(guestsArray);

    // if (Array.isArray(editData.guest_non_contacts)) {
    //   setExternalGuests(editData.guest_non_contacts)
    // }

    // ✅ Parse "YYYY-MM-DD HH:mm" safely for all browsers
    try {
      // ✅ Handles both "Nov 10, 2025 04:30 PM" and "2025-11-10 04:30"
      // ✅ Robust date parser for backend format
      const parseBackendDate = (s: string) => {
        if (!s) return null;

        // Try known backend formats explicitly
        const formatsToTry = [
          "MMM dd, yyyy hh:mm a", // e.g. Nov 11, 2025 10:00 AM
          "yyyy-MM-dd HH:mm",     // e.g. 2025-11-11 10:00
          "yyyy-MM-dd hh:mm a"    // fallback variant
        ];

        for (const fmt of formatsToTry) {
          const parsed = parse(s, fmt, new Date());
          if (isValid(parsed)) return parsed;
        }

        // Fallback to native parsing (rare)
        const fallback = new Date(s);
        return isValid(fallback) ? fallback : null;
      };

      const sDate = parseBackendDate(editData.start_time)
      const eDate = parseBackendDate(editData.end_time)

      if (sDate) setStartDate(toLocalInput(sDate))
      if (eDate) setEndDate(toLocalInput(eDate))

      // ✅ Fetch availability for this date, include current slot
      if (selectedCalendarId && sDate && eDate) {
        const ymd = formatDateToYMD(sDate);
        fetchAvailability(selectedCalendarId, ymd, { start: sDate, end: eDate });
      }

      // ✅ Ensure edit date is reflected in calendar & popover
      if (sDate) {
        const editYmd = formatDateToYMD(sDate);
        setCurrentDate(sDate);
        setPopDate(editYmd);
        setSelectedDateForAvailability(editYmd);

        // ✅ Fetch available slots for that edit date (so dropdown shows all slots)
        if (selectedCalendarId) {
          fetchAvailability(selectedCalendarId, editYmd, { start: sDate, end: eDate });
        }
      }

      // ✅ Optionally set visible slot labels (for display)
      const formatTimeLabel = (date: Date) =>
        date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })

      if (sDate) setPopSelectedStartTime(formatTimeLabel(sDate))
      if (eDate) setPopSelectedEndTime(formatTimeLabel(eDate))

      // ✅ Inject current appointment time as an available slot (so it's selectable in the popover dropdown)
      if (sDate && eDate) {
        const formatTimeLabel = (date: Date) =>
          date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });

        const syntheticSlot = {
          start: sDate.toISOString(),
          end: eDate.toISOString(),
          start_time: formatTimeLabel(sDate),
          end_time: formatTimeLabel(eDate),
          label: `${formatTimeLabel(sDate)} - ${formatTimeLabel(eDate)}`,
          calendar_timezone_time: {
            start: sDate.toISOString(),
            end: eDate.toISOString(),
          },
        };

        // 🧠 Only add if not already in slots
        setSlots((prev) => {
          const exists = prev.some(
            (s) =>
              s.start_time === syntheticSlot.start_time &&
              s.end_time === syntheticSlot.end_time
          );
          return exists ? prev : [syntheticSlot, ...prev];
        });

        console.log("🕓 Injected edit slot:", syntheticSlot);
      }
    } catch (err) {
      console.warn("❌ Failed to parse date:", err)
    }
  }, [open, isEditMode, editData])

  useEffect(() => {
    const loadTimezone = async () => {
      try {
        // 1️⃣ Try user’s timezone from backend
        const userRes = await getUserLocation();
        if (userRes?.timezone?.name) {
          console.log("✅ User timezone:", userRes.timezone.name);
          setPopTimezone(userRes.timezone.name);
          return;
        }

        // 2️⃣ Otherwise, fetch list of timezones from API
        const zones = await getTimeZones();
        const systemZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

        // Try to match system timezone with API list
        const matchedZone = zones?.find((z: any) => z.name === systemZone);

        // 3️⃣ Set matched zone or fallback to first
        setPopTimezone(matchedZone?.name || zones?.[0]?.name || systemZone);
        console.log("🌍 Default timezone set:", matchedZone?.name || systemZone);
      } catch (err) {
        console.error("❌ Failed to fetch timezone:", err);
        setPopTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone);
      }
    };

    loadTimezone();
  }, []);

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

  useEffect(() => {
    console.log("🕒 Timezone selected:", popTimezone);
  }, [popTimezone]);

  // ✅ Fetch default calendar when dialog opens
  useEffect(() => {
    if (open && user?.id) {
      (async () => {
        try {
          const res = await getEmployeeDefaultCalendar(user.id);
          if (res?.data?.calendar_id) {
            const defaultId = res.data.calendar_id.toString();

            // Wait until calendars are loaded, then select it if it exists
            if (calendars.length > 0) {
              const match = calendars.find(c => c.id?.toString() === defaultId);
              if (match) {
                setSelectedCalendarId(defaultId);
                return;
              }
            }

            // Otherwise set it optimistically and refresh list
            setSelectedCalendarId(defaultId);
            if (calendars.length === 0) await fetchCalendars();
          }
        } catch (err) {
          console.error("❌ Failed to fetch default calendar:", err);
        }
      })();
    }
  }, [open, user?.id, calendars.length]);

  useEffect(() => {
    if (!open) setSelectedCalendarId('');
  }, [open]);


  // function extractTime(datetime: string): string {
  //   const parts = datetime.split(' ')
  //   if (parts.length >= 2) {
  //     return parts.slice(1).join(' ')
  //   }
  //   return datetime
  // }

  // ✅ Updated fetchAvailability — skips auto-slot logic in edit mode
  async function fetchAvailability(calendarId: string, dateYmd: string, existingEditSlot?: { start: Date, end: Date | null }) {
    if (!calendarId || !dateYmd) {
      setSlots([]);
      return;
    }

    try {
      const tz = popTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
      const res = await getAppointmentAvailability(calendarId, dateYmd, tz);
      const rawSlots = res?.slots || [];

      const formatter = new Intl.DateTimeFormat("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
        timeZone: tz,
      });

      // Normalize API slots
      let normalized = rawSlots.map((s: any) => {
        const start = s.calendar_timezone_time?.start || s.start_time || s.start;
        const end = s.calendar_timezone_time?.end || s.end_time || s.end;
        const startLabel = formatter.format(new Date(start));
        const endLabel = formatter.format(new Date(end));

        return {
          ...s,
          start,
          end,
          start_time: startLabel,
          end_time: endLabel,
          label: `${startLabel} - ${endLabel}`,
          calendar_timezone_time: s.calendar_timezone_time || { start, end },
        };
      });

      // ✅ If editing and the current slot isn't part of fetched slots → inject it manually
      if (isEditMode && existingEditSlot?.start && existingEditSlot?.end) {
        const editStart = existingEditSlot.start.toISOString();
        const editEnd = existingEditSlot.end.toISOString();

        const exists = normalized.some(
          (s: any) =>
            new Date(s.start).getTime() === new Date(editStart).getTime() &&
            new Date(s.end).getTime() === new Date(editEnd).getTime()
        );

        if (!exists) {
          const editSlot = {
            start: editStart,
            end: editEnd,
            start_time: formatter.format(existingEditSlot.start),
            end_time: formatter.format(existingEditSlot.end),
            label: `${formatter.format(existingEditSlot.start)} - ${formatter.format(existingEditSlot.end)}`,
            calendar_timezone_time: { start: editStart, end: editEnd },
          };
          normalized = [editSlot, ...normalized]; // prepend your edit slot
        }
      }

      setSlots(normalized);

      // ✅ If in edit mode, make sure dropdown stays preselected
      if (isEditMode && existingEditSlot?.start && existingEditSlot?.end) {
        const startLabel = formatter.format(existingEditSlot.start);
        const endLabel = formatter.format(existingEditSlot.end);
        setPopSelectedStartTime(startLabel);
        setPopSelectedEndTime(endLabel);
      }

      // 🚫 Skip auto-selecting when editing
      if (!isEditMode) {
        const now = new Date();
        let nearestSlot = normalized[0];
        let smallestDiff = Infinity;
        for (const slot of normalized) {
          const slotStart = new Date(slot.calendar_timezone_time.start);
          const diff = Math.abs(slotStart.getTime() - now.getTime());
          if (diff < smallestDiff) {
            smallestDiff = diff;
            nearestSlot = slot;
          }
        }
        if (nearestSlot) {
          const startObj = new Date(nearestSlot.calendar_timezone_time.start);
          const endObj = new Date(nearestSlot.calendar_timezone_time.end);
          setPopSelectedStartTime(nearestSlot.start_time);
          setPopSelectedEndTime(nearestSlot.end_time);
          setStartDate(toLocalInput(startObj));
          setEndDate(toLocalInput(endObj));
        }
      }
    } catch (err) {
      console.error("fetchAvailability error", err);
      setSlots([]);
    }
  }

  // ✅ Updated useEffect (prevents overwriting edit data)
  useEffect(() => {
    if (!open || !selectedCalendarId) return;

    const today = formatDateToYMD(new Date());
    setPopDate(today);
    setSelectedDateForAvailability(today);
    fetchAvailability(selectedCalendarId, today);
  }, [open, selectedCalendarId, popTimezone]);

  useEffect(() => {
    fetchCalendars()
  }, [])

  useEffect(() => {
    if (!open || !selectedCalendarId || isEditMode) return;
    const today = formatDateToYMD(new Date());
    setPopDate(today);
    setSelectedDateForAvailability(today);
    fetchAvailability(selectedCalendarId, today);
  }, [open, selectedCalendarId, popTimezone]);

  useEffect(() => {
    // ✅ Only run this setup when adding a new schedule, not editing
    if (open && !isEditMode) {
      // Reset external guests
      setExternalGuests([]);
      setExternalInput("");
      setExternalError("");

      // 🕓 Set time slot near current time
      const now = new Date();
      const minutes = now.getMinutes();
      const rounded = new Date(now);
      // Round up to nearest 30 mins
      rounded.setMinutes(minutes < 30 ? 30 : 0, 0, 0);
      if (minutes >= 30) rounded.setHours(now.getHours() + 1);

      const end = new Date(rounded.getTime() + 30 * 60 * 1000);

      setStartDate(toLocalInput(rounded));
      setEndDate(toLocalInput(end));

      // Update selected slot fields
      const timeLabel = new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
      const startLabel = timeLabel.format(rounded);
      const endLabel = timeLabel.format(end);

      setPopSelectedStartTime(startLabel);
      setPopSelectedEndTime(endLabel);
    }
  }, [open, isEditMode]);


  useEffect(() => {
    if (calendars.length > 0 && !selectedCalendarId) {
      setSelectedCalendarId(calendars[0].id?.toString() || '')
    }
  }, [calendars, selectedCalendarId])

  useEffect(() => {
    // 🧠 Prevent overwriting existing times during edit
    if (!selectedCalendarId || !selectedDateForAvailability) return;
    if (isEditMode) return; // 🚫 Skip fetching availability while editing

    fetchAvailability(selectedCalendarId, selectedDateForAvailability);
  }, [selectedCalendarId, selectedDateForAvailability, popTimezone, isEditMode]);

  const handleSave = async () => {
    // Comprehensive validation
    const newErrors: any = {}

    if (!selectedCalendarId) newErrors.calendarId = "Select a calendar"
    if (!title.trim()) newErrors.title = "Title is required"
    // if (!description.trim()) newErrors.description = "Description is required"
    // if (!teamMember) newErrors.teamMember = "Please select a team member"
    if (contacts.length === 0) newErrors.contact = "Please select at least one contact"
    if (!popTimezone) newErrors.timezone = "Please select a timezone"
    if (!startDate || !endDate) newErrors.date = "Start + End time required"
    if (!popSelectedSlot && startDate && endDate) {
      setPopSelectedSlot(`${startDate}-${endDate}`)
    }
    // if (!popSelectedSlot) newErrors.slot = "Please select a slot"
    // if (!locationType) newErrors.location = "Location is required"

    // if (locationType === 'Online' && !meetingLink.trim()) {
    //   newErrors.meetingUrl = "Meeting link is required for online events"
    // }
    // if (locationType === 'In Person' && !location.trim()) {
    //   newErrors.person_address = "Address is required for in-person events"
    // }

    setErrors(newErrors)

    if (Object.keys(newErrors).length > 0) {
      toast.error("Please fill all required fields", { duration: 3000 })
      return
    }

    setIsSaving(true)

    const parseTimeToMinutes = (timeStr: string): number => {
      if (!timeStr) return 0;
      const match = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
      if (!match) return 0;
      let [, hh, mm, period] = match;
      let hours = parseInt(hh, 10);
      const minutes = parseInt(mm, 10);
      if (period?.toUpperCase() === "PM" && hours < 12) hours += 12;
      if (period?.toUpperCase() === "AM" && hours === 12) hours = 0;
      return hours * 60 + minutes;
    };

    const startMinutes = parseTimeToMinutes(popSelectedStartTime);
    const endMinutes = parseTimeToMinutes(popSelectedEndTime);

    const selectedSlot = slots.find((s) => {
      const sStart = parseTimeToMinutes(s.start_time || "");
      const sEnd = parseTimeToMinutes(s.end_time || "");
      return sStart === startMinutes && sEnd === endMinutes;
    });


    // ✅ If selected slot not found in fetched list, fallback to manual start/end times
    let startIso = selectedSlot?.calendar_timezone_time?.start;
    let endIso = selectedSlot?.calendar_timezone_time?.end;

    if (!startIso || !endIso) {
      // Use startDate/endDate from state (user-changed)
      const manualStart = new Date(startDate);
      const manualEnd = new Date(endDate);

      if (!isValid(manualStart) || !isValid(manualEnd)) {
        toast.error("Invalid slot selection", { duration: 3000 });
        setIsSaving(false);
        return;
      }

      startIso = manualStart.toISOString();
      endIso = manualEnd.toISOString();
    }

    // Format times
    const formattedStart = format(new Date(startIso), 'yyyy-MM-dd HH:mm');
    const formattedEnd = format(new Date(endIso), 'yyyy-MM-dd HH:mm');

    const payload = {
      appointment_title: title,
      calendar_id: Number(selectedCalendarId),
      guest_list: [
        ...externalGuests,
        ...contacts.map((c) => c.email),
      ],
      team_member: teamMember ? Number(teamMember) : null,
      start_time: formattedStart,
      end_time: formattedEnd,
      meeting_location: locationType,
      meeting_url: locationType === "Online" ? meetingLink.trim() || null : null, // ✅ Add this
      person_address: locationType === "In Person" ? location : null,
      additional_info: description || "",
      user_timezone: popTimezone || "UTC",
      appointment_source: appointmentSource, // ✅ changed per your payload
      reminder_enabled: true,
      reminder_before_minutes: reminderTime || 30,
      reminder_type: "email",
      opportunity_id: opportunityId || null,
      appointment_color: selectedColor
    };

    if (editData?.appointment_color) {
      setSelectedColor(editData.appointment_color);
    }

    try {
      if (isEditMode && appointmentId) {
        await axios.put(`/calendar-appointment/event/${appointmentId}`, payload)
        toast.success("Appointment updated successfully", { duration: 3000 })
        queryClient.invalidateQueries({ queryKey: ["appointment", appointmentId] })
      } else {
        await createAppointment(payload)
        toast.success("Appointment created successfully", { duration: 3000 })
      }

      queryClient.invalidateQueries({ queryKey: ["appointment", appointmentId] });
      queryClient.invalidateQueries({ queryKey: ['list-appointments'] })
      clearForm()
      onClose()
    } catch (err) {
      console.error("❌ Failed:", err)
      toast.error(isEditMode ? "Failed to update appointment" : "Failed to create appointment", { duration: 3000 })
    } finally {
      setIsSaving(false)
    }
  }

  const clearForm = () => {
    setTitle("")
    setDescription("")
    setTeamMember("")
    if (!contactId) {
      setContacts([]);
    }
    setLocationType("Online")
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

  // const handleContactAdd = async (id: string) => {
  //   if (!id || contacts.some((c) => c.id === id)) return;

  //   try {
  //     const res = await getContactById(Number(id));

  //     // ✅ Handle different possible response shapes
  //     const contact =
  //       res?.data?.data || // Case: axios returns { data: { data: { ...contact } } }
  //       res?.data ||       // Case: axios returns { data: { ...contact } }
  //       res;               // Case: axios returns contact directly (your actual case)

  //     if (!contact?.id) {
  //       console.warn("⚠️ Unexpected contact response:", res);
  //       toast.error("Contact details not found.");
  //       return;
  //     }

  //     const email = contact.email?.trim();
  //     const fullName = `${contact.first_name ?? ""} ${contact.last_name ?? ""}`.trim();

  //     // ✅ Fallback to name or placeholder
  //     const valueToStore = email || fullName || `Contact-${id}`;

  //     setContacts((prev) => [...prev, { id, email: valueToStore }]);
  //   } catch (error) {
  //     console.error("❌ Failed to fetch contact details:", error);
  //     toast.error("Unable to fetch contact details");
  //   }
  // };

  const handleContactAdd = async (id: string) => {
    if (!id || contacts.some((c) => c.id === id)) return;
    try {
      const res = await getContactById(Number(id));
      const c = res?.data?.data ?? res?.data ?? res;

      const email = c.email?.trim() || `${c.first_name ?? ""} ${c.last_name ?? ""}`.trim();
      const profile = c.profile; // <-- API profile URL

      setContacts((prev) => [
        ...prev,
        { id, email, profile }
      ]);
    } catch {
      toast.error("Unable to fetch contact details");
    }
  };

  const handleContactRemove = (id: string) => {
    setContacts((prev) => prev.filter((c) => c.id !== id));
  };

  // Format date to YYYY-MM-DD in local timezone
  const formatDateToYMD = (date: Date): string => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  // When I paste meeting inputs, fetch the Icon 
  const getPlatformIcon = (url: string) => {
    if (!url) return ZoomIconScheduleIcon; // default icon

    const lower = url.toLowerCase();

    if (lower.includes("zoom.us")) return ZoomIconScheduleIcon;
    if (lower.includes("meet.google.com")) return GoogleMeetIcon;
    if (lower.includes("teams.microsoft.com")) return TeamsIcon;

    return ZoomIconScheduleIcon; // fallback
  };

  const [platformIcon, setPlatformIcon] = useState(ZoomIconScheduleIcon);

  const handleLinkChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setMeetingLink(value);
    setPlatformIcon(getPlatformIcon(value));
  };


  const [openExternalDialog, setOpenExternalDialog] = useState(false);
  const [externalInput, setExternalInput] = useState("");
  const [externalGuests, setExternalGuests] = useState<string[]>([]);
  const [externalError, setExternalError] = useState("");
  const [contacts, setContacts] = useState<{ id: string; email: string; profile?: string }[]>([])
  const [selectedColor, setSelectedColor] = useState<string>("#4DB251"); // default or empty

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

  const availableEndSlots = popSelectedStartTime
    ? slots.filter((s) => {
      const slotStart = parseTimeToMinutes(s.start_time || "");
      const selectedStart = parseTimeToMinutes(popSelectedStartTime);
      return slotStart >= selectedStart; // show same & later slots
    })
    : slots;

  function parseTimeToMinutes(timeStr: string): number {
    if (!timeStr) return 0;

    // Handle 12-hour formats like "10:30 AM"
    const match = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
    if (!match) return 0;

    let [, hh, mm, period] = match;
    let hours = parseInt(hh, 10);
    const minutes = parseInt(mm, 10);

    if (period?.toUpperCase() === "PM" && hours < 12) hours += 12;
    if (period?.toUpperCase() === "AM" && hours === 12) hours = 0;

    return hours * 60 + minutes;
  }

  useEffect(() => {
    if (!contactId) return;

    getContactById(Number(contactId)).then((res) => {
      const c = res?.data?.data ?? res?.data ?? res;
      const email = c.email?.trim() || `${c.first_name ?? ""} ${c.last_name ?? ""}`.trim();
      const profile = c.profile;
      setContacts([{ id: contactId, email, profile }]);
    });
  }, [contactId, editData]);


  useEffect(() => {
    if (contactId) {
      console.log("Selected Contact ID:", contactId);
    }
  }, [contactId]);

  if (inlineMode) {
    // Render inline form (NO dialog)
    return (
      <div className="w-full mx-auto bg-white">
        <div className="space-y-5 overflow-y-auto max-h-[65vh] mb-0 px-1 py-2">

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
                            {/* <span>{format(new Date(startDate), "p, MMM d")}</span> */}
                            <span>
                              {startDate && !isNaN(new Date(startDate).getTime())
                                ? format(new Date(startDate), "p, MMM d")
                                : "--"}
                            </span>
                          </div>
                        </div>
                      </PopoverTrigger>

                      <PopoverContent side="right" align="start" className="w-[300px] p-3 rounded-lg">
                        <div className="space-y-3">
                          <div className="text-xs font-medium mb-[6px]">Select Date & Time</div>
                          <div className="grid grid-cols-1 gap-3">
                            <MiniCalendar
                              currentDate={currentDate}
                              setCurrentDate={setCurrentDate}
                              onDateChange={async (ymd) => {
                                setPopDate(ymd);
                                setSelectedDateForAvailability(ymd);
                                setPopSelectedSlot("");
                                setPopSelectedStartTime("");
                                setPopSelectedEndTime("");

                                // ✅ 1️⃣ Update start/end date labels immediately
                                const selectedDate = new Date(ymd);
                                const currentStart = new Date(startDate);
                                const currentEnd = new Date(endDate);

                                const updatedStart = new Date(
                                  selectedDate.getFullYear(),
                                  selectedDate.getMonth(),
                                  selectedDate.getDate(),
                                  currentStart.getHours(),
                                  currentStart.getMinutes()
                                );
                                const updatedEnd = new Date(
                                  selectedDate.getFullYear(),
                                  selectedDate.getMonth(),
                                  selectedDate.getDate(),
                                  currentEnd.getHours(),
                                  currentEnd.getMinutes()
                                );

                                setStartDate(toLocalInput(updatedStart));
                                setEndDate(toLocalInput(updatedEnd));

                                // ✅ 2️⃣ Fetch new available slots for the selected date
                                if (selectedCalendarId) {
                                  try {
                                    await fetchAvailability(selectedCalendarId, ymd);

                                    // ✅ 3️⃣ After fetching, auto-select the first available slot (if any)
                                    setTimeout(() => {
                                      if (slots.length > 0) {
                                        const firstSlot = slots[0];

                                        const startObj = new Date(firstSlot.calendar_timezone_time?.start || firstSlot.start);
                                        const endObj = new Date(firstSlot.calendar_timezone_time?.end || firstSlot.end);

                                        setPopSelectedStartTime(firstSlot.start_time || firstSlot.start);
                                        setPopSelectedEndTime(firstSlot.end_time || firstSlot.end);
                                        setStartDate(toLocalInput(startObj));
                                        setEndDate(toLocalInput(endObj));
                                      }
                                    }, 200); // small delay ensures `slots` are updated
                                  } catch (err) {
                                    console.error("❌ Failed to fetch slots for new date:", err);
                                  }
                                }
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
                              <div className="grid grid-cols-2 gap-3">
                                {/* Start Time */}
                                <div>
                                  <label className="text-xs font-medium block mb-1">
                                    Start Time <span className="text-red-600">*</span>
                                  </label>
                                  <Select
                                    value={popSelectedStartTime}
                                    onValueChange={(val) => {
                                      setPopSelectedStartTime(val);

                                      // Find the next valid slot as end time
                                      const selectedStartMinutes = parseTimeToMinutes(val);
                                      const nextSlot = slots.find(
                                        (s) => parseTimeToMinutes(s.start_time || "") > selectedStartMinutes
                                      );

                                      if (nextSlot) {
                                        setPopSelectedEndTime(nextSlot.end_time || nextSlot.end);

                                        if (nextSlot.calendar_timezone_time) {
                                          const endObj = new Date(nextSlot.calendar_timezone_time.end);
                                          setEndDate(toLocalInput(endObj));
                                        }
                                      } else {
                                        setPopSelectedEndTime(""); // reset if no valid end time
                                      }

                                      const s = slots.find(
                                        (slot) =>
                                          slot.start_time === val ||
                                          format(new Date(slot.start), "HH:mm") === val
                                      );
                                      if (s?.calendar_timezone_time) {
                                        const startObj = new Date(s.calendar_timezone_time.start);
                                        setStartDate(toLocalInput(startObj));
                                      }
                                    }}
                                  >
                                    <SelectTrigger className="h-10 w-full">
                                      <SelectValue placeholder="Select start time" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {slots.length > 0 ? (
                                        slots.map((s, idx) => (
                                          <SelectItem key={idx} value={s.start_time || s.start}>
                                            {s.start_time || s.start}
                                          </SelectItem>
                                        ))
                                      ) : (
                                        <div className="p-2 text-center text-sm text-muted-foreground">
                                          No slots available
                                        </div>
                                      )}
                                    </SelectContent>
                                  </Select>
                                </div>

                                {/* End Time */}
                                <div>
                                  <label className="text-xs font-medium block mb-1">
                                    End Time <span className="text-red-600">*</span>
                                  </label>
                                  <Select
                                    value={popSelectedEndTime}
                                    onValueChange={(val) => {
                                      setPopSelectedEndTime(val);

                                      const s = slots.find(
                                        (slot) =>
                                          slot.end_time === val ||
                                          format(new Date(slot.end), "HH:mm") === val
                                      );
                                      if (s?.calendar_timezone_time) {
                                        const endObj = new Date(s.calendar_timezone_time.end);
                                        setEndDate(toLocalInput(endObj));
                                      }
                                    }}
                                  >
                                    <SelectTrigger className="h-10 w-full">
                                      <SelectValue placeholder="Select end time" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {availableEndSlots.length > 0 ? (
                                        availableEndSlots.map((s, idx) => (
                                          <SelectItem key={idx} value={s.end_time || s.end}>
                                            {s.end_time || s.end}
                                          </SelectItem>
                                        ))
                                      ) : (
                                        <div className="p-2 text-center text-sm text-muted-foreground">
                                          No valid end times
                                        </div>
                                      )}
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
                        {/* <span>{format(new Date(endDate), "p, MMM d")}</span> */}
                        <span>
                          {endDate && !isNaN(new Date(endDate).getTime())
                            ? format(new Date(endDate), "p, MMM d")
                            : "--"}
                        </span>
                      </div>
                    </div>
                  </>
                ) : null}
              </div>
              {errors.date && <p className="text-xs text-red-600 mt-1">{errors.date}</p>}
              {/* {errors.slot && <p className="text-xs text-red-600 mt-1">{errors.slot}</p>} */}
            </div>
          </div>

          {/* Contact - Multi-select */}
          {/* Guests Section */}
          <div className="flex flex-col items-start md:grid grid-cols-[160px_1fr] gap-1 md:gap-4">
            <div className="flex items-center gap-2 pt-2">
              <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                <img src={GuestIconsScheduleIcon} className="w-3 h-3" />
              </div>
              <label className="text-sm font-medium">
                Guests <span className="text-red-600">*</span>
              </label>
            </div>

            <div className="flex items-start gap-2 w-full">
              {/* ======================
       CASE 1: contactId exists
       Show only a SELECT field
       ====================== */}
              {contactId ? (
                <div className="w-full">
                  <Select value={contactId} disabled>
                    <SelectTrigger className="h-10 w-full bg-gray-100 cursor-not-allowed">
                      <SelectValue />

                    </SelectTrigger>
                    <SelectContent>
                      {contacts.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.email}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <>
                  {/* ======================
           CASE 2: Normal behavior (unchanged)
           ====================== */}
                  <div className="min-w-0 space-y-2 w-full">
                    <ContactSearch
                      value={contacts.length ? contacts[contacts.length - 1].id : ""}
                      onValueChange={handleContactAdd}
                      errorMessage={errors.contact}
                      label=" "
                      required
                    />

                    {contacts.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {contacts.map((c) => (
                          <div
                            key={c.id}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 rounded-md text-sm"
                          >
                            <img
                              src={c.profile || defaultcontactIMGSchedule}
                              onError={(e) => (e.currentTarget.src = defaultcontactIMGSchedule)}
                              className="w-4 h-4 rounded-full object-cover"
                            />
                            <span className="text-xs">{c.email}</span>
                            <button
                              type="button"
                              onClick={() => handleContactRemove(c.id)}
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

                  {/* Add External Button */}
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="pt-2" onClick={() => setOpenExternalDialog(true)}>
                          <PlusCircle className="text-[var(--crm-btn-color)] h-5 w-5 cursor-pointer hover:text-[var(--crm-btnHover-color)]" />
                        </div>
                      </TooltipTrigger>
                      <TooltipContent side="top" align="center">
                        Add participants who are not in your contacts
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </>
              )}

              {/* External Add Dialog (unchanged) */}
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

                    <Button onClick={handleExternalSubmit}>Submit</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>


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
                onValueChange={(v) => setLocationType(v as 'In Person' | 'Online')}>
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
                    <img src={platformIcon} className="w-5 h-4" />
                    <Input
                      placeholder="https://zoom.us/..."
                      value={meetingLink}
                      // onChange={(e: ChangeEvent<HTMLInputElement>) => setMeetingLink(e.target.value)}
                      onChange={handleLinkChange}
                      className="border-0 p-0 h-auto focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none"
                    />
                  </div>
                  {/* <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button className="flex-shrink-0"><Info className="w-5 h-5" stroke="#444ce7" /></button>
                      </TooltipTrigger>
                      <TooltipContent side="top" align="center" className="">
                        Paste the full meeting link here. It will be shared with participants.
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider> */}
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
                      className="border-0 p-0 h-auto focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none"
                    />
                  </div>
                </div>
                {errors.person_address && <p className="text-xs text-red-600 mt-1">{errors.person_address}</p>}
              </div>
            </div>
          )}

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
        <div className="flex justify-end gap-3 pt-4 p-3">
          <Button
            variant="outline"
            onClick={() => {
              clearForm()
              onClose()
            }}
          >
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            {isEditMode ? "Update" : "Save"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) {
        clearForm()
        onClose()
      }
    }}>
      <DialogContent
        className="p-0 rounded-lg bg-white w-[95vw] max-w-[500px] max-h-[95vh]"
      >
        <div className="h-full p-0 space-y-8">
          <div className="mb-0 sticky top-0 bg-white p-3 rounded-2xl">
            <DialogTitle className="text-lg font-semibold">{isEditMode ? "Edit Schedule" : "Add Schedule"}</DialogTitle>
            {/* <DialogDescription className="text-sm text-muted-foreground">Create a new event and invite guests</DialogDescription> */}
          </div>

          <div className="space-y-5 overflow-y-auto max-h-[65vh] mb-0 px-3">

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
                              {/* <span>{format(new Date(startDate), "p, MMM d")}</span> */}
                              <span>
                                {startDate && !isNaN(new Date(startDate).getTime())
                                  ? format(new Date(startDate), "p, MMM d")
                                  : "--"}
                              </span>
                            </div>
                          </div>
                        </PopoverTrigger>

                        <PopoverContent side="right" align="start" className="w-[300px] p-3 rounded-lg">
                          <div className="space-y-3">
                            <div className="text-xs font-medium mb-[6px]">Select Date & Time</div>
                            <div className="grid grid-cols-1 gap-3">
                              <MiniCalendar
                                currentDate={currentDate}
                                setCurrentDate={setCurrentDate}
                                onDateChange={async (ymd) => {
                                  setPopDate(ymd);
                                  setSelectedDateForAvailability(ymd);
                                  setPopSelectedSlot("");
                                  setPopSelectedStartTime("");
                                  setPopSelectedEndTime("");

                                  // ✅ 1️⃣ Update start/end date labels immediately
                                  const selectedDate = new Date(ymd);
                                  const currentStart = new Date(startDate);
                                  const currentEnd = new Date(endDate);

                                  const updatedStart = new Date(
                                    selectedDate.getFullYear(),
                                    selectedDate.getMonth(),
                                    selectedDate.getDate(),
                                    currentStart.getHours(),
                                    currentStart.getMinutes()
                                  );
                                  const updatedEnd = new Date(
                                    selectedDate.getFullYear(),
                                    selectedDate.getMonth(),
                                    selectedDate.getDate(),
                                    currentEnd.getHours(),
                                    currentEnd.getMinutes()
                                  );

                                  setStartDate(toLocalInput(updatedStart));
                                  setEndDate(toLocalInput(updatedEnd));

                                  // ✅ 2️⃣ Fetch new available slots for the selected date
                                  if (selectedCalendarId) {
                                    try {
                                      await fetchAvailability(selectedCalendarId, ymd);

                                      // ✅ 3️⃣ After fetching, auto-select the first available slot (if any)
                                      setTimeout(() => {
                                        if (slots.length > 0) {
                                          const firstSlot = slots[0];

                                          const startObj = new Date(firstSlot.calendar_timezone_time?.start || firstSlot.start);
                                          const endObj = new Date(firstSlot.calendar_timezone_time?.end || firstSlot.end);

                                          setPopSelectedStartTime(firstSlot.start_time || firstSlot.start);
                                          setPopSelectedEndTime(firstSlot.end_time || firstSlot.end);
                                          setStartDate(toLocalInput(startObj));
                                          setEndDate(toLocalInput(endObj));
                                        }
                                      }, 200); // small delay ensures `slots` are updated
                                    } catch (err) {
                                      console.error("❌ Failed to fetch slots for new date:", err);
                                    }
                                  }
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
                                <div className="grid grid-cols-2 gap-3">
                                  {/* Start Time */}
                                  <div>
                                    <label className="text-xs font-medium block mb-1">
                                      Start Time <span className="text-red-600">*</span>
                                    </label>
                                    <Select
                                      value={popSelectedStartTime}
                                      onValueChange={(val) => {
                                        setPopSelectedStartTime(val);

                                        // Find the next valid slot as end time
                                        const selectedStartMinutes = parseTimeToMinutes(val);
                                        const nextSlot = slots.find(
                                          (s) => parseTimeToMinutes(s.start_time || "") > selectedStartMinutes
                                        );

                                        if (nextSlot) {
                                          setPopSelectedEndTime(nextSlot.end_time || nextSlot.end);

                                          if (nextSlot.calendar_timezone_time) {
                                            const endObj = new Date(nextSlot.calendar_timezone_time.end);
                                            setEndDate(toLocalInput(endObj));
                                          }
                                        } else {
                                          setPopSelectedEndTime(""); // reset if no valid end time
                                        }

                                        const s = slots.find(
                                          (slot) =>
                                            slot.start_time === val ||
                                            format(new Date(slot.start), "HH:mm") === val
                                        );
                                        if (s?.calendar_timezone_time) {
                                          const startObj = new Date(s.calendar_timezone_time.start);
                                          setStartDate(toLocalInput(startObj));
                                        }
                                      }}
                                    >
                                      <SelectTrigger className="h-10 w-full">
                                        <SelectValue placeholder="Select start time" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {slots.length > 0 ? (
                                          slots.map((s, idx) => (
                                            <SelectItem key={idx} value={s.start_time || s.start}>
                                              {s.start_time || s.start}
                                            </SelectItem>
                                          ))
                                        ) : (
                                          <div className="p-2 text-center text-sm text-muted-foreground">
                                            No slots available
                                          </div>
                                        )}
                                      </SelectContent>
                                    </Select>
                                  </div>

                                  {/* End Time */}
                                  <div>
                                    <label className="text-xs font-medium block mb-1">
                                      End Time <span className="text-red-600">*</span>
                                    </label>
                                    <Select
                                      value={popSelectedEndTime}
                                      onValueChange={(val) => {
                                        setPopSelectedEndTime(val);

                                        const s = slots.find(
                                          (slot) =>
                                            slot.end_time === val ||
                                            format(new Date(slot.end), "HH:mm") === val
                                        );
                                        if (s?.calendar_timezone_time) {
                                          const endObj = new Date(s.calendar_timezone_time.end);
                                          setEndDate(toLocalInput(endObj));
                                        }
                                      }}
                                    >
                                      <SelectTrigger className="h-10 w-full">
                                        <SelectValue placeholder="Select end time" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {availableEndSlots.length > 0 ? (
                                          availableEndSlots.map((s, idx) => (
                                            <SelectItem key={idx} value={s.end_time || s.end}>
                                              {s.end_time || s.end}
                                            </SelectItem>
                                          ))
                                        ) : (
                                          <div className="p-2 text-center text-sm text-muted-foreground">
                                            No valid end times
                                          </div>
                                        )}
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
                          {/* <span>{format(new Date(endDate), "p, MMM d")}</span> */}
                          <span>
                            {endDate && !isNaN(new Date(endDate).getTime())
                              ? format(new Date(endDate), "p, MMM d")
                              : "--"}
                          </span>
                        </div>
                      </div>
                    </>
                  ) : null}
                </div>
                {errors.date && <p className="text-xs text-red-600 mt-1">{errors.date}</p>}
                {/* {errors.slot && <p className="text-xs text-red-600 mt-1">{errors.slot}</p>} */}
              </div>
            </div>

            {/* Contact - Multi-select */}
            {/* Guests Section */}
            <div className="flex flex-col items-start md:grid grid-cols-[160px_1fr] gap-1 md:gap-4">
              <div className="flex items-center gap-2 pt-2">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <img src={GuestIconsScheduleIcon} className="w-3 h-3" />
                </div>
                <label className="text-sm font-medium">
                  Guests <span className="text-red-600">*</span>
                </label>
              </div>

              <div className="flex items-start gap-2 w-full">
                {/* ======================
       CASE 1: contactId exists
       Show only a SELECT field
       ====================== */}
                {contactId ? (
                  <div className="w-full">
                    <Select value={contactId} disabled>
                      <SelectTrigger className="h-10 w-full bg-gray-100 cursor-not-allowed">
                        <SelectValue />

                      </SelectTrigger>
                      <SelectContent>
                        {contacts.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.email}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <>
                    {/* ======================
           CASE 2: Normal behavior (unchanged)
           ====================== */}
                    <div className="min-w-0 space-y-2 w-full">
                      <ContactSearch
                        value={contacts.length ? contacts[contacts.length - 1].id : ""}
                        onValueChange={handleContactAdd}
                        errorMessage={errors.contact}
                        label=" "
                        required
                      />

                      {contacts.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {contacts.map((c) => (
                            <div
                              key={c.id}
                              className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 rounded-md text-sm"
                            >
                              <img
                                src={c.profile || defaultcontactIMGSchedule}
                                onError={(e) => (e.currentTarget.src = defaultcontactIMGSchedule)}
                                className="w-4 h-4 rounded-full object-cover"
                              />
                              <span className="text-xs">{c.email}</span>
                              <button
                                type="button"
                                onClick={() => handleContactRemove(c.id)}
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

                    {/* Add External Button */}
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="pt-2" onClick={() => setOpenExternalDialog(true)}>
                            <PlusCircle className="text-[var(--crm-btn-color)] h-5 w-5 cursor-pointer hover:text-[var(--crm-btnHover-color)]" />
                          </div>
                        </TooltipTrigger>
                        <TooltipContent side="top" align="center">
                          Add participants who are not in your contacts
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </>
                )}

                {/* External Add Dialog (unchanged) */}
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

                      <Button onClick={handleExternalSubmit}>Submit</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </div>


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
                  onValueChange={(v) => setLocationType(v as 'In Person' | 'Online')}>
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
                      <img src={platformIcon} className="w-5 h-4" />
                      <Input
                        placeholder="https://zoom.us/..."
                        value={meetingLink}
                        // onChange={(e: ChangeEvent<HTMLInputElement>) => setMeetingLink(e.target.value)}
                        onChange={handleLinkChange}
                        className="border-0 p-0 h-auto focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none"
                      />
                    </div>
                    {/* <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button className="flex-shrink-0"><Info className="w-5 h-5" stroke="#444ce7" /></button>
                        </TooltipTrigger>
                        <TooltipContent side="top" align="center" className="">
                          Paste the full meeting link here. It will be shared with participants.
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider> */}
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
                        className="border-0 p-0 h-auto focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none"
                      />
                    </div>
                  </div>
                  {errors.person_address && <p className="text-xs text-red-600 mt-1">{errors.person_address}</p>}
                </div>
              </div>
            )}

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
            <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <img src={LocationIconScheduleIcon} className="w-3 h-3" />
                </div>
                <label className="text-sm font-medium">Reminder <span className="text-red-600">*</span></label>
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
            </div>
            <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <img src={LocationIconScheduleIcon} className="w-3 h-3" />
                </div>
                <label className="text-sm font-medium">Color</label>
              </div>
              <div className="min-w-0 w-full">
                <div className="flex items-center justify-left">
                  <ColorPickerPopover
                    colors={colors}
                    value={selectedColor}
                    onChange={(c) => setSelectedColor(c)}
                  />
                </div>
              </div>
            </div>
          </div>
          {/* Save Button */}
          <div className="flex justify-end gap-3 pt-4 p-3">
            <Button
              variant="outline"
              onClick={() => {
                clearForm()
                onClose()
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              {isEditMode ? "Update" : "Save"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
