import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useEffect, useRef, useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import calendar from "@/assets/appointmentSelectCalendar.svg"
import { TextEditorToolbar } from "@/components/commonTextEditorToolbar/RichTextEditor";
import { addNotes, addTask, sendMail } from "@/api/contact";
import { toast } from '@/lib/toast-utils'
import { Loader2, LoaderCircle } from "lucide-react";
import { useSearch } from "@tanstack/react-router";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { SingleEmailSelect } from "@/features/contacts/ClientDetail/common/CreationModel";
import AiAssistanceButton from "@/components/commonAiAssistance/AiAssistanceButton";
import { useDebounce } from "@/features/media-storage/hooks/useDebounce";
import { useListTeamMembers } from "@/features/calendar/hooks/useListTeamMember";
import { format } from "date-fns";
import { getEmployeesDefaultCalendar, getUserLocation } from "@/api/Employee";
import { getAppointmentAvailability } from "@/features/calendar/api/get-calendar-availability";
import { SearchableSelect } from "@/components/ui/searchable-dropdown";
import { cn } from "@/lib/utils";


const NotesModel = ({ contact_id, refreshData, opportunityId }: { contact_id: number, refreshData: () => void, opportunityId: number }) => {
    const textRef = useRef<HTMLDivElement | null>(null)
    const [loading, setLoading] = useState(false)
    const [bodyText, setBodyText] = useState("")
    const [attachedFileData, setAttachedFileData] = useState([])
    const handleAddNote = async () => {
        const note = textRef.current?.textContent || ''
        setLoading(true)

        try {
            const formData = new FormData()
            formData.append('note', note)
            formData.append('contact_id', contact_id.toString())
            formData.append('opportunity_id', opportunityId.toString())
            if (attachedFileData?.length) {
                attachedFileData.forEach((file: any) => {
                    formData.append("attachments[]", file);
                });
            }
            await addNotes({ contact_id, note, opportunity_id: opportunityId })
            toast.success('Note added successfully', { duration: 3000 })
            if (textRef.current) {
                textRef.current.textContent = "";
                setAttachedFileData([])
            }
            refreshData();
        } catch (error) {
            toast.error('Failed to add note', { duration: 3000 })
            console.log(error)
        } finally {
            setLoading(false)
        }
    }
    return (
        <div className="p-4 flex flex-col gap-4">
            <p className="font-semibold text-sm rounded-lg translate-y-4">Note</p>
            <div className="border border-[#CBD5E1] rounded-md p-2">
                <div
                    ref={textRef}
                    onInput={(e: React.FormEvent<HTMLDivElement>) =>
                        setBodyText(e.currentTarget.textContent || "")
                    }
                    contentEditable
                    className="empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground empty:before:pointer-events-none min-h-[300px] max-h-[400px] overflow-y-auto overflow-x-auto whitespace-pre-wrap break-words border rounded-md p-2"
                    suppressContentEditableWarning
                    data-placeholder="Enter your note here..."
                >
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                    {attachedFileData.map((file: any, index: any) => (
                        <div
                            key={index}
                            className="flex items-center gap-2 bg-gray-100 border rounded-md px-3 py-1 text-sm shadow-sm"
                        >
                            <span className="truncate max-w-[150px]">{file.name}</span>
                            <span className="text-gray-500 text-xs">
                                ({Math.round(file.size / 1024)} KB)
                            </span>
                            <button
                                onClick={() =>
                                    setAttachedFileData((prev) => prev.filter((_, i) => i !== index))
                                }
                                className="ml-1 text-gray-500 hover:text-red-500"
                            >
                                ✕
                            </button>
                        </div>
                    ))}
                </div>

                <TextEditorToolbar targetRef={textRef} setFile={setAttachedFileData} />
            </div>
            <div className="flex justify-end gap-3">
                <AiAssistanceButton body={bodyText} setBodyText={setBodyText} className="" textRef={textRef} />
                <Button className="bg-[#5D5BD4] text-white flex items-center gap-2 px-8" disabled={loading || !bodyText} onClick={handleAddNote}>
                    {loading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Adding...
                        </>
                    ) : (
                        'Add Note'
                    )}
                </Button>
            </div>
        </div>
    )
}

