"use client"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useState, useEffect, ChangeEvent, useRef, useCallback } from "react"
import { getAllCalendarsList } from "../api/get-calendar"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"
import { MapPin, NotebookText, Map, Timer, Loader2, Search, Info, AlertCircle } from "lucide-react"
import { format, isValid, parse } from "date-fns"
import { createAppointment } from "../api/create-appointment"
import { useDebounce } from "@/features/media-storage/hooks/useDebounce"
import MiniCalendar from "./mini-calendar"
import { toast } from "sonner"
import { useQueryClient } from "@tanstack/react-query"
//import { ContactSearch } from "@/components/searchable-dropdowns/contact-search"
import { TimezoneSearch } from "@/components/searchable-dropdowns/timezone-search"
import { getUserLocation } from "@/api/Employee"
import GuestIconsScheduleIcon from "@/assets/GuestIconsSchedule.svg";
import LocationIconScheduleIcon from "@/assets/LocationIconSchedule.svg";
import DateTimeIconScheduleIcon from "@/assets/clock.svg";
import ZoomIconScheduleIcon from "@/assets/ZoomIconSchedule.svg"
import GoogleMeetIcon from "@/assets/GoogleMeetIcon.svg"
import TeamsIcon from "@/assets/teamsIcon.svg"
//import defaultcontactIMGSchedule from "@/assets/defaultcontactIMGSchedule.svg"
import calendarSvg from '@/assets/Calendar.svg'
import LostDealsReportsidebarIconSvg from '@/assets/LostDealsReportsidebarIcon.svg'
/*import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/components/ui/tooltip"*/
import { getContactById } from "@/api/contact";
import { useAuth } from "@/context/AuthContext"
import { getEmployeeDefaultCalendar } from "../api/get-default-calendar"
import { getTimeZones } from "../api/get-timezone"
import axios from "axios"
import { getGoogleCalendarAccounts, GoogleCalendarAccount } from "@/api/googleCalendar"
import { getOutlookCalendarAccounts, OutlookCalendarAccount } from "@/api/outlookCalendar"
import { getZoomAccounts, ZoomAccount } from "@/api/zoom"
import ColorPickerPopover from "@/components/ui/ColorPicker"
import GuestSelect from "./GuestSelect"
import ColorIconSvg from "@/assets/background-color.svg"
import { contactKeys } from "@/hooks/queries/useContactQueries"
// import BellIcon from "@/assets/bell.svg"
// import MeetingLinkIcon from "@/assets/link.svg"
import MeetingLinkVideoIcon from "@/assets/video-on.svg"
import SlackIcon from "@/assets/slack.svg"
import { useTranslation } from "react-i18next"
import { useNavigate, useParams } from "@tanstack/react-router"
// import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
// import UsersIcon from "@/assets/users.svg"
// import DescriptionIcon from "@/assets/description.svg"
// import LoactionIcon from "@/assets/location.svg"
// import CalendarIcon from "@/assets/date.svg"
// import MeetingTypeIcon from "@/assets/meeting.svg"
// import// CalendarTitleIcon from "@/assets/calendarTitle.svg"

const SelectSkeleton = () => {
  return (
    <div className="w-full">
      <div className="relative">
        {/* Skeleton input */}
        <div className="h-[36px] w-full rounded-md bg-gray-200 animate-pulse"></div>
      </div>
    </div>

  )
}

interface AddScheduleModalProps {
  open: boolean
  onClose: () => void
  contactId?: string
  editData?: any
  isEditMode?: boolean
  isCopyMode?: boolean
  appointmentId?: string
  appointmentSource?: string;
  inlineMode?: boolean;
  opportunityId?: string | number
  selectedDate?: Date | null
  contactInvalidateQueries?: () => void
  onReset?: () => void
  onSaveSuccess?: (id: string | number) => void
}

// ✅ Static time list like Google Calendar (12:00 AM → 11:30 PM, 30-min steps)
const STATIC_TIMES: string[] = Array.from({ length: 48 }, (_, i) => {
  const hour = Math.floor(i / 2);
  const minute = i % 2 === 0 ? 0 : 30;
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
});

// ✅ Helper: get valid end times based on selected start time
const getEndTimes = (start: string): string[] => {
  if (!start) return STATIC_TIMES;
  const idx = STATIC_TIMES.indexOf(start);
  if (idx === -1) return STATIC_TIMES;
  return STATIC_TIMES.slice(idx + 1);
};

// ✅ Helper: apply a time label (e.g. "9:00 AM") onto a Date
const setTimeOnDate = (base: Date, timeLabel: string): Date => {
  const [time, periodRaw] = timeLabel.split(" ");
  const period = periodRaw?.toUpperCase() || "";
  let [hh, mm] = time.split(":");
  let hour = parseInt(hh, 10);
  const minute = parseInt(mm, 10);

  if (period === "PM" && hour < 12) hour += 12;
  if (period === "AM" && hour === 12) hour = 0;

  const d = new Date(base);
  d.setHours(hour, minute, 0, 0);
  return d;
};

