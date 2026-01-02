import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import CalendarIcon from "@/assets/appointmentCalendar.svg"
import TimerIcon from "@/assets/timer.svg"
import { Calendar } from "@/components/ui/calendar"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { useState } from "react"
import { Input } from "@/components/ui/input"
import { useContactStore } from "@/stores/contactStore"
import { addAppointment } from "@/api/contact"
import { Loader2 } from "lucide-react"
import { toast } from '@/lib/toast-utils'
import { useQueryClient } from "@tanstack/react-query"
import { contactKeys } from "@/hooks/queries/useContactQueries"
import { useTranslation } from "react-i18next"

type Props = {
    open: boolean
    setOpen: React.Dispatch<React.SetStateAction<boolean>>
    contactId: number
}

const AddAppointment = ({ open, setOpen, contactId }: Props) => {
    const [loading, setLoading] = useState(false)
    const [calendarOpen, calendarSetOpen] = useState(false)
    const [date, setDate] = useState<Date | undefined>(undefined)
    const AddAppointmentObj = useContactStore((state) => state.addAppointment)
    const setAddAppointment = useContactStore((state) => state.setAddAppointment)
    const queryClient = useQueryClient()
    const { t } = useTranslation();

    const handleAddAppointmentRequest = async () => {
        const isValidAppointment =
            Object.keys(AddAppointmentObj).length > 0 && Object.values(AddAppointmentObj).every(
                (value) => value !== null && value !== undefined && value !== ""
            )

        if (isValidAppointment) {
            setLoading(true)
            try {
                const body = { ...AddAppointmentObj, contact_id: contactId, date: date?.toISOString().split("T")[0] }
                const response = await addAppointment(body)
                if (response) {
                    queryClient.invalidateQueries({ queryKey: contactKeys.detail(contactId) });
                    setAddAppointment({ contact_id: 0, title: "", description: "", location: "", meeting_link: "", date: new Date(), time: "" })
                    setDate(undefined)
                }
                setOpen(false)
                toast.success(t('contact.details.task_tab.appointment_add_success'), {
                    duration: 3000
                })
            } catch (error) {
                console.error("Failed to add appointment", error)
                toast.error(t('contact.details.task_tab.appointment_add_failed'), {
                    duration: 3000
                })
            } finally {
                setLoading(false)
            }
        } else {
            return;
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="sm:max-w-[525px]">
                <DialogHeader>
                    <DialogTitle>Add Appointment</DialogTitle>
                </DialogHeader>

                <div className="flex flex-col gap-4 items-center justify-around my-4">
                    <div className="flex gap-3 items-center justify-between">
                        <div className="flex flex-col gap-2">
                            <Label className="font-semibold">Title</Label>
                            <Input placeholder="Enter Title" className="w-[210px]" value={AddAppointmentObj.title} onChange={(e) => setAddAppointment({ ...AddAppointmentObj, title: e.target.value })} />
                        </div>
                        <div className="flex flex-col gap-2">
                            <Label className="font-semibold">Description</Label>
                            <Input placeholder="Enter Description" className="w-[210px]" onChange={(e) => setAddAppointment({ ...AddAppointmentObj, description: e.target.value })} />
                        </div>
                    </div>
                    <div className="flex gap-3 items-center justify-between">
                        <div className="flex flex-col gap-2">
                            <Label className="font-semibold">Location</Label>
                            <Select value={AddAppointmentObj.location} onValueChange={(e) => setAddAppointment({ ...AddAppointmentObj, location: e })}>
                                <SelectTrigger className="w-[210px]">
                                    <SelectValue placeholder="Select Location" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectGroup>
                                        <SelectLabel>Locations</SelectLabel>
                                        <SelectItem value="ONLINE">Online</SelectItem>
                                        <SelectItem value="OFFLINE">Offline</SelectItem>
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex flex-col gap-2">
                            <Label className="font-semibold">Meeting Link</Label>
                            <Input placeholder="Enter Meeting Link" className="w-[210px]" value={AddAppointmentObj.meeting_link} onChange={(e) => setAddAppointment({ ...AddAppointmentObj, meeting_link: e.target.value })} />
                        </div>
                    </div>
                    <div className="flex gap-3 items-center justify-between">
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="date" className="px-1">
                                Date
                            </Label>
                            <Popover open={calendarOpen} onOpenChange={calendarSetOpen}>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        id="date"
                                        className="min-w-[210px] justify-between font-normal"
                                    >
                                        {date ? date.toLocaleDateString() : "Select date"}
                                        <img src={CalendarIcon} alt="date" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto overflow-hidden p-0" align="start">
                                    <Calendar
                                        mode="single"
                                        selected={AddAppointmentObj.date}
                                        captionLayout="label"
                                        onSelect={(date) => {
                                            setDate(date)
                                            calendarSetOpen(false)
                                            setAddAppointment({ ...AddAppointmentObj, date })
                                        }}
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>
                        <div className="flex flex-col gap-2 relative">
                            <Label htmlFor="time-picker">Time (24-hour format)</Label>
                            <Input
                                type="time"
                                id="time-picker"
                                defaultValue="12:00"
                                className="bg-background appearance-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none min-w-[210px] text-base font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-gray-900"
                                value={AddAppointmentObj.time}
                                onChange={(e) => setAddAppointment({ ...AddAppointmentObj, time: e.target.value })}
                            />
                            <img src={TimerIcon} alt="" className="w-5 h-5 absolute bottom-2 right-3" />
                        </div>
                    </div>
                </div>

                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline" onClick={() => {
                            setAddAppointment({ contact_id: 0, title: "", description: "", location: "", meeting_link: "", date: undefined, time: "" })
                            setOpen(false)
                        }}>Cancel</Button>
                    </DialogClose>
                    <Button variant="default" onClick={() => {
                        handleAddAppointmentRequest()
                    }} disabled={loading} className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]">
                        {loading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Submiting...
                            </>
                        ) : (
                            'Submit'
                        )}
                    </Button>
                </DialogFooter>

            </DialogContent>
        </Dialog>
    )
}

export default AddAppointment