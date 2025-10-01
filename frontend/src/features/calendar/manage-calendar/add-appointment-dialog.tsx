"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon } from "lucide-react"
import { format } from "date-fns"
import { getAllCalendarsList } from "../api/get-calendar"
import { getContact } from "@/api/Opportunity"
import { FormattedContact, RawContact } from "@/types/contact"
import { transformContactData } from "@/features/contacts/components/ContactTable/table"
import { getEmployees } from "@/api/Employee"
import { getAllTime } from "@/api/businessProfile"
import { getAppointmentAvailability } from "../api/get-calendar-availability"
import { createAppointment } from "../api/create-appointment"
import { toast } from "sonner"
import { useQueryClient } from '@tanstack/react-query'


interface TeamMember {
    id: string
    username: string
    first_name: string
    last_name: string
}

interface Slot {
    id: string
    label: string
}

interface SearchableSelectProps {
    value: string;
    onChange: (val: string) => void;
    options: { id: string | number; name: string }[];
    placeholder?: string;
    inputClass?: string;
    isCalendarSelected?: boolean
}

const SearchableSelect: React.FC<SearchableSelectProps> = ({
    value,
    onChange,
    options,
    placeholder = "Select...",
    inputClass = "",
    isCalendarSelected
}) => {
    const [search, setSearch] = useState("");

    const filteredOptions = options.filter((o) =>
        o.name.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <Select value={value} onValueChange={onChange} disabled={!isCalendarSelected}>
            <SelectTrigger
                className={`${inputClass} ${value
                    ? "text-[var(--crm-btn-color)] border-[var(--crm-btn-color)]"
                    : "text-muted-foreground"
                    }`}
            >
                <SelectValue placeholder={placeholder} />
            </SelectTrigger>

            <SelectContent className="p-0 min-h-[200px]">
                {/* Sticky search input */}
                <div className="sticky top-0 z-10 bg-white p-2 border-b border-gray-200">
                    <Input
                        placeholder="Search..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onKeyDown={(e) => e.stopPropagation()} // Prevent Radix typeahead
                        autoFocus
                        className="w-full rounded-md border border-gray-300 px-2 py-1 text-sm focus:border-[var(--crm-btn-color)] focus:ring-0 focus-visible:border-[var(--crm-btn-color)] focus-visible:ring-0"
                    />
                </div>

                {/* Scrollable dropdown items */}
                <div className="max-h-[200px] overflow-y-auto">
                    {filteredOptions.length > 0 ? (
                        filteredOptions.map((o) => (
                            <SelectItem key={o.id} value={o.name}>
                                {o.name}
                            </SelectItem>
                        ))
                    ) : (
                        <p className="p-2 text-sm text-muted-foreground text-center w-full">
                            No data found
                        </p>
                    )}
                </div>
            </SelectContent>
        </Select>
    );
};

function createAppointmentPayload(formData: any) {
    if (!formData.slot?.calendar_timezone_time) {
        throw new Error("Slot with calendar_timezone_time is required");
    }

    // helper to remove AM/PM
    const removeMeridiem = (time: string) => {
        return time.replace(/\s?(AM|PM)$/i, "");
    };

    return {
        calendar_id: formData.calendarId,
        appointment_title: formData.title,
        team_member: formData.teamMember,
        contact_id: formData.contact,
        additional_info: formData.description,
        start_time: removeMeridiem(formData.slot.calendar_timezone_time.start),
        end_time: removeMeridiem(formData.slot.calendar_timezone_time.end),
    };
}