// Helper for consistent avatar colors
function generateColor(str: string) {
  const colors = [
    "bg-red-500", "bg-blue-500", "bg-green-500",
    "bg-purple-500", "bg-orange-500", "bg-teal-500",
    "bg-pink-500", "bg-indigo-500", "bg-yellow-500",
  ];

  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export default function AddScheduleModal({
  open,
  onClose,
  contactId,
  editData,
  isEditMode = false,
  isCopyMode = false,
  appointmentId,
  opportunityId,
  inlineMode = false,
  selectedDate,
  appointmentSource = "Calendar Source",
  onReset,
  contactInvalidateQueries,
  onSaveSuccess
}: AddScheduleModalProps) {

  const queryClient = useQueryClient()
  const { identifier } = useParams({ strict: false })
  const navigate = useNavigate()
  const { t, i18n } = useTranslation()


  // For MiniCalendar
  const [currentDate, setCurrentDate] = useState(new Date())
  const [title, setTitle] = useState("")

  // For Google Meet dropdown
  const [isAccountDropdownOpen, setIsAccountDropdownOpen] = useState(false)

  // Google Meet Integration Logic
  const [googleAccounts, setGoogleAccounts] = useState<GoogleCalendarAccount[]>([])
  const [selectedGoogleAccountId, setSelectedGoogleAccountId] = useState<string>('')
  // const [isGeneratingLink, setIsGeneratingLink] = useState(false)
  const [isLoadingGoogleAccounts, setIsLoadingGoogleAccounts] = useState(false)

  // Fetch Google Accounts
  useEffect(() => {
    if (open) {
      setIsLoadingGoogleAccounts(true)
      getGoogleCalendarAccounts().then(accounts => {
        setGoogleAccounts(accounts)
        if (accounts.length > 0) {
          // Prioritize default account, then active, then first
          const defaultAcc = accounts.find(a => a.is_default)
          const active = accounts.find(a => a.isActive === 1)
          setSelectedGoogleAccountId(defaultAcc ? defaultAcc.id.toString() : (active ? active.id.toString() : accounts[0].id.toString()))
        }
      }).catch(err => console.error("Failed to load google accounts", err))
        .finally(() => setIsLoadingGoogleAccounts(false))
    }
  }, [open])

  // Outlook / Teams Integration Logic
  const [outlookAccounts, setOutlookAccounts] = useState<OutlookCalendarAccount[]>([])
  const [selectedOutlookAccountId, setSelectedOutlookAccountId] = useState<string>('')
  const [isOutlookAccountDropdownOpen, setIsOutlookAccountDropdownOpen] = useState(false)
  const [isLoadingOutlookAccounts, setIsLoadingOutlookAccounts] = useState(false)

  // Fetch Outlook Accounts
  useEffect(() => {
    if (open) {
      setIsLoadingOutlookAccounts(true)
      getOutlookCalendarAccounts().then((accounts) => {
        setOutlookAccounts(accounts)
        if (accounts.length > 0) {
          // Prioritize default account, then first
          const defaultAcc = accounts.find(a => a.is_default)
          setSelectedOutlookAccountId(defaultAcc ? defaultAcc.id.toString() : accounts[0].id.toString())
        }
      }).catch(err => console.error("Failed to load outlook accounts", err))
        .finally(() => setIsLoadingOutlookAccounts(false))
    }
  }, [open])

  // Zoom Integration Logic
  const [zoomAccounts, setZoomAccounts] = useState<ZoomAccount[]>([])
  const [selectedZoomAccountId, setSelectedZoomAccountId] = useState<string>('')
  const [isZoomAccountDropdownOpen, setIsZoomAccountDropdownOpen] = useState(false)
  const [isLoadingZoomAccounts, setIsLoadingZoomAccounts] = useState(false)

  // Fetch Zoom Accounts
  useEffect(() => {
    if (open) {
      setIsLoadingZoomAccounts(true)
      getZoomAccounts().then((accounts) => {
        setZoomAccounts(accounts)
        if (accounts.length > 0) {
          const defaultAcc = accounts.find(a => a.is_default)
          setSelectedZoomAccountId(defaultAcc ? defaultAcc.id.toString() : accounts[0].id.toString())
        }
      }).catch(err => console.error("Failed to load zoom accounts", err))
        .finally(() => setIsLoadingZoomAccounts(false))
    }
  }, [open])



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
  const [_popDate, setPopDate] = useState<string>('')
  const [popOpen, setPopOpen] = useState<boolean>(false)
  const [popTimezone, setPopTimezone] = useState<string>(Intl.DateTimeFormat().resolvedOptions().timeZone)

  // calendars
  const [calendars, setCalendars] = useState<any[]>([])
  const [selectedCalendarId, setSelectedCalendarId] = useState<string>('')

  // ✅ Static time dropdown values
  const [popSelectedStartTime, setPopSelectedStartTime] = useState("");
  const [popSelectedEndTime, setPopSelectedEndTime] = useState("");

  // Calendar Pagination State
  const [calendarPage, setCalendarPage] = useState(1);
  const [hasMoreCalendars, setHasMoreCalendars] = useState(true);
  const [isFetchingMoreCalendars, setIsFetchingMoreCalendars] = useState(false);
  const [isLoadingCalendars, setIsLoadingCalendars] = useState(false);

  // Calendar Search State
  const [calendarSearch, setCalendarSearch] = useState("");
  const debouncedCalendarSearch = useDebounce(calendarSearch, 500);

  const observer = useRef<IntersectionObserver | null>(null)

  const lastCalendarElementRef = useCallback((node: HTMLDivElement) => {
    if (isFetchingMoreCalendars) return
    if (observer.current) observer.current.disconnect()

    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMoreCalendars) {
        fetchCalendars(calendarPage + 1)
      }
    })

    if (node) observer.current.observe(node)
  }, [isFetchingMoreCalendars, hasMoreCalendars, calendarPage])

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
    "#4DB251"
  ];
  // const colors = [
  //   "#4DB251", "#FFBF00", "#02BCD9", "#DF2D75",
  //   "#DE682C", "#A32CDE",
  // ];

  // const isMeetGenerated = Boolean(meetingLink && selectedGoogleAccountId)

  // Auto-preselect date from calendar click
  useEffect(() => {
    if (!open || !selectedDate || isEditMode) return;

    console.log("📌 Calendar date selected — merging with chosen dropdown time:", selectedDate);

    const applyTime = (baseDate: Date, timeLabel: string) => {
      if (!timeLabel) return baseDate;
      const [time, period] = timeLabel.split(" ");
      let [hh, mm] = time.split(":").map(Number);

      if (period === "PM" && hh < 12) hh += 12;
      if (period === "AM" && hh === 12) hh = 0;

      const d = new Date(baseDate);
      d.setHours(hh, mm, 0, 0);
      return d;
    };

    // 1️⃣ always apply the dropdown time (not the system time!)
    let newStart = applyTime(new Date(selectedDate), popSelectedStartTime);
    let newEnd = applyTime(new Date(selectedDate), popSelectedEndTime);

    // Fallback if end time isn’t chosen
    if (!popSelectedEndTime) {
      newEnd = new Date(newStart.getTime() + 30 * 60000);
    }

    // 2️⃣ update datetime-local input
    setStartDate(toLocalInput(newStart));
    setEndDate(toLocalInput(newEnd));

    // 3️⃣ update outside labels + dropdown values
    const labelStart = newStart.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
    const labelEnd = newEnd.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });

    setPopSelectedStartTime(labelStart);
    setPopSelectedEndTime(labelEnd);

    // 4️⃣ sync mini-calendar selection
    setPopDate(formatDateToYMD(newStart));
    setCurrentDate(newStart);
  }, [open, selectedDate, isEditMode]);

  useEffect(() => {
    if (!open || !isEditMode || !editData) return;

    // Basic fields
    setTitle(editData.appointment_title || "")
    setDescription(editData.additional_info || "")
    setLocationType(editData.meeting_location === "In Person" ? "In Person" : "Online")
    setLocation(editData.person_address || "")
    setMeetingLink(editData.meeting_url || "")

    // Auto-detect platform from URL if editing
    const lowerUrl = (editData.meeting_url || "").toLowerCase();
    if (lowerUrl.includes("meet.google.com")) {
      setSelectedPlatform("google_meet");
    } else if (lowerUrl.includes("zoom.us")) {
      setSelectedPlatform("zoom");
    } else if (lowerUrl.includes("teams.microsoft.com")) {
      setSelectedPlatform("teams");
    } else if (lowerUrl.includes("slack")) { // Assuming slack links
      setSelectedPlatform("slack");
    } else if (editData.meeting_url) {
      setSelectedPlatform("custom");
    } else {
      setSelectedPlatform("google_meet");
    }
    setPopTimezone(editData.user_timezone || Intl.DateTimeFormat().resolvedOptions().timeZone)
    setSelectedCalendarId(editData.calendar_id ? String(editData.calendar_id) : "")
    setSelectedColor(editData.appointment_color || "#4DB251");

    const guestsArray = Array.isArray(editData.guest_list)
      ? editData.guest_list.map((g: any, idx: number) => {
        if (typeof g === "string") {
          // Non-contact guest — plain email
          return { id: `external-${idx}`, email: g };
        }

        return {
          id: g.contact_id?.toString() || g.id?.toString() || `contact-${idx}`,
          email: g.email || `${g.first_name ?? ""} ${g.last_name ?? ""}`.trim() || `Contact-${idx}`,
        };
      })
      : [];

    setContacts(guestsArray);

    try {
      const parseBackendDate = (s: string) => {
        if (!s) return null;

        const formatsToTry = [
          "MMM dd, yyyy hh:mm a", // e.g. Nov 11, 2025 10:00 AM
          "yyyy-MM-dd HH:mm",     // e.g. 2025-11-11 10:00
          "yyyy-MM-dd hh:mm a"    // fallback variant
        ];

        for (const fmt of formatsToTry) {
          const parsed = parse(s, fmt, new Date());
          if (isValid(parsed)) return parsed;
        }

        const fallback = new Date(s);
        return isValid(fallback) ? fallback : null;
      };

      const sDate = parseBackendDate(editData.start_time)
      const eDate = parseBackendDate(editData.end_time)

      if (sDate) setStartDate(toLocalInput(sDate))
      if (eDate) setEndDate(toLocalInput(eDate))

      // Reflect edit date in calendar & timezone popover
      if (sDate) {
        const editYmd = formatDateToYMD(sDate);
        setCurrentDate(sDate);
        setPopDate(editYmd);
      }

      const formatTimeLabel = (date: Date) =>
        date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });

      if (sDate) setPopSelectedStartTime(formatTimeLabel(sDate))
      if (eDate) setPopSelectedEndTime(formatTimeLabel(eDate))

    } catch (err) {
      console.warn("❌ Failed to parse date:", err)
    }
  }, [open, isEditMode, editData])

  const timezoneFetchedRef = useRef(false);

  useEffect(() => {
    if (!open) {
      timezoneFetchedRef.current = false;
      return;
    }

    if (timezoneFetchedRef.current) return;

    const loadTimezone = async () => {
      timezoneFetchedRef.current = true;
      try {
        const userRes = await getUserLocation();
        if (userRes?.timezone?.name) {
          setPopTimezone(userRes.timezone.name);
          return;
        }

        const zones = await getTimeZones();
        const systemZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        const matchedZone = zones?.find((z: any) => z.name === systemZone);

        setPopTimezone(matchedZone?.name || zones?.[0]?.name || systemZone);
      } catch (err) {
        console.error("❌ Failed to fetch timezone:", err);
        setPopTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone);
      }
    };

    loadTimezone();
  }, [open]);

  // Fetch calendars
  // Fetch calendars
  // Initial Data Load on Open - REFACTORED to avoid conflict with Search Effect
  // We only handle DEFAULT SELECTION here logic.
  // The data fetching is handled by the Search Effect (which runs on mount/open).
  useEffect(() => {
    if (open) {
      const initDefault = async () => {
        // 2. Fetch/Set Default Calendar
        // Only if we aren't editing an existing appointment (which pre-sets calendar)
        if (!isEditMode && user?.id) {
          try {
            const defaultRes = await getEmployeeDefaultCalendar(user.id);
            console.log("Default Calendar Res:", defaultRes);

            if (defaultRes?.id) {
              const defaultId = defaultRes.id.toString();
              setSelectedCalendarId(defaultId);

              // Ensure the default calendar is in the list so the name shows up
              setCalendars((prev) => {
                const exists = prev.some(c => c.id?.toString() === defaultId);
                if (!exists) {
                  return [{ id: defaultRes.id, name: defaultRes.name || t('calendar.default_calendar') }, ...prev];
                }
                return prev;
              });
            }
          } catch (e) {
            console.error("Error fetching default calendar", e);
          }
        }
      };

      initDefault();
    }
  }, [open, user?.id, isEditMode]);
  // Removed i18n from deps as it triggers with search effect



  // Fetch Calendars (Pagination Only)
  // This function is now primarily for page > 1, but we keep page=1 logic just in case
  async function fetchCalendars(page = 1) {
    // If page 1, we let the effects handle it or force it here?
    // We updated the effect for search changes to call this manually or logic inside.

    try {
      if (page > 1) setIsFetchingMoreCalendars(true);
      else setIsLoadingCalendars(true);
      console.log(`Fetching calendars page ${page}, search: ${debouncedCalendarSearch}`);

      const items: any = await getAllCalendarsList(i18n.language, "asc", page, 10, debouncedCalendarSearch);

      let newCalendars: any[] = [];
      let meta: any = null;

      if (Array.isArray(items)) {
        newCalendars = items;
      } else if (items.data) {
        newCalendars = items.data;
        meta = items.meta;
      }

      setCalendars(prev => {
        if (page === 1) {
          // Preserve selected item if not in new list
          if (selectedCalendarId) {
            const selectedInNew = newCalendars.some(c => c.id?.toString() === selectedCalendarId);
            if (!selectedInNew) {
              const selectedItem = prev.find(c => c.id?.toString() === selectedCalendarId);
              if (selectedItem) {
                return [selectedItem, ...newCalendars];
              }
            }
          }
          return newCalendars;
        }
        const newIds = new Set(newCalendars.map(c => c.id));
        const filteredPrev = prev.filter(c => !newIds.has(c.id));
        return [...filteredPrev, ...newCalendars];
      });
      setCalendarPage(page);

      if (meta) {
        setHasMoreCalendars(meta.current_page < meta.last_page);
      } else {
        setHasMoreCalendars(false);
      }

    } catch (error) {
      console.error('fetchCalendars error:', error)
      if (page === 1) setCalendars([]);
    } finally {
      setIsFetchingMoreCalendars(false);
      setIsLoadingCalendars(false);
    }
  }

  // Refetch when search changes
  useEffect(() => {
    // Skip initial empty load if open is false, but we need to handle "open" logic too.
    if (open) {
      setCalendarPage(1);
      setHasMoreCalendars(true);
      // We call fetchCalendars(1) which uses the current debouncedCalendarSearch
      fetchCalendars(1);
    }
  }, [debouncedCalendarSearch, open]);

  // Observer effect removed in favor of callback ref pattern



  useEffect(() => {
    console.log("🕒 Timezone selected:", popTimezone);
  }, [popTimezone]);

  // Clean up selectedCalendarId on close
  useEffect(() => {
    if (!open) {
      setSelectedCalendarId('');
    }
  }, [open]);



  // When adding new schedule (not edit): round to nearest 30 min & set default times
  useEffect(() => {
    if (!open || isEditMode || selectedDate) return; // ⬅️ added condition

    setExternalGuests([]);
    // setExternalInput("");
    //  setExternalError("");
    setSelectedPlatform("google_meet");

    const now = new Date();
    const minutes = now.getMinutes();
    const rounded = new Date(now);
    rounded.setSeconds(0, 0);
    if (minutes < 30) rounded.setMinutes(30);
    else {
      rounded.setMinutes(0);
      rounded.setHours(now.getHours() + 1);
    }

    const end = new Date(rounded.getTime() + 30 * 60 * 1000);

    setStartDate(toLocalInput(rounded));
    setEndDate(toLocalInput(end));

    const timeLabelFormatter = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });

    setPopSelectedStartTime(timeLabelFormatter.format(rounded));
    setPopSelectedEndTime(timeLabelFormatter.format(end));
  }, [open, isEditMode, selectedDate]);

  useEffect(() => {
    if (calendars.length > 0 && !selectedCalendarId) {
      setSelectedCalendarId(calendars[0].id?.toString() || '')
    }
  }, [calendars, selectedCalendarId])

  const invalidateContactAppointments = () => {
    if (!contactId) return;
    const normalizedContactId = Number(contactId);
    if (!Number.isFinite(normalizedContactId)) return;

    // Invalidate specific contact queries to refresh UI and Activity
    queryClient.invalidateQueries({ queryKey: contactKeys.appointments(normalizedContactId) });
    queryClient.invalidateQueries({ queryKey: contactKeys.activities(normalizedContactId) });
    queryClient.invalidateQueries({ queryKey: contactKeys.detail(normalizedContactId) });
  };

  const handleSave = async () => {
    const newErrors: any = {}

    if (!selectedCalendarId) newErrors.calendarId = t('calendar.errors.calendar_required')
    if (!title.trim()) newErrors.title = t('calendar.errors.title_required')
    if (contacts.length === 0) newErrors.contact = t('calendar.errors.contact_required')
    if (!popTimezone) newErrors.timezone = t('calendar.errors.timezone_required')
    if (!startDate || !endDate) newErrors.date = t('calendar.errors.date_required')

    setErrors(newErrors)

    if (Object.keys(newErrors).length > 0) {
      toast.error(t('calendar.errors.required_all_fields'), { duration: 3000 })
      return
    }

    setIsSaving(true)

    // ✅ No API slots now — just trust startDate & endDate
    const manualStart = new Date(startDate);
    const manualEnd = new Date(endDate);

    if (!isValid(manualStart) || !isValid(manualEnd)) {
      toast.error(t('calendar.errors.invalid_slot'), { duration: 3000 });
      setIsSaving(false);
      return;
    }

    const startIso = manualStart.toISOString();
    const endIso = manualEnd.toISOString();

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
      meeting_url: locationType === "Online" ? meetingLink?.trim() || null : null,
      person_address: locationType === "In Person" ? location : null,
      additional_info: description || "",
      user_timezone: popTimezone || "UTC",
      appointment_source: appointmentSource,
      reminder_enabled: true,
      reminder_before_minutes: reminderTime || 30,
      reminder_type: "email",
      opportunity_id: opportunityId || null,
      appointment_color: selectedColor,
      meeting_platform: locationType === "Online"
        ? (selectedPlatform === "google_meet" ? "google" : selectedPlatform)
        : null,
      google_account_id: (locationType === 'Online' && selectedPlatform === 'google_meet') ? Number(selectedGoogleAccountId) : null,
      outlook_account_id: (locationType === 'Online' && selectedPlatform === 'teams') ? Number(selectedOutlookAccountId) : null,
      zoom_account_id: (locationType === 'Online' && selectedPlatform === 'zoom') ? Number(selectedZoomAccountId) : null,
    };

    const shouldUpdateExisting = isEditMode && Boolean(appointmentId) && !isCopyMode;

    try {
      if (shouldUpdateExisting && appointmentId) {
        await axios.put(`/calendar-appointment/event/${appointmentId}`, payload)
        toast.success(t('calendar.update_appointment_success'), { duration: 3000 })
        queryClient.invalidateQueries({ queryKey: ["appointment", appointmentId] })
        if (onSaveSuccess) onSaveSuccess(appointmentId);
      } else {
        const response: any = await createAppointment(payload)
        toast.success(t('calendar.create_appointment_success'), { duration: 3000 })
        if (opportunityId) {
          navigate({ to: `/${identifier}/opportunities/` })
        }

        // Try to get ID from response
        const newId = response?.data?.id || response?.id;
        if (onSaveSuccess && newId) {
          onSaveSuccess(newId);
        }
      }
      if (contactInvalidateQueries) {
        contactInvalidateQueries()
      }
      invalidateContactAppointments();
      queryClient.invalidateQueries({ queryKey: ["appointment", appointmentId] });
      queryClient.invalidateQueries({ queryKey: ['list-appointments'] })
      queryClient.invalidateQueries({ queryKey: ["teamMembers"] })
      clearForm()
      onClose()
      onReset?.()
    } catch (err) {
      console.error("❌ Failed:", err)
      toast.error(shouldUpdateExisting ? t("calendar.appointment_upate_error") : t("calendar.appointment_create_error"), { duration: 3000 })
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
    setErrors({})
    const now = new Date()
    setStartDate(toLocalInput(now))
    const endDefault = new Date(now.getTime() + 30 * 60 * 1000)
    setEndDate(toLocalInput(endDefault))
    setCurrentDate(new Date())
    setPopSelectedStartTime("")
    setPopSelectedEndTime("")
    setMeetingLink("");
    setMeetingLink("");
    setSelectedPlatform("google_meet");
  }

  useEffect(() => {
    if (textRef.current && description !== textRef.current.innerHTML) {
      textRef.current.innerHTML = description || ''
    }
  }, [description])

  /* const handleContactAdd = async (id: string) => {
     if (!id || contacts.some((c) => c.id === id)) return;
     try {
       const res = await getContactById(Number(id));
       const c = res?.data?.data ?? res?.data ?? res;
 
       // Strict check: Must have a valid email
       if (c && c.email && c.email.trim() !== "") {
           const email = c.email.trim();
           const profile = c.profile;
 
           setContacts((prev) => [
             ...prev,
             { id, email, profile }
           ]);
       } else {
         toast.error(t('calendar.errors.contact_has_no_email'));
       }
     } catch {
       toast.error(t('calendar.unable_to_fetch_contact'));
     }
   };
 
   const handleContactRemove = (id: string) => {
     setContacts((prev) => prev.filter((c) => c.id !== id));
   };*/

  // Format date to YYYY-MM-DD in local timezone
  const formatDateToYMD = (date: Date): string => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }



  const [selectedPlatform, setSelectedPlatform] = useState<string>('google_meet');

  const handleLinkChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setMeetingLink(value);
  };

  // const [openExternalDialog, setOpenExternalDialog] = useState(false);
  // const [externalInput, setExternalInput] = useState("");
  const [externalGuests, setExternalGuests] = useState<string[]>([]);
  //  const [externalError, setExternalError] = useState("");
  const [contacts, setContacts] = useState<{ id: string; email: string; profile?: string }[]>([])
  const [selectedColor, setSelectedColor] = useState<string>("#4DB251");

  useEffect(() => {
    if (contacts.length > 0) {
      setErrors((prev) => {
        if (prev.contact) {
          const { contact, ...rest } = prev;
          return rest;
        }
        return prev;
      });
    }
  }, [contacts]);

  // Detach Platform Logic
  const [detachDialogOpen, setDetachDialogOpen] = useState(false);
  const [pendingPlatform, setPendingPlatform] = useState<string | null>(null);
  const [isDetaching, setIsDetaching] = useState(false);
  const [hasDetached, setHasDetached] = useState(false);

  const handlePlatformChange = async (newPlatform: string) => {
    // If not editing, or no existing meeting URL, or already detached in this session, just switch
    if (!isEditMode || isCopyMode || !appointmentId || !editData?.meeting_url || hasDetached) {
      setSelectedPlatform(newPlatform);
      return;
    }

    // Check current persisted platform
    let currentPersistedPlatform = "custom";
    const lowerUrl = (editData.meeting_url || "").toLowerCase();
    if (lowerUrl.includes("meet.google.com")) currentPersistedPlatform = "google_meet";
    else if (lowerUrl.includes("zoom.us")) currentPersistedPlatform = "zoom";
    else if (lowerUrl.includes("teams.microsoft.com")) currentPersistedPlatform = "teams";

    // If switching to the same platform as saved, just update UI
    if (newPlatform === currentPersistedPlatform) {
      setSelectedPlatform(newPlatform);
      return;
    }

    // If persisted platform is integrated, confirm detach
    if (["google_meet", "zoom", "teams"].includes(currentPersistedPlatform)) {
      setPendingPlatform(newPlatform);
      setDetachDialogOpen(true);
    } else {
      setSelectedPlatform(newPlatform);
    }
  };

  const confirmDetach = async () => {
    if (!appointmentId) return;

    let currentPersistedPlatform = "";
    const lowerUrl = (editData.meeting_url || "").toLowerCase();
    if (lowerUrl.includes("meet.google.com")) currentPersistedPlatform = "google";
    else if (lowerUrl.includes("zoom.us")) currentPersistedPlatform = "zoom";
    else if (lowerUrl.includes("teams.microsoft.com")) currentPersistedPlatform = "teams";

    if (!currentPersistedPlatform) {
      setDetachDialogOpen(false);
      if (pendingPlatform) setSelectedPlatform(pendingPlatform);
      return;
    }

    setIsDetaching(true);
    try {
      await axios.post(`/calendar-appointment/${appointmentId}/detach-meeting-platform`, {
        platform: currentPersistedPlatform
      });

      toast.success(t('calendar.detach_success', 'Meeting detached successfully'), { duration: 3000 });
      setHasDetached(true); // Prevent asking again this session

      if (pendingPlatform) setSelectedPlatform(pendingPlatform);
    } catch (error) {
      console.error(error);
      toast.error(t('calendar.detach_error', 'Failed to detach meeting'), { duration: 3000 });
    } finally {
      setIsDetaching(false);
      setDetachDialogOpen(false);
      setPendingPlatform(null);
    }
  };


  /* const isValidEmail = (email: string) => {
     const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
     return regex.test(email);
   };*/

  /* const handleExternalSubmit = () => {
     if (!externalInput.trim()) {
       setExternalError(t('calendar.errors.email_cannot_be_empty'));
       return;
     }
 
     const enteredEmails = externalInput
       .split(",")
       .map((e) => e.trim().toLowerCase())
       .filter((e) => e !== "");
 
     if (enteredEmails.length === 0) {
       setExternalError(t('calendar.errors.email_cannot_be_empty'));
       return;
     }
 
     const invalidEmails = enteredEmails.filter((e) => !isValidEmail(e));
     if (invalidEmails.length > 0) {
       setExternalError(`${t('calendar.errors.invalid_emails')} ${invalidEmails.join(", ")}`);
       return;
     }
 
     const newEmails = enteredEmails.filter(
       (email) => !externalGuests.includes(email)
     );
 
     setExternalGuests((prev) => [...prev, ...newEmails]);
 
     setExternalInput("");
     setExternalError("");
     setOpenExternalDialog(false);
   };*/

  useEffect(() => {
    if (!contactId) return;

    getContactById(Number(contactId)).then((res) => {
      const c = res?.data?.data ?? res?.data ?? res;
      // Strict check: if no email, do NOT set as a contact
      if (c && c.email && c.email.trim() !== "") {
        const email = c.email.trim();
        const profile = c.profile;
        setContacts([{ id: contactId, email, profile }]);
      } else {
        // If the contact does not have a valid email, ensure we clear any pre-set contact
        setContacts([]);
      }
    });
  }, [contactId, editData, open]);

  useEffect(() => {
    if (contactId) {
      console.log("Selected Contact ID:", contactId);
    }
  }, [contactId]);

  // ========================= INLINE MODE =========================
  if (inlineMode) {
    return (
      <div className="w-full mx-auto bg-white">
        <div className={`space-y-5 ${popOpen ? "overflow-hidden" : "overflow-y-auto"} max-h-[65vh] mb-0 px-1 py-2`}>

          {/* Calendar selector */}
          <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4 md:mb-4 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                <img src={calendarSvg} className="w-3 h-3" />
              </div>
              <label className="text-sm font-medium">{t("calendar.choose_calendar")}</label>
            </div>
            <div className="min-w-0 w-full">
              <Select
                value={selectedCalendarId}
                onValueChange={(v) => {
                  setSelectedCalendarId(v)
                }}
              >
                <SelectTrigger className="h-10 w-full [&>svg]:!text-black [&>svg]:opacity-100">
                  <SelectValue placeholder={t("calendar.choose_calendar")} />
                </SelectTrigger>
                <SelectContent className="max-h-[250px] overflow-y-auto [&_[data-slot='select-scroll-up-button']]:hidden [&_[data-slot='select-scroll-down-button']]:hidden">
                  <div className="sticky top-0 z-10 bg-white p-2 border-b">
                    <div className="relative">
                      <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder={t('calendar.search_placeholder')}
                        className="pl-8 h-9"
                        value={calendarSearch}
                        onChange={(e) => setCalendarSearch(e.target.value)}
                        onKeyDown={(e) => e.stopPropagation()} // Prevent Select from intercepting keys
                      />
                    </div>
                  </div>
                  {calendars.map((c) => (
                    <SelectItem key={c.id} value={c.id?.toString?.() || c.id}>{c.name}</SelectItem>
                  ))}
                  {hasMoreCalendars && (
                    <div ref={lastCalendarElementRef} className="p-2 flex justify-center">
                      <Loader2 className="h-4 w-4 animate-spin" />
                    </div>
                  )}
                </SelectContent>
              </Select>
              {errors.calendarId && <p className="text-xs text-red-600 mt-1">{errors.calendarId}</p>}
            </div>
          </div>

          {/* Title Name */}
          <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4 md:mb-4 mb-3 pt-0">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                <img src={LostDealsReportsidebarIconSvg} className="w-3 h-3" />
              </div>
              <label className="text-sm font-medium">{t("calendar.title_label")} <span className="text-red-600">*</span></label>
            </div>
            <div className="min-w-0 w-full">
              <Input
                placeholder={t("calendar.enter_title")}
                value={title}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setTitle(e.target.value)}
                onBlur={() => {
                  if (!title.trim()) {
                    setErrors(prev => ({ ...prev, title: t('calendar.errors.title_required', 'Title is required') }));
                  } else {
                    setErrors(prev => ({ ...prev, title: undefined }));
                  }
                }}
                disabled={!selectedCalendarId}
                className={`w-full ${errors.title ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20' : ''}`}
              />
              {errors.title &&
                <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                  <AlertCircle className='h-4 w-4' />
                  {errors.title}
                </p>
              }
            </div>
          </div>

          {/* Guests Section 
          <div className="flex flex-col items-start md:grid grid-cols-[160px_1fr] gap-1 md:gap-4 md:mb-4 mb-3">
            <div className="flex items-center gap-2 pt-0">
              <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                <img src={GuestIconsScheduleIcon} className="w-3 h-3" />
              </div>
              <label className="text-sm font-medium">
                {t("calendar.guests")} <span className="text-red-600">*</span>
              </label>
            </div>

            <div className="flex items-start gap-2 w-full">
              {contactId && 2==1 ? (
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

                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="pt-2" onClick={() => setOpenExternalDialog(true)}>
                          <PlusCircle className="text-[var(--crm-btn-color)] h-5 w-5 cursor-pointer hover:text-[var(--crm-btnHover-color)]" />
                        </div>
                      </TooltipTrigger>
                      <TooltipContent side="top" align="center">
                        {t("calendar.add_participants")}
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </>
              )}

              <Dialog open={openExternalDialog} onOpenChange={setOpenExternalDialog}>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>{t("calendar.add_external_users")}</DialogTitle>
                  </DialogHeader>

                  <div className="space-y-3 pt-2">
                    <label className="text-sm font-medium">{t("calendar.email_address")}</label>
                    <Input
                      placeholder={t("calendar.enter_email")}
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
                      {t("common.discard")}
                    </Button>

                    <Button onClick={handleExternalSubmit}>{t("common.submit")}</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>
*/}
          {/* Guests Section */}
          {appointmentSource !== "Task Creation" && (
            <div className="flex flex-col items-start md:grid grid-cols-[160px_1fr] gap-1 md:gap-4 md:mb-4 mb-3">
              <div className="flex items-center gap-2 pt-0">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <img src={GuestIconsScheduleIcon} className="w-3 h-3" />
                </div>
                <label className="text-sm font-medium">
                  {t('calendar.guests')} <span className="text-red-600">*</span>
                </label>
              </div>

              <div className="flex items-start gap-2 w-full">
                <GuestSelect
                  contacts={contacts}
                  setContacts={setContacts}
                  error={errors.contact}
                />
              </div>
            </div>
          )}

          {/* Location Type */}
          {appointmentSource !== "Task Creation" && (
            <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4 md:mb-4 mb-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <img src={LocationIconScheduleIcon} className="w-3 h-3" />
                </div>
                <label className="text-sm font-medium">{t("calendar.location")}</label>
              </div>
              <div className="min-w-0 w-full">
                <Select
                  value={locationType}
                  onValueChange={(v) => setLocationType(v as 'In Person' | 'Online')}>
                  <SelectTrigger className="h-10 w-full [&>svg]:!text-black [&>svg]:opacity-100">
                    <SelectValue placeholder={t('calendar.placeholders.choose_location')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Online">{t("calendar.online")}</SelectItem>
                    <SelectItem value="In Person">{t("calendar.in_person")}</SelectItem>
                  </SelectContent>
                </Select>
                {errors.location &&
                  <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                    <AlertCircle className='h-4 w-4' />
                    {errors.location}
                  </p>
                }
              </div>
            </div>
          )}

          {/* Meeting Platform Selection for Online - Layout 1 */}
          {locationType === 'Online' && appointmentSource !== "Task Creation" && (
            <div className="flex flex-col items-start md:items-start md:grid grid-cols-[160px_1fr] gap-1 md:gap-4 md:mb-4 mb-3">
              <div className="flex items-center gap-2 pt-1">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <img src={MeetingLinkVideoIcon} className="w-3 h-3" alt="Close" />
                </div>
                <label className="text-sm font-medium">{t("calendar.meeting_link")}</label>
              </div>
              <div className="min-w-0 w-full space-y-3">
                {/* Platform Buttons */}
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'google_meet', icon: GoogleMeetIcon, label: t('integrations.google_meet.name', 'GMeet') },
                    { id: 'teams', icon: TeamsIcon, label: t('integrations.teams.name', 'Teams') },
                    // { id: 'zoom', icon: ZoomIconScheduleIcon, label: t('integrations.zoom.name', 'Zoom') },
                    // { id: 'slack', icon: SlackIcon, label: 'Slack' },
                    { id: 'custom', icon: MeetingLinkVideoIcon, label: 'Custom' },
                  ].map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handlePlatformChange(p.id)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${selectedPlatform === p.id
                        ? 'bg-blue-50 border-blue-500 text-blue-700 ring-1 ring-blue-500'
                        : 'bg-white border-gray-200 hover:bg-gray-50 text-gray-700'
                        }`}
                    >
                      <img src={p.icon} className="w-4 h-4" />
                      {p.label}
                    </button>
                  ))}
                </div>

                {/* GMeet Specific UI */}
                {selectedPlatform === 'google_meet' ? (
                  isLoadingGoogleAccounts ? (
                    <SelectSkeleton />
                  ) : (
                    <div className="w-full">
                      {googleAccounts.length > 0 ? (
                        <div className="relative w-full">
                          <Popover open={isAccountDropdownOpen} onOpenChange={setIsAccountDropdownOpen}>
                            <PopoverTrigger asChild>
                              <div className="flex items-center justify-between w-full border border-gray-300 rounded-md bg-white px-3 py-2 cursor-pointer hover:bg-gray-50 h-10">
                                {(() => {
                                  const selectedAcc = googleAccounts.find(a => a.id.toString() === selectedGoogleAccountId);
                                  if (selectedAcc) {
                                    return (
                                      <div className="flex items-center gap-2">
                                        <div className={`w-5 h-5 rounded-[4px] flex items-center justify-center text-[10px] text-white ${generateColor(selectedAcc.email)}`}>
                                          {selectedAcc.image ? <img src={selectedAcc.image} className="w-full h-full rounded-[4px] object-cover" /> : (selectedAcc.name || selectedAcc.email).charAt(0).toUpperCase()}
                                        </div>
                                        <img src={GoogleMeetIcon} className="w-3.5 h-3.5" />
                                        <span className="text-sm text-gray-900 truncate">
                                          {selectedAcc.email}
                                        </span>
                                      </div>
                                    )
                                  }
                                  return <span className="text-sm text-gray-500">{t('calendar.select_google_account', 'Select Google Account')}</span>
                                })()}
                              </div>
                            </PopoverTrigger>
                            <PopoverContent align="start" className="w-[300px] p-0 rounded-xl" sideOffset={8}>
                              <div className="p-3 border-b">
                                <p className="text-xs font-semibold text-gray-500 uppercase">{t('software_integration.gmail_outlook.connected_accounts')}</p>
                              </div>
                              <div className="max-h-[200px] overflow-y-auto">
                                {googleAccounts.map(acc => (
                                  <div
                                    key={acc.id}
                                    className={`flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-gray-50 ${selectedGoogleAccountId === acc.id.toString() ? 'bg-blue-50' : ''}`}
                                    onClick={() => {
                                      setSelectedGoogleAccountId(acc.id.toString())
                                      setIsAccountDropdownOpen(false)
                                    }}
                                  >
                                    <div className={`w-8 h-8 rounded-full flex shrink-0 items-center justify-center text-xs text-white ${generateColor(acc.email)}`}>
                                      {acc.image ? (
                                        <img src={acc.image} alt={acc.name || "A"} className="w-full h-full rounded-full object-cover" />
                                      ) : (
                                        (acc.name || acc.email).charAt(0).toUpperCase()
                                      )}
                                    </div>
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-2">
                                        <p className="text-sm font-medium text-gray-900 truncate">{acc.name || acc.email}</p>
                                        {acc.is_default && (
                                          <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-1 rounded-full font-medium leading-none">
                                            Default
                                          </span>
                                        )}
                                      </div>
                                      {acc.name && <p className="text-xs text-gray-500 truncate">{acc.email}</p>}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </PopoverContent>
                          </Popover>
                          <p className="text-[10px] text-muted-foreground mt-1 ml-1">{t('calendar.messages.will_generate_link', 'A Google Meet link will be generated automatically.')}</p>
                        </div>
                      ) : (
                        <div className="flex gap-3 flex-wrap">
                          <div className="text-sm text-gray-500 border border-dashed rounded-md px-3 py-2 bg-gray-50">
                            {t('calendar.errors.no_google_accounts', 'No Google Calendar accounts connected.')}
                          </div>
                          <Button variant='default' className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white rounded-md "
                            onClick={() => navigate({ to: `/${identifier}/integrations`, search: { highlight: 'google_meet' } })}
                          >
                            {t("software_integration.connect")} {t("integrations.google_meet.name")}
                          </Button>
                        </div>
                      )}
                    </div>
                  )) : selectedPlatform === 'teams' ? (
                    isLoadingOutlookAccounts ? (
                      <SelectSkeleton />
                    ) : (
                      <div className="w-full">
                        {outlookAccounts.length > 0 ? (
                          <div className="relative w-full">
                            <Popover open={isOutlookAccountDropdownOpen} onOpenChange={setIsOutlookAccountDropdownOpen}>
                              <PopoverTrigger asChild>
                                <div className="flex items-center justify-between w-full border border-gray-300 rounded-md bg-white px-3 py-2 cursor-pointer hover:bg-gray-50 h-10">
                                  {(() => {
                                    const selectedAcc = outlookAccounts.find(a => a.id.toString() === selectedOutlookAccountId);
                                    if (selectedAcc) {
                                      return (
                                        <div className="flex items-center gap-2">
                                          <div className={`w-5 h-5 rounded-[4px] flex items-center justify-center text-[10px] text-white ${generateColor(selectedAcc.email)}`}>
                                            {selectedAcc.image ? <img src={selectedAcc.image} className="w-full h-full rounded-[4px] object-cover" /> : (selectedAcc.name || selectedAcc.email).charAt(0).toUpperCase()}
                                          </div>
                                          <img src={TeamsIcon} className="w-3.5 h-3.5" />
                                          <span className="text-sm text-gray-900 truncate">
                                            {selectedAcc.email}
                                          </span>
                                        </div>
                                      )
                                    }
                                    return <span className="text-sm text-gray-500">{t('calendar.select_outlook_account', 'Select Outlook Account')}</span>
                                  })()}
                                </div>
                              </PopoverTrigger>
                              <PopoverContent align="start" className="w-[300px] p-0 rounded-xl" sideOffset={8}>
                                <div className="p-3 border-b">
                                  <p className="text-xs font-semibold text-gray-500 uppercase">{t('software_integration.gmail_outlook.connected_accounts')}</p>
                                </div>
                                <div className="max-h-[200px] overflow-y-auto">
                                  {outlookAccounts.map(acc => (
                                    <div
                                      key={acc.id}
                                      className={`flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-gray-50 ${selectedOutlookAccountId === acc.id.toString() ? 'bg-blue-50' : ''}`}
                                      onClick={() => {
                                        setSelectedOutlookAccountId(acc.id.toString())
                                        setIsOutlookAccountDropdownOpen(false)
                                      }}
                                    >
                                      <div className={`w-8 h-8 rounded-full flex shrink-0 items-center justify-center text-xs text-white ${generateColor(acc.email)}`}>
                                        {acc.image ? (
                                          <img src={acc.image} alt={acc.name || "A"} className="w-full h-full rounded-full object-cover" />
                                        ) : (
                                          (acc.name || acc.email).charAt(0).toUpperCase()
                                        )}
                                      </div>
                                      <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                          <p className="text-sm font-medium text-gray-900 truncate">{acc.name || acc.email}</p>
                                          {acc.is_default && (
                                            <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-1 rounded-full font-medium leading-none">
                                              Default
                                            </span>
                                          )}
                                        </div>
                                        {acc.name && <p className="text-xs text-gray-500 truncate">{acc.email}</p>}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </PopoverContent>
                            </Popover>
                            <p className="text-[10px] text-muted-foreground mt-1 ml-1">{t('calendar.messages.will_generate_link_teams', 'A Teams meeting link will be generated automatically.')}</p>
                          </div>
                        ) : (
                          <div className="flex gap-3 flex-wrap">
                            <div className="text-sm text-gray-500 border border-dashed rounded-md px-3 py-2 bg-gray-50">
                              {t('calendar.errors.no_outlook_accounts', 'No Outlook accounts connected.')}
                            </div>
                            <Button variant='default' className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white rounded-md "
                              onClick={() => navigate({ to: `/${identifier}/integrations`, search: { highlight: 'teams' } })}
                            >
                              {t("software_integration.connect")} {t("integrations.teams.name")}
                            </Button>
                          </div>
                        )}
                      </div>
                    )) : selectedPlatform === 'zoom' ? (
                      isLoadingZoomAccounts ? (
                        <SelectSkeleton />
                      ) : (
                        <div className="w-full">
                          {zoomAccounts.length > 0 ? (
                            <div className="relative w-full">
                              <Popover open={isZoomAccountDropdownOpen} onOpenChange={setIsZoomAccountDropdownOpen}>
                                <PopoverTrigger asChild>
                                  <div className="flex items-center justify-between w-full border border-gray-300 rounded-md bg-white px-3 py-2 cursor-pointer hover:bg-gray-50 h-10">
                                    {(() => {
                                      const selectedAcc = zoomAccounts.find(a => a.id.toString() === selectedZoomAccountId);
                                      if (selectedAcc) {
                                        return (
                                          <div className="flex items-center gap-2">
                                            <div className={`w-5 h-5 rounded-[4px] flex items-center justify-center text-[10px] text-white ${generateColor(selectedAcc.email)}`}>
                                              {(selectedAcc.name || selectedAcc.email).charAt(0).toUpperCase()}
                                            </div>
                                            <img src={ZoomIconScheduleIcon} className="w-3.5 h-3.5" />
                                            <span className="text-sm text-gray-900 truncate">
                                              {selectedAcc.email}
                                            </span>
                                          </div>
                                        )
                                      }
                                      return <span className="text-sm text-gray-500">{t('calendar.select_zoom_account', 'Select Zoom Account')}</span>
                                    })()}
                                  </div>
                                </PopoverTrigger>
                                <PopoverContent align="start" className="w-[300px] p-0 rounded-xl" sideOffset={8}>
                                  <div className="p-3 border-b">
                                    <p className="text-xs font-semibold text-gray-500 uppercase">{t('software_integration.gmail_outlook.connected_accounts')}</p>
                                  </div>
                                  <div className="max-h-[200px] overflow-y-auto">
                                    {zoomAccounts.map(acc => (
                                      <div
                                        key={acc.id}
                                        className={`flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-gray-50 ${selectedZoomAccountId === acc.id.toString() ? 'bg-blue-50' : ''}`}
                                        onClick={() => {
                                          setSelectedZoomAccountId(acc.id.toString())
                                          setIsZoomAccountDropdownOpen(false)
                                        }}
                                      >
                                        <div className={`w-8 h-8 rounded-full flex shrink-0 items-center justify-center text-xs text-white ${generateColor(acc.email)}`}>
                                          {(acc.name || acc.email).charAt(0).toUpperCase()}
                                        </div>
                                        <div className="min-w-0">
                                          <div className="flex items-center gap-2">
                                            <p className="text-sm font-medium text-gray-900 truncate">{acc.name || acc.email}</p>
                                            {acc.is_default && (
                                              <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-1 rounded-full font-medium leading-none">
                                                Default
                                              </span>
                                            )}
                                          </div>
                                          {acc.name && <p className="text-xs text-gray-500 truncate">{acc.email}</p>}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </PopoverContent>
                              </Popover>
                              <p className="text-[10px] text-muted-foreground mt-1 ml-1">{t('calendar.messages.will_generate_link_zoom', 'A Zoom meeting link will be generated automatically.')}</p>
                            </div>
                          ) : (
                            <div className="text-sm text-gray-500 border border-dashed rounded-md px-3 py-2 bg-gray-50">
                              {t('calendar.errors.no_zoom_accounts', 'No Zoom accounts connected.')}
                            </div>
                          )}
                        </div>
                      )) : (
                  <div className="min-w-0 w-full">
                    <div className="flex items-center gap-2">
                      <div className="rounded px-2 py-2 bg-white border border-gray-300 flex items-center gap-2 w-full min-w-0">
                        <img src={selectedPlatform === 'teams' ? TeamsIcon : selectedPlatform === 'zoom' ? ZoomIconScheduleIcon : selectedPlatform === 'slack' ? SlackIcon : MeetingLinkVideoIcon} className="w-5 h-4" />
                        <Input
                          placeholder={t("calendar.enter_meeting_link")}
                          value={meetingLink}
                          onChange={handleLinkChange}
                          className="border-0 p-0 h-auto focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none"
                        />
                      </div>
                    </div>
                    {errors.meetingUrl &&
                      <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                        <AlertCircle className='h-4 w-4' />
                        {errors.meetingUrl}
                      </p>
                    }
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Address for In Person */}
          {locationType === 'In Person' && appointmentSource !== "Task Creation" && (
            <div className="flex flex-col items-start md:grid grid-cols-[160px_1fr] gap-1 md:gap-4 md:mb-4 mb-3">
              <div className="flex items-center gap-2 pt-0">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <Map className="w-3 h-3 text-muted-foreground" />
                </div>
                <label className="text-sm font-medium">{t("calendar.address")}</label>
              </div>
              <div className="min-w-0 w-full">
                <div className="flex items-center gap-2">
                  <div className="rounded px-2 py-2 bg-white border flex items-center gap-2 w-full min-w-0">
                    <MapPin className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <Input
                      placeholder={t("calendar.enter_address")}
                      value={location}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => setLocation(e.target.value)}
                      className="border-0 p-0 h-auto focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none"
                    />
                  </div>
                </div>
                {errors.person_address &&
                  <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                    <AlertCircle className='h-4 w-4' />
                    {errors.person_address}
                  </p>
                }
              </div>
            </div>
          )}

          {/* Description */}
          <div className="flex flex-col items-start md:grid grid-cols-[160px_1fr] gap-1 md:gap-4 md:mb-4 mb-3">
            <div className="flex items-center gap-2 pt-0">
              <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                <NotebookText className="w-3 h-3 text-muted-foreground" />
              </div>
              <label className="text-sm font-medium">{t("calendar.description")}</label>
            </div>
            <div className="min-w-0 w-full">
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t("calendar.add_description")}
                aria-disabled={!selectedCalendarId}
                className="w-full max-h-[80px] min-h-[60px] overflow-y-auto rounded-md border p-2 text-sm resize-none focus:outline-none"
              />
              {errors.description &&
                <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                  <AlertCircle className='h-4 w-4' />
                  {errors.description}
                </p>
              }
            </div>
          </div>

          {/* Date and Time */}
          <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4 md:mb-4 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                <img src={DateTimeIconScheduleIcon} className="w-3 h-3" alt="Close" />
              </div>
              <label className="text-sm font-medium">{t("calendar.date_time")} <span className="text-red-600">*</span></label>
            </div>
            <div className="space-y-2 min-w-0 w-full">
              <div className="text-sm text-muted-foreground flex">
                {startDate && endDate ? (
                  <>
                    <Popover
                      open={popOpen}
                      onOpenChange={(open) => {
                        if (open) {
                          const s = new Date(startDate)
                          const dateYmd = formatDateToYMD(s)
                          setPopDate(dateYmd)
                        }
                        setPopOpen(open)
                      }}
                    >
                      <PopoverTrigger asChild>
                        <div className="underline text-blue-600 flex items-center gap-3 cursor-pointer">
                          <div className="flex items-center gap-1">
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
                          <div className="text-xs font-medium mb-[6px]">{t("calendar.select_date_time")}</div>
                          <div className="grid grid-cols-1 gap-3">
                            <MiniCalendar
                              currentDate={currentDate}
                              setCurrentDate={setCurrentDate}
                              onDateChange={(ymd) => {
                                setPopDate(ymd);
                                const [year, month, day] = ymd.split("-").map(Number)
                                const selectedDate = new Date(year, month - 1, day)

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
                              }}
                            />

                            {/* Timezone */}
                            <div className="flex flex-col gap-1">
                              <div className="min-w-0">
                                <TimezoneSearch
                                  value={popTimezone}
                                  onValueChange={(value) => {
                                    setPopTimezone(value)
                                  }}
                                  errorMessage={errors.timezone}
                                  required
                                  showLabel={false}
                                />
                              </div>
                            </div>

                            {/* Start / End Time with static dropdown */}
                            <div className="grid grid-cols-2 gap-3">
                              {/* Start Time */}
                              <div>
                                <label className="text-xs font-medium block mb-1">
                                  {t('calendar.start_time')} <span className="text-red-600">*</span>
                                </label>
                                <Select
                                  value={popSelectedStartTime}
                                  onValueChange={(val) => {
                                    // 1) Update start time label
                                    setPopSelectedStartTime(val);

                                    // 2) Calculate new start Date using the chosen label
                                    const baseStart = new Date(startDate || new Date());
                                    const newStart = setTimeOnDate(baseStart, val);
                                    setStartDate(toLocalInput(newStart));

                                    // 3) Auto-set end = start + 30 minutes
                                    const autoEnd = new Date(newStart.getTime() + 30 * 60000);
                                    setEndDate(toLocalInput(autoEnd));

                                    // 4) Patch end time dropdown label to match STATIC_TIMES format
                                    const endLabel = autoEnd.toLocaleTimeString("en-US", {
                                      hour: "numeric",
                                      minute: "2-digit",
                                      hour12: true,
                                    });
                                    setPopSelectedEndTime(endLabel);
                                  }}
                                >
                                  <SelectTrigger className="h-10 w-full [&>svg]:!text-black [&>svg]:opacity-100">
                                    <SelectValue placeholder="Select start time" />
                                  </SelectTrigger>
                                  <SelectContent className="z-[1051]">
                                    {STATIC_TIMES.map((t, idx) => (
                                      <SelectItem key={idx} value={t}>
                                        {t}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>

                              {/* End Time */}
                              <div>
                                <label className="text-xs font-medium block mb-1">
                                  {t("calendar.end_time")} <span className="text-red-600">*</span>
                                </label>
                                <Select
                                  value={popSelectedEndTime}
                                  onValueChange={(val) => {
                                    setPopSelectedEndTime(val);

                                    const base = new Date(endDate || new Date());
                                    const newEnd = setTimeOnDate(base, val);
                                    setEndDate(toLocalInput(newEnd));
                                  }}
                                >
                                  <SelectTrigger className="h-10 w-full [&>svg]:!text-black [&>svg]:opacity-100">
                                    <SelectValue placeholder="Select end time" />
                                  </SelectTrigger>
                                  <SelectContent className="z-[1051]">
                                    {getEndTimes(popSelectedStartTime).map((t, idx) => (
                                      <SelectItem key={idx} value={t}>
                                        {t}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>
                          </div>
                          <div className="flex justify-end gap-2">
                            <Button variant="outline" size="sm" onClick={() => setPopOpen(false)}>
                              {t('common.discard')}
                            </Button>
                            <Button size="sm" onClick={() => setPopOpen(false)}>
                              {t('common.save')}
                            </Button>
                          </div>
                        </div>
                      </PopoverContent>
                    </Popover>
                    <span className="text-muted-foreground pl-3">{t('common.to')}</span>
                    <div
                      className="inline-block underline ml-3 text-blue-600 cursor-pointer"
                      onClick={() => {
                        const s = new Date(startDate)
                        const dateYmd = formatDateToYMD(s)
                        setPopDate(dateYmd)
                        setPopOpen(true)
                      }}
                    >
                      <div className="flex items-center gap-1">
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
              {errors.date &&
                <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                  <AlertCircle className='h-4 w-4' />
                  {errors.date}
                </p>
              }
            </div>
          </div>

          {/* Reminder Time */}
          <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4 md:mb-4 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                <Timer className="w-3 h-3 text-muted-foreground" />
              </div>
              <label className="text-sm font-medium">{t('calendar.reminder')} <span className="text-red-600">*</span></label>
            </div>
            <div className="min-w-0 w-full">
              <Select
                value={reminderTime.toString()}
                onValueChange={(v) => setReminderTime(parseInt(v, 10))}>
                <SelectTrigger className="h-10 w-full border-gray-300 [&>svg]:!text-black [&>svg]:opacity-100">
                  <SelectValue placeholder="Select Reminder Time" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">{t('calendar.at_time_of_event')}</SelectItem>
                  <SelectItem value="5">{t('calendar.five_minutes_before')}</SelectItem>
                  <SelectItem value="10">{t('calendar.ten_minutes_before')}</SelectItem>
                  <SelectItem value="15">{t('calendar.fifteen_minutes_before')}</SelectItem>
                  <SelectItem value="30">{t('calendar.thirty_minutes_before')}</SelectItem>
                  <SelectItem value="60">{t('calendar.one_hour_before')}</SelectItem>
                  <SelectItem value="120">{t('calendar.two_hours_before')}</SelectItem>
                  <SelectItem value="1440">{t('calendar.one_day_before')}</SelectItem>
                  <SelectItem value="2880">{t('calendar.two_days_before')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Color Picker */}
          <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4 md:mb-4 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                <img src={ColorIconSvg} className="w-3 h-3" />
              </div>
              <label className="text-sm font-medium">{t('calendar.color')}</label>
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
            {t('common.cancel')}
          </Button>

          {/* Main Action Button */}
          <Button onClick={handleSave} disabled={isSaving}>
            {(isSaving) && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            {isEditMode ? t('common.update') : t('common.save')}
          </Button>

        </div>

        <AlertDialog open={detachDialogOpen} onOpenChange={setDetachDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("calendar.confirm_detach_title", "Detach Meeting?")}</AlertDialogTitle>
              <AlertDialogDescription>
                {t("calendar.confirm_detach_description", "Changing the platform will remove the existing meeting link. Are you sure?")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDetaching}>{t("common.cancel")}</AlertDialogCancel>
              <AlertDialogAction onClick={(e) => { e.preventDefault(); confirmDetach(); }} disabled={isDetaching} className="bg-red-600 hover:bg-red-700">
                {isDetaching ? <Loader2 className="h-4 w-4 animate-spin" /> : t("common.continue")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    );
  }

  // ========================= DIALOG MODE =========================

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          clearForm()
          onClose()
        }
      }}
    >
      <DialogContent
        className="w-[95vw] bg-white rounded-2xl p-0 md:max-w-[85%] lg:max-w-[900px] xl:max-w-[1024px]"
      >
        <div className="h-full p-0 space-y-8">
          <div className="mb-0 sticky top-0 bg-white px-5 pt-4 pb-2 rounded-2xl">
            <DialogTitle className="text-lg font-semibold">
              {isEditMode ? t('calendar.edit_schedule') : t('calendar.add_schedule')}
            </DialogTitle>
          </div>

          <div className={`space-y-5 ${popOpen ? "overflow-hidden" : "overflow-y-auto"} max-h-[65vh] mb-0 px-5 pt-1`}>

            {/* Calendar selector */}
            <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4 md:mb-4 mb-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <img src={calendarSvg} className="w-3 h-3" />
                </div>
                <label className="text-sm font-medium">{t('calendar.choose_calendar')}</label>
              </div>
              <div className="min-w-0 w-full">
                {isLoadingCalendars ? (
                  <SelectSkeleton />
                ) : (
                  <Select
                    value={selectedCalendarId}
                    onValueChange={(v) => {
                      setSelectedCalendarId(v)
                    }}
                  >
                    <SelectTrigger className="h-10 w-full [&>svg]:!text-black [&>svg]:opacity-100">
                      <SelectValue placeholder={t('calendar.select_calendar')} />
                    </SelectTrigger>
                    <SelectContent className="max-h-[250px] overflow-y-auto [&_[data-slot='select-scroll-up-button']]:hidden [&_[data-slot='select-scroll-down-button']]:hidden">
                      <div className="sticky top-0 z-10 bg-white p-2 border-b">
                        <div className="relative">
                          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                          <Input
                            placeholder={t('calendar.search_placeholder')}
                            className="pl-8 h-9"
                            value={calendarSearch}
                            onChange={(e) => setCalendarSearch(e.target.value)}
                            onKeyDown={(e) => e.stopPropagation()}
                          />
                        </div>
                      </div>
                      {calendars.map((c) => (
                        <SelectItem key={c.id} value={c.id?.toString?.() || c.id}>{c.name}</SelectItem>
                      ))}
                      {hasMoreCalendars && (
                        <div ref={lastCalendarElementRef} className="p-2 flex justify-center">
                          <Loader2 className="h-4 w-4 animate-spin" />
                        </div>
                      )}
                    </SelectContent>
                  </Select>
                )}
                {errors.calendarId &&
                  <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                    <AlertCircle className='h-4 w-4' />
                    {errors.calendarId}
                  </p>
                }
              </div>
            </div>

            {/* Title Name */}
            <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4 md:mb-4 mb-3 pt-0">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <img src={LostDealsReportsidebarIconSvg} className="w-3 h-3" />
                </div>
                <label className="text-sm font-medium">{t('calendar.title_label')} <span className="text-red-600">*</span></label>
              </div>
              <div className="min-w-0 w-full">
                <Input
                  className={`w-full ${errors.title ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20' : ''}`}
                  placeholder={t('calendar.enter_title')}
                  value={title}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setTitle(e.target.value)}
                  onBlur={() => {
                    if (!title.trim()) {
                      setErrors(prev => ({ ...prev, title: t('calendar.errors.title_required', 'Title is required') }));
                    } else {
                      setErrors(prev => ({ ...prev, title: undefined }));
                    }
                  }}
                  disabled={!selectedCalendarId}
                />
                {errors.title &&
                  <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                    <AlertCircle className='h-4 w-4' />
                    {errors.title}
                  </p>
                }
              </div>
            </div>

            {/* Guests Section */}
            {appointmentSource !== "Task Creation" && (
              <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4 md:mb-4 mb-3">
                <div className="flex items-center gap-2 pt-0">
                  <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                    <img src={GuestIconsScheduleIcon} className="w-3 h-3" />
                  </div>
                  <label className="text-sm font-medium">
                    {t('calendar.guests')} <span className="text-red-600">*</span>
                  </label>
                </div>

                <div className="flex items-start gap-2 w-full">
                  <GuestSelect
                    contacts={contacts}
                    setContacts={setContacts}
                    error={errors.contact}
                  />
                </div>
              </div>
            )}

            {/* Location Type */}
            {appointmentSource !== "Task Creation" && (
              <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4 md:mb-4 mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                    <img src={LocationIconScheduleIcon} className="w-3 h-3" />
                  </div>
                  <label className="text-sm font-medium">{t('calendar.location')}</label>
                </div>
                <div className="min-w-0 w-full space-y-2">
                  <Select
                    value={locationType}
                    onValueChange={(v) => setLocationType(v as 'In Person' | 'Online')}>
                    <SelectTrigger className="h-10 w-full [&>svg]:!text-black [&>svg]:opacity-100">
                      <SelectValue placeholder={t('calendar.choose_location')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Online">{t('calendar.online')}</SelectItem>
                      <SelectItem value="In Person">{t('calendar.in_person')}</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.location &&
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {errors.location}
                    </p>
                  }
                </div>
              </div>
            )}

            {/* Meeting Platform Selection for Online - Layout 2 */}
            {locationType === 'Online' && appointmentSource !== "Task Creation" && (
              <div className="flex flex-col items-start md:items-start md:grid grid-cols-[160px_1fr] gap-1 md:gap-4 md:mb-4 mb-3">
                <div className="flex items-center gap-2 pt-1">
                  <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                    <img src={MeetingLinkVideoIcon} className="w-3 h-3" alt="Close" />
                  </div>
                  <label className="text-sm font-medium">{t('calendar.meeting_link')}</label>
                </div>
                <div className="min-w-0 w-full space-y-3">
                  {/* Platform Buttons */}
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'google_meet', icon: GoogleMeetIcon, label: t('integrations.google_meet.name', 'GMeet') },
                      { id: 'teams', icon: TeamsIcon, label: t('integrations.teams.name', 'Teams') },
                      // { id: 'zoom', icon: ZoomIconScheduleIcon, label: t('integrations.zoom.name', 'Zoom') },
                      // { id: 'slack', icon: SlackIcon, label: 'Slack' },
                      { id: 'custom', icon: MeetingLinkVideoIcon, label: 'Custom' },
                    ].map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handlePlatformChange(p.id)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${selectedPlatform === p.id
                          ? 'bg-blue-50 border-blue-500 text-blue-700 ring-1 ring-blue-500'
                          : 'bg-white border-gray-200 hover:bg-gray-50 text-gray-700'
                          }`}
                      >
                        <img src={p.icon} className="w-4 h-4" />
                        {p.label}
                      </button>
                    ))}
                  </div>

                  {/* GMeet Specific UI */}
                  {selectedPlatform === 'google_meet' ? (
                    isLoadingGoogleAccounts ? (
                      <SelectSkeleton />
                    ) : (
                      <div className="w-full">
                        {googleAccounts.length > 0 ? (
                          <div className="relative w-full">
                            <Popover open={isAccountDropdownOpen} onOpenChange={setIsAccountDropdownOpen}>
                              <PopoverTrigger asChild>
                                <div className="flex items-center gap-2 w-full border border-gray-300 rounded-md bg-white px-3 py-2 cursor-pointer hover:bg-gray-50 h-10">
                                  {(() => {
                                    const selectedAcc = googleAccounts.find(a => a.id.toString() === selectedGoogleAccountId);
                                    if (selectedAcc) {
                                      return (
                                        <div className="flex items-center gap-2">
                                          <div className={`w-5 h-5 rounded-[4px] flex items-center justify-center text-[10px] text-white ${generateColor(selectedAcc.email)}`}>
                                            {selectedAcc.image ? <img src={selectedAcc.image} className="w-full h-full rounded-[4px] object-cover" /> : (selectedAcc.name || selectedAcc.email).charAt(0).toUpperCase()}
                                          </div>
                                          <img src={GoogleMeetIcon} className="w-3.5 h-3.5" />
                                          <span className="text-sm text-gray-900 truncate">
                                            {selectedAcc.email}
                                          </span>
                                        </div>
                                      )
                                    }
                                    return <span className="text-sm text-gray-500">{t('calendar.select_google_account', 'Select Google Account')}</span>
                                  })()}
                                </div>
                              </PopoverTrigger>
                              <PopoverContent align="start" className="w-[300px] p-0 rounded-xl" sideOffset={8}>
                                <div className="p-3 border-b">
                                  <p className="text-xs font-semibold text-gray-500 uppercase">{t('software_integration.gmail_outlook.connected_accounts')}</p>
                                </div>
                                <div className="max-h-[200px] overflow-y-auto">
                                  {googleAccounts.map(acc => (
                                    <div
                                      key={acc.id}
                                      className={`flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-gray-50 ${selectedGoogleAccountId === acc.id.toString() ? 'bg-blue-50' : ''}`}
                                      onClick={() => {
                                        setSelectedGoogleAccountId(acc.id.toString())
                                        setIsAccountDropdownOpen(false)
                                      }}
                                    >
                                      <div className={`w-8 h-8 rounded-full flex shrink-0 items-center justify-center text-xs text-white ${generateColor(acc.email)}`}>
                                        {acc.image ? (
                                          <img src={acc.image} alt={acc.name || "A"} className="w-full h-full rounded-full object-cover" />
                                        ) : (
                                          (acc.name || acc.email).charAt(0).toUpperCase()
                                        )}
                                      </div>
                                      <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                          <p className="text-sm font-medium text-gray-900 truncate">{acc.name || acc.email}</p>
                                          {acc.is_default && (
                                            <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-1 rounded-full font-medium leading-none">
                                              {t('common.default', 'Default')}
                                            </span>
                                          )}
                                        </div>
                                        {acc.name && <p className="text-xs text-gray-500 truncate">{acc.email}</p>}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </PopoverContent>
                            </Popover>
                            <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1"><Info className="w-[11px] h-[11px]" />{t('calendar.messages.will_generate_link', 'Meeting invitations will be sent from the selected connected account.')}</p>
                          </div>
                        ) : (
                          <div className="flex gap-3 flex-wrap">
                            <div className="text-sm text-gray-500 border border-dashed rounded-md px-3 py-2 bg-gray-50">
                              {t('calendar.errors.no_google_accounts', 'No Google Calendar accounts connected.')}
                            </div>
                            <Button variant='default' className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white rounded-md "
                              onClick={() => navigate({ to: `/${identifier}/integrations`, search: { highlight: 'google_meet' } })}
                            >
                              {t("software_integration.connect")} {t("integrations.google_meet.name")}
                            </Button>
                          </div>
                        )}
                      </div>
                    )) : selectedPlatform === 'teams' ? (
                      isLoadingOutlookAccounts ? (
                        <SelectSkeleton />
                      ) : (
                        <div className="w-full">
                          {outlookAccounts.length > 0 ? (
                            <div className="relative w-full">
                              <Popover open={isOutlookAccountDropdownOpen} onOpenChange={setIsOutlookAccountDropdownOpen}>
                                <PopoverTrigger asChild>
                                  <div className="flex items-center justify-between w-full border border-gray-300 rounded-md bg-white px-3 py-2 cursor-pointer hover:bg-gray-50 h-10">
                                    {(() => {
                                      const selectedAcc = outlookAccounts.find(a => a.id.toString() === selectedOutlookAccountId);
                                      if (selectedAcc) {
                                        return (
                                          <div className="flex items-center gap-2">
                                            <div className={`w-5 h-5 rounded-[4px] flex items-center justify-center text-[10px] text-white ${generateColor(selectedAcc.email)}`}>
                                              {selectedAcc.image ? <img src={selectedAcc.image} className="w-full h-full rounded-[4px] object-cover" /> : (selectedAcc.name || selectedAcc.email).charAt(0).toUpperCase()}
                                            </div>
                                            <img src={TeamsIcon} className="w-3.5 h-3.5" />
                                            <span className="text-sm text-gray-900 truncate">
                                              {selectedAcc.email}
                                            </span>
                                          </div>
                                        )
                                      }
                                      return <span className="text-sm text-gray-500">{t('calendar.select_outlook_account', 'Select Outlook Account')}</span>
                                    })()}
                                  </div>
                                </PopoverTrigger>
                                <PopoverContent align="start" className="w-[300px] p-0 rounded-xl" sideOffset={8}>
                                  <div className="p-3 border-b">
                                    <p className="text-xs font-semibold text-gray-500 uppercase">{t('software_integration.gmail_outlook.connected_accounts')}</p>
                                  </div>
                                  <div className="max-h-[200px] overflow-y-auto">
                                    {outlookAccounts.map(acc => (
                                      <div
                                        key={acc.id}
                                        className={`flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-gray-50 ${selectedOutlookAccountId === acc.id.toString() ? 'bg-blue-50' : ''}`}
                                        onClick={() => {
                                          setSelectedOutlookAccountId(acc.id.toString())
                                          setIsOutlookAccountDropdownOpen(false)
                                        }}
                                      >
                                        <div className={`w-8 h-8 rounded-full flex shrink-0 items-center justify-center text-xs text-white ${generateColor(acc.email)}`}>
                                          {acc.image ? (
                                            <img src={acc.image} alt={acc.name || "A"} className="w-full h-full rounded-full object-cover" />
                                          ) : (
                                            (acc.name || acc.email).charAt(0).toUpperCase()
                                          )}
                                        </div>
                                        <div className="min-w-0">
                                          <div className="flex items-center gap-2">
                                            <p className="text-sm font-medium text-gray-900 truncate">{acc.name || acc.email}</p>
                                            {acc.is_default && (
                                              <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-1 rounded-full font-medium leading-none">
                                                Default
                                              </span>
                                            )}
                                          </div>
                                          {acc.name && <p className="text-xs text-gray-500 truncate">{acc.email}</p>}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </PopoverContent>
                              </Popover>
                              <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1"><Info className="w-[11px] h-[11px]" />{t('calendar.messages.will_generate_link_teams', 'Meeting invitations will be sent from the selected connected account.')}</p>
                            </div>
                          ) : (
                            <div className="flex gap-3 flex-wrap">
                              <div className="text-sm text-gray-500 border border-dashed rounded-md px-3 py-2 bg-gray-50">
                                {t('calendar.errors.no_outlook_accounts', 'No Outlook accounts connected.')}
                              </div>
                              <Button variant='default' className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white rounded-md "
                                onClick={() => navigate({ to: `/${identifier}/integrations`, search: { highlight: 'teams' } })}
                              >
                                {t("software_integration.connect")} {t("integrations.teams.name")}
                              </Button>
                            </div>
                          )}
                        </div>
                      )) : selectedPlatform === 'zoom' ? (
                        isLoadingZoomAccounts ? (
                          <SelectSkeleton />
                        ) : (
                          <div className="w-full">
                            {zoomAccounts.length > 0 ? (
                              <div className="relative w-full">
                                <Popover open={isZoomAccountDropdownOpen} onOpenChange={setIsZoomAccountDropdownOpen}>
                                  <PopoverTrigger asChild>
                                    <div className="flex items-center justify-between w-full border border-gray-300 rounded-md bg-white px-3 py-2 cursor-pointer hover:bg-gray-50 h-10">
                                      {(() => {
                                        const selectedAcc = zoomAccounts.find(a => a.id.toString() === selectedZoomAccountId);
                                        if (selectedAcc) {
                                          return (
                                            <div className="flex items-center gap-2">
                                              <div className={`w-5 h-5 rounded-[4px] flex items-center justify-center text-[10px] text-white ${generateColor(selectedAcc.email)}`}>
                                                {(selectedAcc.name || selectedAcc.email).charAt(0).toUpperCase()}
                                              </div>
                                              <img src={ZoomIconScheduleIcon} className="w-3.5 h-3.5" />
                                              <span className="text-sm text-gray-900 truncate">
                                                {selectedAcc.email}
                                              </span>
                                            </div>
                                          )
                                        }
                                        return <span className="text-sm text-gray-500">{t('calendar.select_zoom_account', 'Select Zoom Account')}</span>
                                      })()}
                                    </div>
                                  </PopoverTrigger>
                                  <PopoverContent align="start" className="w-[300px] p-0 rounded-xl" sideOffset={8}>
                                    <div className="p-3 border-b">
                                      <p className="text-xs font-semibold text-gray-500 uppercase">{t('software_integration.gmail_outlook.connected_accounts')}</p>
                                    </div>
                                    <div className="max-h-[200px] overflow-y-auto">
                                      {zoomAccounts.map(acc => (
                                        <div
                                          key={acc.id}
                                          className={`flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-gray-50 ${selectedZoomAccountId === acc.id.toString() ? 'bg-blue-50' : ''}`}
                                          onClick={() => {
                                            setSelectedZoomAccountId(acc.id.toString())
                                            setIsZoomAccountDropdownOpen(false)
                                          }}
                                        >
                                          <div className={`w-8 h-8 rounded-full flex shrink-0 items-center justify-center text-xs text-white ${generateColor(acc.email)}`}>
                                            {(acc.name || acc.email).charAt(0).toUpperCase()}
                                          </div>
                                          <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                              <p className="text-sm font-medium text-gray-900 truncate">{acc.name || acc.email}</p>
                                              {acc.is_default && (
                                                <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-1 rounded-full font-medium leading-none">
                                                  Default
                                                </span>
                                              )}
                                            </div>
                                            {acc.name && <p className="text-xs text-gray-500 truncate">{acc.email}</p>}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </PopoverContent>
                                </Popover>
                                <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1"><Info className="w-[11px] h-[11px]" />{t('calendar.messages.will_generate_link_zoom', 'Meeting invitations will be sent from the selected connected account.')}</p>
                              </div>
                            ) : (
                              <div className="text-sm text-gray-500 border border-dashed rounded-md px-3 py-2 bg-gray-50">
                                {t('calendar.errors.no_zoom_accounts', 'No Zoom accounts connected.')}
                              </div>
                            )}
                          </div>
                        )) : (
                    <div className="min-w-0 w-full">
                      <div className="flex items-center gap-2">
                        <div className="rounded px-2 py-2 bg-white border border-gray-300 flex items-center gap-2 w-full min-w-0">
                          <img src={selectedPlatform === 'teams' ? TeamsIcon : selectedPlatform === 'zoom' ? ZoomIconScheduleIcon : selectedPlatform === 'slack' ? SlackIcon : MeetingLinkVideoIcon} className="w-5 h-4" />
                          <Input
                            placeholder={t("calendar.enter_meeting_link")}
                            value={meetingLink}
                            onChange={handleLinkChange}
                            className="border-0 p-0 h-auto focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none"
                          />
                        </div>
                      </div>
                      {errors.meetingUrl &&
                        <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                          <AlertCircle className='h-4 w-4' />
                          {errors.meetingUrl}
                        </p>
                      }
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Address for In Person */}
            {locationType === 'In Person' && appointmentSource !== "Task Creation" && (
              <div className="flex flex-col items-start md:grid grid-cols-[160px_1fr] gap-1 md:gap-4 md:mb-4 mb-3">
                <div className="flex items-center gap-2 pt-0">
                  <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                    <Map className="w-3 h-3 text-muted-foreground" />
                  </div>
                  <label className="text-sm font-medium">{t('calendar.address')}</label>
                </div>
                <div className="min-w-0 w-full">
                  <div className="flex items-center gap-2">
                    <div className="rounded px-2 py-2 bg-white border border-gray-300 flex items-center gap-2 w-full min-w-0">
                      {/* <MapPin className="w-4 h-4 text-muted-foreground flex-shrink-0" /> */}
                      <Input
                        placeholder={t('employee.enter_address')}
                        value={location}
                        onChange={(e: ChangeEvent<HTMLInputElement>) => setLocation(e.target.value)}
                        className="border-0 p-0 h-auto focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none"
                      />
                    </div>
                  </div>
                  {errors.person_address &&
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {errors.person_address}
                    </p>
                  }
                </div>
              </div>
            )}

            {/* Description */}
            <div className="flex flex-col items-start md:grid grid-cols-[160px_1fr] gap-1 md:gap-4 md:mb-4 mb-3">
              <div className="flex items-center gap-2 pt-0">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <NotebookText className="w-3 h-3 text-muted-foreground" />
                </div>
                <label className="text-sm font-medium">{t('calendar.description')}</label>
              </div>
              <div className="min-w-0 w-full">
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t('calendar.add_description')}
                  aria-disabled={!selectedCalendarId}
                  className="w-full max-h-[80px] min-h-[60px] overflow-y-auto rounded-md border p-2 text-sm resize-none focus:outline-none"
                />
                {errors.description &&
                  <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                    <AlertCircle className='h-4 w-4' />
                    {errors.description}
                  </p>
                }
              </div>
            </div>

            {/* Date and Time */}
            <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4 md:mb-4 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <img src={DateTimeIconScheduleIcon} className="w-3 h-3" alt="Close" />
                </div>
                <label className="text-sm font-medium">{t('calendar.date_time')} <span className="text-red-600">*</span></label>
              </div>
              <div className="space-y-2 min-w-0 w-full flex items-center gap-4 mt-1">
                <div className="text-sm text-muted-foreground flex mb-0">
                  {startDate && endDate ? (
                    <>
                      <Popover
                        open={popOpen}
                        onOpenChange={(open) => {
                          if (open) {
                            const s = new Date(startDate)
                            const dateYmd = formatDateToYMD(s)
                            setPopDate(dateYmd)
                          }
                          setPopOpen(open)
                        }}
                      >
                        <PopoverTrigger asChild>
                          <div className="underline text-blue-600 flex items-center gap-3 cursor-pointer">
                            <div className="flex items-center gap-1">
                              <span>
                                {startDate && !isNaN(new Date(startDate).getTime())
                                  ? format(new Date(startDate), "p, MMM d, y")
                                  : "--"}
                              </span>
                            </div>
                          </div>
                        </PopoverTrigger>

                        <PopoverContent side="right" align="start" className="w-[300px] p-3 rounded-lg">
                          <div className="space-y-3">
                            <div className="text-xs font-medium mb-[6px]">{t('calendar.select_date_time')}</div>
                            <div className="grid grid-cols-1 gap-3">
                              <MiniCalendar
                                currentDate={currentDate}
                                setCurrentDate={setCurrentDate}
                                onDateChange={(ymd) => {
                                  // Compare UTC vs Local parsing
                                  console.log("➡️ new Date(ymd):", new Date(ymd));
                                  console.log("➡️ Local conversion:",
                                    (() => {
                                      const [y, m, d] = ymd.split("-").map(Number);
                                      return new Date(y, m - 1, d);
                                    })()
                                  );
                                  setPopDate(ymd);
                                  const [year, month, day] = ymd.split("-").map(Number)
                                  const selectedDate = new Date(year, month - 1, day)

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
                                }}
                              />

                              {/* Timezone */}
                              <div className="flex flex-col gap-1">
                                <div className="min-w-0">
                                  <TimezoneSearch
                                    value={popTimezone}
                                    onValueChange={(value) => {
                                      setPopTimezone(value)
                                    }}
                                    errorMessage={errors.timezone}
                                    required
                                    showLabel={false}
                                  />
                                </div>
                              </div>

                              {/* Start / End Time with static dropdown */}
                              <div className="grid grid-cols-2 gap-3">
                                {/* Start Time */}
                                <div>
                                  <label className="text-xs font-medium block mb-1">
                                    {t('calendar.start_time')} <span className="text-red-600">*</span>
                                  </label>
                                  <Select
                                    value={popSelectedStartTime}
                                    onValueChange={(val) => {
                                      // 1) Update start time label
                                      setPopSelectedStartTime(val);

                                      // 2) Calculate new start Date using the chosen label
                                      const baseStart = new Date(startDate || new Date());
                                      const newStart = setTimeOnDate(baseStart, val);
                                      setStartDate(toLocalInput(newStart));

                                      // 3) Auto-set end = start + 30 minutes
                                      const autoEnd = new Date(newStart.getTime() + 30 * 60000);
                                      setEndDate(toLocalInput(autoEnd));

                                      // 4) Patch end time dropdown label to match STATIC_TIMES format
                                      const endLabel = autoEnd.toLocaleTimeString("en-US", {
                                        hour: "numeric",
                                        minute: "2-digit",
                                        hour12: true,
                                      });
                                      setPopSelectedEndTime(endLabel);
                                    }}
                                  >
                                    <SelectTrigger className="h-10 w-full [&>svg]:!text-black [&>svg]:opacity-100">
                                      <SelectValue placeholder={t('calendar.select_start_time')} />
                                    </SelectTrigger>
                                    <SelectContent className="z-[1051] h-80">
                                      {STATIC_TIMES.map((t, idx) => (
                                        <SelectItem key={idx} value={t}>
                                          {t}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>

                                {/* End Time */}
                                <div>
                                  <label className="text-xs font-medium block mb-1">
                                    {t('calendar.end_time')} <span className="text-red-600">*</span>
                                  </label>
                                  <Select
                                    value={popSelectedEndTime}
                                    onValueChange={(val) => {
                                      setPopSelectedEndTime(val);

                                      const base = new Date(endDate || new Date());
                                      const newEnd = setTimeOnDate(base, val);
                                      setEndDate(toLocalInput(newEnd));
                                    }}
                                  >
                                    <SelectTrigger className="h-10 w-full [&>svg]:!text-black [&>svg]:opacity-100">
                                      <SelectValue placeholder={t('calendar.select_end_time')} />
                                    </SelectTrigger>
                                    <SelectContent className="z-[1051] h-80">
                                      {getEndTimes(popSelectedStartTime).map((t, idx) => (
                                        <SelectItem key={idx} value={t}>
                                          {t}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                            </div>
                            <div className="flex justify-end gap-2">
                              <Button variant="outline" size="sm" onClick={() => setPopOpen(false)}>
                                {t('common.discard')}
                              </Button>
                              <Button size="sm" onClick={() => setPopOpen(false)}>
                                {t('common.save')}
                              </Button>
                            </div>
                          </div>
                        </PopoverContent>
                      </Popover>
                      <span className="text-muted-foreground pl-3">{t('common.to')}</span>
                      <div
                        className="inline-block underline ml-3 text-blue-600 cursor-pointer"
                        onClick={() => {
                          const s = new Date(startDate)
                          const dateYmd = formatDateToYMD(s)
                          setPopDate(dateYmd)
                          setPopOpen(true)
                        }}
                      >
                        <div className="flex items-center gap-1">
                          <span>
                            {endDate && !isNaN(new Date(endDate).getTime())
                              ? format(new Date(endDate), "p, MMM d, y")
                              : "--"}
                          </span>
                        </div>
                      </div>
                    </>
                  ) : null}
                </div>

                {/* <div className="">
                  <div className="min-w-0 w-full">
                    <div className="flex items-center justify-left">
                      <ColorPickerPopover
                        colors={colors}
                        value={selectedColor}
                        onChange={(c) => setSelectedColor(c)}
                      />
                    </div>
                  </div>
                </div> */}
                {errors.date &&
                  <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                    <AlertCircle className='h-4 w-4' />
                    {errors.date}
                  </p>
                }
              </div>
            </div>

            {/* Calendar selector */}
            {/* <div className="flex flex-col items-start md:items-center md:grid grid-cols-[20px_1fr] gap-1 md:gap-4">
              <div className="flex items-center gap-2">
                <img src={CalendarIcon} className="w-[17px] h-[17px]" alt="Close" />
              </div>
              <div className="min-w-0 w-full">
                <Select
                  value={selectedCalendarId}
                  onValueChange={(v) => {
                    setSelectedCalendarId(v)
                  }}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue placeholder="Select calendar" />
                  </SelectTrigger>
                  <SelectContent>
                    {calendars.map((c) => (
                      <SelectItem key={c.id} value={c.id?.toString?.() || c.id} className="cursor-pointer">{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.calendarId && <p className="text-xs text-red-600 mt-1">{errors.calendarId}</p>}
              </div>
            </div> */}

            {/* Reminder Time */}
            <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4 md:mb-4 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <Timer className="w-3 h-3 text-muted-foreground" />
                </div>
                <label className="text-sm font-medium">{t('calendar.reminder')} <span className="text-red-600">*</span></label>
              </div>
              <div className="min-w-0 w-full">
                <Select
                  value={reminderTime.toString()}
                  onValueChange={(v) => setReminderTime(parseInt(v, 10))}>
                  <SelectTrigger className="h-10 w-full border-gray-300 [&>svg]:!text-black [&>svg]:opacity-100">
                    <SelectValue placeholder="Select Reminder Time" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem className="cursor-pointer" value="0">{t('calendar.at_time_of_event')}</SelectItem>
                    <SelectItem className="cursor-pointer" value="5">{t('calendar.five_minutes_before')}</SelectItem>
                    <SelectItem className="cursor-pointer" value="10">{t('calendar.ten_minutes_before')}</SelectItem>
                    <SelectItem className="cursor-pointer" value="15">{t('calendar.fifteen_minutes_before')}</SelectItem>
                    <SelectItem className="cursor-pointer" value="30">{t('calendar.thirty_minutes_before')}</SelectItem>
                    <SelectItem className="cursor-pointer" value="60">{t('calendar.one_hour_before')}</SelectItem>
                    <SelectItem className="cursor-pointer" value="120">{t('calendar.two_hours_before')}</SelectItem>
                    <SelectItem className="cursor-pointer" value="1440">{t('calendar.one_day_before')}</SelectItem>
                    <SelectItem className="cursor-pointer" value="2880">{t('calendar.two_days_before')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Color Picker */}
            <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4 md:mb-4 mb-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <img src={ColorIconSvg} className="w-3 h-3" alt="Close" />
                </div>
                <label className="text-sm font-medium">{t('calendar.color')}</label>
              </div>
              <div className="min-w-0 w-full md:mt-0 mt-2">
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
          <div className="flex justify-end gap-3 p-5">
            <Button
              variant="outline"
              onClick={() => {
                clearForm()
                onClose()
              }}
              type="button"
            >
              {t('calendar.cancel')}
            </Button>

            {/* Main Action Button */}
            <Button onClick={handleSave} disabled={isSaving} type="button">
              {(isSaving) && <Loader2 className="h-4 w-4 animate-spin mr-2" />}

              {isSaving
                ? isEditMode
                  ? t('common.updating', 'Updating...')
                  : t('common.saving', 'Saving...')
                : isEditMode
                  ? t('common.update', 'Update')
                  : t('common.save', 'Save')}
            </Button>
          </div>
        </div>
      </DialogContent>

      <AlertDialog open={detachDialogOpen} onOpenChange={setDetachDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("calendar.confirm_detach_title", "Detach Meeting?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("calendar.confirm_detach_description", "Changing the platform will remove the existing meeting link. Are you sure?")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDetaching}>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); confirmDetach(); }} disabled={isDetaching} className="bg-red-600 hover:bg-red-700">
              {isDetaching ? <Loader2 className="h-4 w-4 animate-spin" /> : t("common.continue")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog >
  )
} 