type TaskModelProps = {
    contact_id: number;
    profileData?: any;
    refreshData: () => void;
    opportunityId: any;
};

const fetchDefaultCalendar = async (taskReq: any) => {
    try {
        return await getEmployeesDefaultCalendar(taskReq.assigned_to)
    }
    catch (error) {
        console.log(error)
    }
}

const TaskModel = ({ contact_id, refreshData, opportunityId }: TaskModelProps) => {
    const textRef = useRef<HTMLDivElement | null>(null);
    const [taskReq, setTaskReq] = useState({ title: '', description: '', start_date: '', due_date: '', assigned_to: '', due_time: '', calendarId: '', slot: { start_time: '', end_time: '' }, timezone: '', status: 'open' })
    const [loading, setLoading] = useState(false)
    const [dueCalendarOpen, dueCalendarSetOpen] = useState(false)
    const [startCalendarOpen, startCalendarSetOpen] = useState(false)
    const [bodyText, setBodyText] = useState("")
    const [attachedFileData, setAttachedFileData] = useState([])
    const [teamMemberSearch, setTeamMemberSearch] = useState('')
    const [dueDate, setDueDate] = useState<string | any>('')
    const [slots, setSlots] = useState([])
    const [slotLoading, setSlotLoading] = useState(false)
    const debouncedSearchValue = useDebounce(teamMemberSearch, 500)
    const { data: teamMembersResponse, isLoading: teamMemberLoading } =
        useListTeamMembers({
            q: debouncedSearchValue,
            limit: 10,
        })
    const inputClass =
        'mt-1 w-full rounded-md border focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]'
    const isCalendarSelected = !!taskReq.calendarId

    const handleAddTask = async () => {
        if (!taskReq.title || taskReq.title.trim() === '') {
            toast.error('Please enter title', { duration: 3000 })
            return
        }
        if (!textRef.current) {
            toast.error('Please enter description', { duration: 3000 })
            return

        }
        const note = textRef.current?.textContent || ''
        setLoading(true)
        // if (taskReq.start_date && taskReq.due_date) {
        //     if (new Date(taskReq.start_date) > new Date(taskReq.due_date)) {
        //         toast.error("Start date cannot be later than Due date", { duration: 3000 })
        //         setLoading(false)
        //         return
        //     }
        //     if (new Date(taskReq.start_date) < new Date()) {
        //         toast.error("Start date cannot be earlier than current date", { duration: 3000 })
        //         setLoading(false)
        //         return
        //     }
        // } else if (taskReq.start_date.length === 0 || taskReq.due_date.length === 0) {
        //     toast.error("Please select start date and due date", { duration: 3000 })
        //     setLoading(false)
        //     return
        // }
        try {
            const formData = new FormData()
            formData.append('title', taskReq.title)
            formData.append('contact_id', contact_id.toString())
            formData.append('opportunity_id', opportunityId.toString())
            formData.append('description', note)
            if (taskReq.start_date.length > 0) formData.append('start_date', taskReq.start_date)
            if (taskReq.due_date.length > 0) formData.append('due_date', taskReq.due_date)
            if (attachedFileData?.length) {
                attachedFileData.forEach((file: any) => {
                    formData.append("attachments[]", file);
                })
            }
            if (taskReq.due_time.length > 0) formData.append('due_time', taskReq.due_time)
            if (taskReq.assigned_to.length > 0) formData.append('assigned_to', taskReq.assigned_to)
            if (taskReq.slot.start_time.length > 0) {
                const time = taskReq.due_date + " " + taskReq.slot.start_time;
                formData.append('appointment_start_time', time.replace(/\s?(AM|PM)$/i, ""))
            }
            if (taskReq.slot.end_time.length > 0) {
                const time = taskReq.due_date + " " + taskReq.slot.end_time;
                formData.append('appointment_start_time', time.replace(/\s?(AM|PM)$/i, ""))
            }
            if (taskReq.timezone.length > 0) formData.append('timezone', taskReq.timezone)
            if (taskReq.status.length > 0) formData.append('status', taskReq.status)

            await addTask(formData)
            toast.success('Task added successfully', { duration: 3000 })
            if (textRef.current) {
                textRef.current.textContent = "";
                taskReq.title = ''
                taskReq.description = ''
                taskReq.start_date = ''
                taskReq.due_date = ''
                taskReq.due_time = ''
                taskReq.assigned_to = ''
                taskReq.calendarId = ''
                taskReq.timezone = ''
                taskReq.status = ''
                taskReq.slot = { start_time: '', end_time: '' }
                setAttachedFileData([])
            }
            refreshData();
        } catch (error) {
            toast.error('Failed to add task', { duration: 3000 })
            console.log(error)
        } finally {
            setLoading(false)
        }
    }
    const today = new Date()
    today.setHours(0, 0, 0, 0)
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
            setTaskReq((prev) => ({ ...prev, due_date: formattedDate }))
            if (taskReq.calendarId !== '') {
                const availabilityRes = await getAppointmentAvailability(
                    taskReq.calendarId,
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
                    taskReq?.slot?.start_time?.trim()?.length === 0 &&
                    taskReq?.slot?.end_time?.trim()?.length === 0 &&
                    formattedSlots?.length > 0
                ) {
                    setTaskReq((p) => ({ ...p, slot: formattedSlots[0] }))
                }
            }
        } catch (err) {
            console.error(err)
        } finally {
            setSlotLoading(false)
        }
    }

    useEffect(() => {
        if (isCalendarSelected) {
            getUserLocation().then((res) => {
                setTaskReq((p) => ({
                    ...p,
                    timezone: res?.timezone?.name || '',
                }))
            })
        }
    }, [isCalendarSelected])

    useEffect(() => {
        if (dueDate) {
            const formattedDate = format(dueDate, 'yyyy-MM-dd')
            fetchSlots(formattedDate, taskReq.timezone)
        }
    }, [dueDate])

    useEffect(() => {
        if (taskReq.assigned_to) {
            const res = fetchDefaultCalendar(taskReq)
            res.then((res) => {
                setTaskReq((p) => ({ ...p, calendarId: res?.id }))
            }).catch((err) => console.log(err.response))
        }
    }, [taskReq.assigned_to])
    return (
        <div className="p-4 flex flex-col gap-4">
            <div className="flex items-center gap-4">
                {/* <div className="flex items-center gap-2">
                        <img src={profileIcon} alt="" className="h-4 w-4" />
                        <p className="font-semibold">Jerry Helfer</p>
                    </div> */}
                {/* <div className="flex items-center gap-2">
                    <img src={profileData.profileUrl || profileIcon} alt="profile picture" className="h-4 w-4 rounded-full object-cover" />
                    <p className="font-semibold">{profileData.name || ''}</p>
                </div> */}
                <div className="border-r-2 border-y-0 px-3 h-6 flex items-center">
                    <Popover open={startCalendarOpen} onOpenChange={startCalendarSetOpen}>
                        <PopoverTrigger asChild>
                            <div className="flex items-center gap-2">
                                <p className="text-xs text-gray-500">{taskReq.start_date ? taskReq.start_date : 'Start Date'}</p>
                                <img src={calendar} alt="" className="h-4 w-4 cursor-pointer" />
                            </div>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto overflow-hidden p-0" align="start">
                            <Calendar
                                mode="single"
                                selected={
                                    taskReq.start_date
                                        ? new Date(taskReq.start_date + "T00:00") // treat as local midnight
                                        : undefined
                                }
                                captionLayout="label"
                                onSelect={(date) => {
                                    startCalendarSetOpen(false)
                                    if (date) {
                                        // format as YYYY-MM-DD using local date
                                        // const year = date.getFullYear()
                                        // const month = String(date.getMonth() + 1).padStart(2, "0")
                                        // const day = String(date.getDate()).padStart(2, "0")
                                        setTaskReq({ ...taskReq, start_date: format(date, 'yyyy-MM-dd') })
                                    }
                                }}
                            />
                        </PopoverContent>
                    </Popover>
                </div>
                <Popover open={dueCalendarOpen} onOpenChange={dueCalendarSetOpen}>
                    <PopoverTrigger asChild>
                        <div className="flex items-center gap-2">
                            <p className="text-xs text-gray-500">{taskReq.due_date ? taskReq.due_date : 'Due Date'}</p>
                            <img src={calendar} alt="" className="h-4 w-4 cursor-pointer" />
                        </div>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto overflow-hidden p-0" align="start">
                        <Calendar
                            mode="single"
                            selected={
                                taskReq.due_date
                                    ? new Date(taskReq.due_date + "T00:00")
                                    : undefined
                            }
                            captionLayout="label"
                            onSelect={(date) => {
                                dueCalendarSetOpen(false)
                                if (date) {
                                    setDueDate(date)
                                    const year = date.getFullYear()
                                    const month = String(date.getMonth() + 1).padStart(2, "0")
                                    const day = String(date.getDate()).padStart(2, "0")
                                    setTaskReq({ ...taskReq, due_date: `${year}-${month}-${day}` })
                                }
                            }}
                            disabled={(date) => date < today}
                        />

                    </PopoverContent>
                </Popover>
            </div>
            <div>
                <p className="font-semibold text-sm rounded-lg">Assigned To <span className="text-red-500">*</span></p>
                <SearchableSelect
                    value={taskReq.assigned_to}
                    onValueChange={(value) =>
                        setTaskReq((prev) => ({ ...prev, assigned_to: value }))
                    }
                    placeholder='Select Employee...'
                    searchPlaceholder='Search employee...'
                    emptyMessage='No employees found.'
                    className={cn(
                        'w-full',
                    )}
                    onSearch={async (value) => {
                        setTeamMemberSearch(value)
                        return []
                    }}
                    searchResults={[
                        { label: "Unassigned", value: "unassigned" },
                        ...(teamMembersResponse?.data?.map((el) => ({
                            label: `${el.first_name ?? ""} ${el.last_name ?? ""}`,
                            value: el.id?.toString(),
                        })) ?? []),
                    ]}
                    isLoading={teamMemberLoading}
                    debounceMs={300}
                />
            </div>
            <div>
                <p className="font-semibold text-sm rounded-lg">Slots <span className="text-red-500">*</span></p>
                <Select
                    disabled={!isCalendarSelected}
                    value={
                        taskReq.slot
                            ? `${taskReq.slot.start_time}-${taskReq.slot.end_time}`
                            : ''
                    }
                    onValueChange={(val) => {
                        const selected = slots.find(
                            (s: any) => `${s.start_time}-${s.end_time}` === val
                        )
                        if (selected)
                            setTaskReq((p: any) => ({ ...p, slot: selected }))
                    }}
                >
                    <SelectTrigger className={inputClass}>
                        <SelectValue placeholder='Select Slot'>
                            {taskReq.slot
                                ? `${taskReq.slot.start_time} - ${taskReq.slot.end_time}`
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
            </div>
            <div>
                <p className="font-semibold text-sm rounded-lg">Title <span className="text-red-500">*</span></p>
                <Input placeholder="Enter Title..." value={taskReq.title} onChange={(e) => setTaskReq({ ...taskReq, title: e.target.value })} />
            </div>
            <div>
                <p className="font-semibold text-sm rounded-lg translate-y-4">Description <span className="text-red-500">*</span></p>
            </div>
            <div className="border border-[#CBD5E1] rounded-md p-2">
                <div
                    ref={textRef}
                    onInput={(e: React.FormEvent<HTMLDivElement>) =>
                        setBodyText(e.currentTarget.textContent || "")
                    }
                    contentEditable
                    className="empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground empty:before:pointer-events-none min-h-[300px] max-h-[400px] overflow-y-auto overflow-x-auto whitespace-pre-wrap break-words border rounded-md p-2"
                    suppressContentEditableWarning
                    data-placeholder="Enter Description"
                >
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                    {attachedFileData.map((file: any, index: any) => (
                        <div
                            key={index}
                            className="flex items-center gap-2 bg-gray-100 border rounded-md px-3 py-1 text-sm shadow-sm"
                        >
                            <span className="truncate max-w-[150px]">{file.name}</span>
                            <span className="text-gray-500 text-xs">
                                ({Math.round(file.size / 1024)} KB)
                            </span>
                            <button
                                onClick={() =>
                                    setAttachedFileData((prev) => prev.filter((_, i) => i !== index))
                                }
                                className="ml-1 text-gray-500 hover:text-red-500"
                            >
                                ✕
                            </button>
                        </div>
                    ))}
                </div>

                <TextEditorToolbar targetRef={textRef} setFile={setAttachedFileData} />
            </div>

            {/* Here add the toolbar section for editing text. */}
            <div className="">
                <div className="flex justify-end gap-3 mb-4">
                    <AiAssistanceButton body={bodyText} setBodyText={setBodyText} className="" textRef={textRef} />
                    <Button className="bg-[#5D5BD4] text-white flex items-center gap-2 px-8" disabled={loading} onClick={handleAddTask}>
                        {loading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Adding...
                            </>
                        ) : (
                            'Add Task'
                        )}
                    </Button>
                </div>
            </div>
        </div>
    )
}