export function BookAppointmentDialog({
    open,
    onOpenChange,
}: {
    open: boolean
    onOpenChange: (val: boolean) => void
}) {
    const [contacts, setContacts] = useState<FormattedContact[]>([])
    const [calendars, setCalendars] = useState<any[]>([])
    const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
    const [slots, setSlots] = useState<Slot[]>([])
    const [timezone, setTimezone] = useState<any>([])
    const [loading, setLoading] = useState(false)
    const [errors, setErrors] = useState<any>({});
    const queryClient = useQueryClient()


    const [date, setDate] = useState<Date | undefined>()

    const [formData, setFormData] = useState({
        calendar: "",
        calendarId: "",
        title: "",
        description: "",
        teamMember: "",
        contact: "",
        timezone: "",
        slot: {
            start_time: "",
            end_time: "",
            calendar_timezone_time: {
                start: "",
                end: "",
            }
        },
        timezoneSearch: "",
    })

    const fetchInitialData = async () => {
        try {
            const contactsRes = await getContact()
            const data: FormattedContact[] = transformContactData(contactsRes as unknown as RawContact[]);
            setContacts(data)
            const calendarsRes: any = await getAllCalendarsList()
            setCalendars(calendarsRes.data)
            const teamMembersRes = await getEmployees()
            setTeamMembers(teamMembersRes)
            const timezoneRes = await getAllTime()
            setTimezone(timezoneRes)
        } catch (err) {
            console.error(err)
        }
    }

    useEffect(() => {
        fetchInitialData()
    }, [])

    function extractTime(datetime: string): string {
        // Split by space and take the last 2 parts (hour + AM/PM)
        const parts = datetime.split(" ");
        if (parts.length >= 2) {
            return parts.slice(1).join(" "); // returns "11:00 AM"
        }
        return datetime; // fallback: return original if format unexpected
    }

    const fetchSlots = async (formattedDate: string) => {
        try {
            setFormData((prev) => ({ ...prev, date: formattedDate }))
            const availabilityRes = await getAppointmentAvailability(formData.calendarId, formattedDate)
            const slots = availabilityRes?.slots
            const formattedSlots = slots?.map((slot: any) => ({
                ...slot,
                start_time: extractTime(slot.start_time),
                end_time: extractTime(slot.end_time),
            }))
            setSlots(formattedSlots)
        } catch (err) {
            console.error(err)
        }
    }

    useEffect(() => {
        if (date) {
            const formattedDate = format(date, "yyyy-MM-dd")
            fetchSlots(formattedDate)
        }
    }, [date])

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
        const newErrors: any = {};

        if (!formData.calendarId) newErrors.calendarId = "Please select a calendar";
        if (!formData.title) newErrors.title = "Appointment title is required";
        if (!formData.description) newErrors.description = "Description is required";
        if (!formData.teamMember) newErrors.teamMember = "Please select a team member";
        if (!formData.contact) newErrors.contact = "Please select a contact";
        if (!formData.timezone) newErrors.timezone = "Please select a timezone";
        if (!date) newErrors.date = "Please select a date";
        if (!formData.slot) newErrors.slot = "Please select a slot";

        setErrors(newErrors);

        // stop if errors exist
        if (Object.keys(newErrors).length > 0) {
            toast.error("Please fill all required fields", { duration: 3000 });
            return;
        }

        setLoading(true);
        const payload = createAppointmentPayload(formData);

        try {
            await createAppointment(payload);
            clearForm();
            onOpenChange(false);
            setSlots([]);
            queryClient.invalidateQueries({ queryKey: ['list-appointments'] })
            toast.success("Appointment created successfully", { duration: 3000 });
        } catch (err) {
            console.error(err);
            toast.error("Failed to create appointment", { duration: 3000 });
        } finally {
            setLoading(false);
        }
    };


    const clearForm = () => {
        setFormData({
            calendar: "",
            calendarId: "",
            title: "",
            description: "",
            teamMember: "",
            contact: "",
            timezone: "",
            slot: {
                start_time: "",
                end_time: "",
                calendar_timezone_time: {
                    start: "",
                    end: "",
                }
            },
            timezoneSearch: "",
        })
        setDate(undefined)
        setSlots([])
    }

    const inputClass =
        "mt-1 w-full rounded-md border focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]"
    const isCalendarSelected = !!formData.calendarId;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="min-w-[986px] rounded-2xl">
                <DialogHeader>
                    <DialogTitle className="text-xl font-semibold">Book Appointment</DialogTitle>
                </DialogHeader>

                {/* Calendar + Appointment Title */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                    <div>
                        <Label>Calendar</Label>
                        <Select
                            value={formData.calendarId}
                            onValueChange={(v) => setFormData((p) => ({ ...p, calendarId: v }))}
                        >
                            <SelectTrigger
                                className={`${inputClass} ${formData.calendar ? "text-[var(--crm-btn-color)] border-[var(--crm-btn-color)]" : "text-muted-foreground"
                                    }`}
                            >
                                <SelectValue placeholder="Select Calendar" />
                            </SelectTrigger>
                            <SelectContent>
                                {calendars.map((calendar) => (
                                    <SelectItem key={calendar.id} value={calendar.id}>
                                        {calendar.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {errors.calendarId && <p className="text-red-500 text-sm mt-1">{errors.calendarId}</p>}
                    </div>

                    <div>
                        <Label>Appointment Title</Label>
                        <Input
                            disabled={!isCalendarSelected}
                            placeholder="Enter Appointment Title"
                            className={`mt-1 w-full rounded-md border focus:border-[var(--crm-btn-color)] focus:ring-0 focus-visible:border-[var(--crm-btn-color)] focus-visible:ring-0 ${formData.title ? "text-[var(--crm-btn-color)] border-[var(--crm-btn-color)]" : "text-muted-foreground"
                                }`}
                            value={formData.title}
                            onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                        />
                        {errors.title && <p className="text-red-500 text-sm mt-1">{errors.title}</p>}
                    </div>
                </div>

                {/* Description */}
                <div className="mt-3">
                    <Label>Description</Label>
                    <Textarea
                        disabled={!isCalendarSelected}
                        placeholder="Enter Description"
                        className={`mt-1 w-full rounded-md border focus:border-[var(--crm-btn-color)] focus:ring-0 focus-visible:border-[var(--crm-btn-color)] focus-visible:ring-0 resize-none ${formData.description ? "text-[var(--crm-btn-color)] border-[var(--crm-btn-color)]" : "text-muted-foreground"
                            }`}
                        value={formData.description}
                        onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
                    />
                    {errors.description && <p className="text-red-500 text-sm mt-1">{errors.description}</p>}
                </div>

                {/* Team Member + Contact */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                    <div>
                        <Label>Team Member</Label>
                        <Select
                            disabled={!isCalendarSelected}
                            value={formData.teamMember}
                            onValueChange={(v) => setFormData((p) => ({ ...p, teamMember: v }))}
                        >
                            <SelectTrigger
                                className={`${inputClass} ${formData.teamMember ? "text-[var(--crm-btn-color)] border-[var(--crm-btn-color)]" : "text-muted-foreground"
                                    }`}
                            >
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
                        </Select>
                        {errors.teamMember && <p className="text-red-500 text-sm mt-1">{errors.teamMember}</p>}
                    </div>

                    <div>
                        <Label>Select Contact</Label>
                        <Select
                            disabled={!isCalendarSelected}
                            value={formData.contact}
                            onValueChange={(v) => setFormData((p) => ({ ...p, contact: v }))}
                        >
                            <SelectTrigger
                                className={`${inputClass} ${formData.contact ? "text-[var(--crm-btn-color)] border-[var(--crm-btn-color)]" : "text-muted-foreground"
                                    }`}
                            >
                                <SelectValue placeholder="Select Contact" />
                            </SelectTrigger>
                            <SelectContent>
                                {contacts.length > 0 ? (
                                    contacts.map((c: any) => (
                                        <SelectItem key={c.id} value={c.id}>
                                            {c.name}
                                        </SelectItem>
                                    ))
                                ) : (
                                    <p className="p-2 text-sm text-muted-foreground">No data found</p>
                                )}
                            </SelectContent>
                        </Select>
                        {errors.contact && <p className="text-red-500 text-sm mt-1">{errors.contact}</p>}
                    </div>
                </div>

                {/* Date & Time */}
                <div className="mt-5 border-t pt-4">
                    <p className="font-bold mb-5">Date & Time</p>

                    {/* <div className="flex gap-2 mb-3 border p-2 w-[235px] rounded-xl">
                        <Button variant="default" size="sm" className="h-[30px] w-[100px]">
                            Default
                        </Button>
                        <Button variant="outline" size="sm" className="h-[30px] w-[100px]">
                            Custom
                        </Button>
                    </div> */}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Timezone */}
                        <div>
                            <Label>Showing Slots in This Timezone</Label>
                            <SearchableSelect
                                isCalendarSelected={isCalendarSelected}
                                value={formData.timezone}
                                onChange={(v) => setFormData((p) => ({ ...p, timezone: v }))}
                                options={timezone}
                                placeholder="Select Timezone"
                                inputClass="mt-1 w-full rounded-md"
                            />
                            {errors.timezone && <p className="text-red-500 text-sm mt-1">{errors.timezone}</p>}
                        </div>

                        {/* Date Picker with ShadCN Calendar */}
                        <div>
                            <Label>Date</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        disabled={!isCalendarSelected}
                                        variant="outline"
                                        className={`w-full justify-start text-left font-normal mt-1 ${date
                                            ? "text-[var(--crm-btn-color)] border-[var(--crm-btn-color)]"
                                            : "text-muted-foreground border-gray-300"
                                            }`}
                                    >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {date ? format(date, "EEE, MMM do, yyyy") : <span>Pick a date</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="p-0">
                                    <Calendar
                                        mode="single"
                                        selected={date}
                                        onSelect={setDate}
                                        initialFocus
                                    />
                                </PopoverContent>
                            </Popover>
                            {errors.date && <p className="text-red-500 text-sm mt-1">{errors.date}</p>}
                        </div>

                        {/* Slot */}
                        <div>
                            <Label>Slot</Label>
                            {/* <Select
                            disabled={!isCalendarSelected}
                            value={formData.slot}
                            onValueChange={(v) => setFormData((p) => ({ ...p, slot: v }))}
                        >
                            <SelectTrigger
                                className={`${inputClass} ${formData.slot ? "text-[var(--crm-btn-color)] border-[var(--crm-btn-color)]" : "text-muted-foreground"
                                    }`}
                            >
                                <SelectValue placeholder="Select Slot" />
                            </SelectTrigger>
                            <SelectContent>
                                {slots.length > 0 ? (
                                    slots.map((s: any) => (
                                        <SelectItem key={s.start_time} value={{ ...s }}>
                                            {s.start_time} - {s.end_time}
                                        </SelectItem>
                                    ))
                                ) : (
                                    <p className="p-2 text-sm text-muted-foreground">No data found</p>
                                )}
                            </SelectContent>
                        </Select> */}
                            <Select
                                disabled={!isCalendarSelected}
                                value={formData.slot ? `${formData.slot.start_time}-${formData.slot.end_time}` : ""}
                                onValueChange={(val) => {
                                    const selected = slots.find(
                                        (s: any) => `${s.start_time}-${s.end_time}` === val
                                    );
                                    if (selected) {
                                        setFormData((p: any) => ({ ...p, slot: selected })); // store full object
                                    }
                                }}
                            >
                                <SelectTrigger
                                    className={`${inputClass} ${formData.slot
                                        ? "text-[var(--crm-btn-color)] border-[var(--crm-btn-color)]"
                                        : "text-muted-foreground"
                                        }`}
                                >
                                    <SelectValue
                                        placeholder="Select Slot"
                                    // custom rendering of selected slot
                                    >
                                        {formData.slot
                                            ? `${formData.slot.start_time} - ${formData.slot.end_time}`
                                            : "Select Slot"}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    {slots.length > 0 ? (
                                        slots.map((s: any) => (
                                            <SelectItem
                                                key={`${s.start_time}-${s.end_time}`}
                                                value={`${s.start_time}-${s.end_time}`}
                                            >
                                                {s.start_time} - {s.end_time}
                                            </SelectItem>
                                        ))
                                    ) : (
                                        <p className="p-2 text-sm text-muted-foreground text-center">No data found</p>
                                    )}
                                </SelectContent>
                            </Select>
                            {errors.slot && <p className="text-red-500 text-sm mt-1">{errors.slot}</p>}
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-3 mt-6">
                    <Button variant="outline" onClick={() => {
                        onOpenChange(false);
                        clearForm();
                    }}
                        className="h-[46px] w-[150px]">
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit} disabled={loading} className="h-[46px] w-[150px]">
                        {loading ? "Saving..." : "Add"}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    )
}