function resetObj(prev: any) {
    return {
        contact_id: 0,
        to_email: prev?.to_email || "",  // preserve existing email if available
        cc: [],
        bcc: [],
        subject: "",
        body: "",
        attachments: []
    }
}
type RequestMailPayload = {
    contact_id: number,
    to_email: string,
    cc: any[],
    bcc: any[],
    subject: string,
    body: string,
    attachments: string[]
}
const EmailModel = ({ contact_id, refreshData, opportunityId, profileData }: { contact_id: number, refreshData: () => void, opportunityId: number, profileData: any }) => {
    const [loading, setLoading] = useState(false)
    const [ccToggle, setCcToggle] = useState(false);
    const [bccToggle, setBccToggle] = useState(false);
    const textRef = useRef<HTMLDivElement | null>(null);
    const [requestEmailObj, setRequestEmailObj] = useState<RequestMailPayload>({
        contact_id: 0,
        to_email: "",
        cc: [],
        bcc: [],
        subject: "",
        body: "",
        attachments: []
    });
    const [attachedFileData, setAttachedFileData] = useState([])
    const [bodyText, setBodyText] = useState("")
    // const setIsAnyThingChangedInContactDetails = useContactStore((state) => state.setIsAnyThingChangedInContactDetails)
    // const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)

    function isRequestEmailObjEmpty(obj: any) {
        return (
            (!obj.contact_id || obj.contact_id === 0) &&
            (!obj.to_email || obj.to_email.trim() === "") &&
            (!obj.subject || obj.subject.trim() === "") &&
            (!obj.body || obj.body.trim() === "")
        )
    }
    const cleanEmailObj = (obj: any) => {
        const cleaned = { ...obj }
        if (Array.isArray(cleaned.cc) && cleaned.cc.length === 0) {
            delete cleaned.cc
        }
        if (Array.isArray(cleaned.bcc) && cleaned.bcc.length === 0) {
            delete cleaned.bcc
        }
        if (Array.isArray(cleaned.attachments) && cleaned.attachments.length === 0) {
            delete cleaned.attachments
        }
        return cleaned
    }

    // const handleSentEmail = async () => {
    //     const isEmpty = isRequestEmailObjEmpty(requestEmailObj);
    //     if (isEmpty) {
    //         toast.error("Please fill all the fields", { duration: 3000 });
    //         return;
    //     }

    //     let cleanedEmailObj = {
    //         ...requestEmailObj,
    //         contact_id,
    //         opportunity_id: opportunityId,
    //         body: textRef.current?.innerHTML || "", // use innerHTML if you want rich text
    //         attachments: [...attachedFileData], // this is an array of File objects
    //     };

    //     // remove empty cc, bcc, etc.
    //     cleanedEmailObj = cleanEmailObj(cleanedEmailObj);

    //     // Prepare FormData
    //     const formData = new FormData();

    //     // Append normal fields
    //     formData.append("to_email", cleanedEmailObj.to_email);
    //     if (cleanedEmailObj?.cc && cleanedEmailObj?.cc.length) {
    //         cleanedEmailObj?.cc.forEach((item: any) => {
    //             formData.append("cc[]", item);
    //         });
    //     }
    //     if (cleanedEmailObj?.bcc && cleanedEmailObj?.bcc.length) {
    //         cleanedEmailObj?.bcc.forEach((item: any) => {
    //             formData.append("bcc[]", item);
    //         });
    //     }
    //     // if (cleanedEmailObj.cc) formData.append("cc[]", cleanedEmailObj?.cc);
    //     // if (cleanedEmailObj.bcc) formData.append("bcc[]", cleanedEmailObj?.bcc);
    //     formData.append("subject", cleanedEmailObj.subject);
    //     formData.append("body", cleanedEmailObj.body);
    //     formData.append("contact_id", String(cleanedEmailObj.contact_id));
    //     formData.append("opportunity_id", String(cleanedEmailObj.opportunity_id));

    //     // Append files (attachments[])
    //     if (cleanedEmailObj.attachments?.length) {
    //         cleanedEmailObj.attachments.forEach((file: any) => {
    //             formData.append("attachments[]", file);
    //         });
    //     }

    //     setLoading(true);
    //     try {
    //         await sendMail(formData);
    //         // setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails);
    //         toast.success("Email sent successfully", { duration: 3000 });
    //         setRequestEmailObj(prev => resetObj(prev))
    //         setAttachedFileData([]);
    //         if (textRef.current) {
    //             textRef.current.textContent = "";
    //         }
    //         refreshData();
    //     } catch (error) {
    //         toast.error("Failed to send email", { duration: 3000 });
    //         console.log(error);
    //     } finally {
    //         setLoading(false);
    //     }
    // };


    const handleSentEmail = async () => {
        const toEmail = requestEmailObj.to_email?.trim();
        const subject = requestEmailObj.subject?.trim();
        const body = bodyText?.trim();

        // Use isRequestEmailObjEmpty for full empty check
        if (isRequestEmailObjEmpty({ ...requestEmailObj, body: body })) {
            toast.error("Please fill all the fields", { duration: 3000 });
            return;
        }

        // Also validate individual required fields (optional, for better UX)
        if (!toEmail) {
            toast.error("Please enter recipient email", { duration: 3000 });
            return;
        }
        if (!subject) {
            toast.error("Please enter subject", { duration: 3000 });
            return;
        }
        if (!body) {
            toast.error("Please enter body text", { duration: 3000 });
            return;
        }

        // Build email object
        let emailObj = {
            ...requestEmailObj,
            cc: Array.isArray(requestEmailObj.cc)
                && requestEmailObj.cc[0]?.trim()?.split(','),
            bcc: Array.isArray(requestEmailObj.bcc)
                && requestEmailObj.bcc[0]?.trim()?.split(','),
            contact_id,
            opportunity_id: opportunityId,
            body: textRef.current?.innerHTML || "",
            attachments: [...attachedFileData],
        };

        // Clean empty cc, bcc, attachments
        emailObj = cleanEmailObj(emailObj);

        // Prepare FormData
        const formData = new FormData();
        formData.append("to_email", emailObj.to_email);
        if (emailObj.cc) emailObj.cc.forEach((c: string) => formData.append("cc[]", c.trim()));
        if (emailObj.bcc) emailObj.bcc.forEach((b: string) => formData.append("bcc[]", b.trim()));
        formData.append("subject", emailObj.subject);
        formData.append("body", emailObj.body);
        formData.append("contact_id", String(emailObj.contact_id));
        formData.append("opportunity_id", String(emailObj.opportunity_id));
        if (emailObj.attachments)
            emailObj.attachments.forEach((file: any) => formData.append("attachments[]", file));

        setLoading(true);
        try {
            await sendMail(formData);
            toast.success("Email sent successfully", { duration: 3000 });
            setRequestEmailObj(prev => resetObj(prev));
            setAttachedFileData([]);
            setBodyText("");
            if (textRef.current) textRef.current.textContent = "";
            refreshData();
        } catch (error) {
            toast.error("Failed to send email", { duration: 3000 });
            console.log(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (profileData?.toEmail) {
            setRequestEmailObj({ ...requestEmailObj, to_email: profileData.toEmail })
        }
    }, [profileData?.toEmail])


    return (
        <div className="p-4 flex flex-col gap-4">
            <p className="font-semibold text-sm bg-gray-100 p-2 rounded-lg">New Message</p>
            <div className="flex items-center gap-3 border-b-2 py-2">
                {/* <Input type="email" placeholder="To" className="border-2 rounded-none border-t-0 border-l-0 border-r-0 shadow-none focus:shadow-none focus:rounded-md focus:border-none text-semibold" value={requestEmailObj.to_email} onChange={(e) => setRequestEmailObj({ ...requestEmailObj, to_email: e.target.value })} disabled /> */}
                <SingleEmailSelect emails={profileData} requestEmailObj={requestEmailObj} setRequestEmailObj={setRequestEmailObj} />
                <div className="w-1/6 flex items-start justify-between">
                    <p className="text-muted-foreground cursor-pointer hover:text-gray-800" onClick={() => setCcToggle(!ccToggle)}>Cc</p>
                    <p className="text-muted-foreground cursor-pointer hover:text-gray-800" onClick={() => setBccToggle(!bccToggle)}>Bcc</p>
                </div>
            </div>
            {ccToggle && <Input type="email" placeholder="Cc" className="border-2 rounded-none border-t-0 border-l-0 border-r-0 shadow-none focus:shadow-none focus:rounded-md focus:border-none" value={requestEmailObj.cc} onChange={(e) => setRequestEmailObj({ ...requestEmailObj, cc: [e.target.value] })} />}
            {bccToggle && <Input type="email" placeholder="Bcc" className="border-2 rounded-none border-t-0 border-l-0 border-r-0 shadow-none focus:shadow-none focus:rounded-md focus:border-none" value={requestEmailObj.bcc} onChange={(e) => setRequestEmailObj({ ...requestEmailObj, bcc: [e.target.value] })} />}
            <Input placeholder="Subject" className="border-2 rounded-none border-t-0 border-l-0 border-r-0 shadow-none focus:shadow-none focus:rounded-md focus:border-none" value={requestEmailObj.subject} onChange={(e) => setRequestEmailObj({ ...requestEmailObj, subject: e.target.value })} />
            <div>
                <div
                    ref={textRef}
                    onInput={(e: React.FormEvent<HTMLDivElement>) =>
                        setBodyText(e.currentTarget.textContent || "")
                    }
                    contentEditable
                    className="empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground empty:before:pointer-events-none min-h-[300px] max-h-[400px] overflow-y-auto overflow-x-auto whitespace-pre-wrap break-words border rounded-md p-2"
                    suppressContentEditableWarning
                    data-placeholder="Body Text"
                >

                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                    {attachedFileData.map((file: any, index: any) => (
                        <div
                            key={index}
                            className="flex items-center gap-2 bg-gray-100 border rounded-md px-3 py-1 text-sm shadow-sm"
                        >
                            <span className="truncate max-w-[150px]">{file.name}</span>
                            <span className="text-gray-500 text-xs">
                                ({Math.round(file.size / 1024)} KB)
                            </span>
                            <button
                                onClick={() =>
                                    setAttachedFileData((prev) => prev.filter((_, i) => i !== index))
                                }
                                className="ml-1 text-gray-500 hover:text-red-500"
                            >
                                ✕
                            </button>
                        </div>
                    ))}
                </div>

                <TextEditorToolbar targetRef={textRef} setFile={setAttachedFileData} />
            </div>

            <div className="flex justify-end gap-3">
                <AiAssistanceButton body={bodyText} setBodyText={setBodyText} className="" textRef={textRef} />
                {/* <Button className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2 px-8" onClick={() => handleSentEmail()} disabled={loading}>
                    {loading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Sending...
                        </>
                    ) : (
                        'Send'
                    )}
                </Button> */}

                <Button
                    className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2 px-8"
                    onClick={handleSentEmail}
                    disabled={
                        loading ||
                        !requestEmailObj.to_email?.trim() ||
                        !requestEmailObj.subject?.trim() ||
                        !bodyText?.trim()
                    }
                >
                    {loading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Sending...
                        </>
                    ) : (
                        'Send'
                    )}
                </Button>
            </div>
        </div>
    )
}

const CreationModel = ({ mode, profileData, refreshData }: any) => {

    const { contact_id, id }: any = useSearch({ from: '/$identifier/_authenticated/opportunities/edit/opportunity' })
    return (
        <Card>
            {mode === "notes" && <NotesModel contact_id={contact_id} refreshData={refreshData} opportunityId={id} />}
            {mode === "tasks" && <TaskModel profileData={profileData} contact_id={contact_id} refreshData={refreshData} opportunityId={id} />}
            {mode === "email" && <EmailModel contact_id={contact_id} refreshData={refreshData} opportunityId={id} profileData={profileData} />}
        </Card>
    )
}

export default CreationModel