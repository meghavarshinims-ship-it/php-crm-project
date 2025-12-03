import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useEffect, useRef, useState } from "react";
import { TextEditorToolbar } from "@/components/commonTextEditorToolbar/RichTextEditor";
import { addNotes, addTask, sendMail } from "@/api/contact";
import { toast } from '@/lib/toast-utils'
import { Loader2 } from "lucide-react";
import { useSearch } from "@tanstack/react-router";
import { fetchDefaultCalendar, SingleEmailSelect, TaskDatePicker, TimePicker } from "@/features/contacts/ClientDetail/common/CreationModel";
import AiAssistanceButton from "@/components/commonAiAssistance/AiAssistanceButton";
import { getUserLocation } from "@/api/Employee";
import { useDebounce } from "@/features/media-storage/hooks/useDebounce";
import { useListTeamMembers } from "@/features/calendar/hooks/useListTeamMember";
import { SearchableSelect } from "@/components/ui/searchable-dropdown";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import axios from "axios";
import { format } from "date-fns";


const NotesModel = ({ contact_id, refreshData, opportunityId, noteId }: { contact_id: number, refreshData: () => void, opportunityId: number, noteId?: number }) => {
    const textRef = useRef<HTMLDivElement | null>(null)
    const [loading, setLoading] = useState(false)
    const [bodyText, setBodyText] = useState("")
    const [attachedFileData, setAttachedFileData] = useState([])
    const [removedFileData, setRemovedFileData] = useState<any>([]);
    const [fetching, setFetching] = useState(false);

    // 🔹 Load note data when editing
    useEffect(() => {
        if (noteId) {
            getNoteById(noteId);
        }
    }, [noteId]);

    useEffect(() => {
        if (noteId) {
            setFetching(true);
            getNoteById(noteId).finally(() => setFetching(false));
        }
    }, [noteId]);


    const getNoteById = async (id: number) => {
        try {
            const res = await axios.get(`/notes/${id}`);
            const noteData = res.data.data;

            if (textRef.current) {
                textRef.current.innerHTML = noteData.note;
            }
            setBodyText(noteData.note);
            setAttachedFileData(noteData.attachments);
        } catch (err) {
            toast.error("Failed to load note");
            console.log(err);
        }
    };

    const handleAddNote = async () => {
        const note = textRef.current?.innerHTML || ''
        setLoading(true)

        try {
            const formData = new FormData()
            formData.append('note', note)
            formData.append('contact_id', contact_id.toString())
            formData.append('opportunity_id', opportunityId.toString())
            if (attachedFileData?.length > 0) {
                attachedFileData.forEach((file: any) => {
                    formData.append("attachments[]", file);
                });
            }
            await addNotes(formData)
            toast.success('Note added successfully', { duration: 3000 })
            if (textRef.current) {
                textRef.current.innerHTML = "";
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

    const clearForm = () => {
        if (textRef.current) {
            textRef.current.innerHTML = "";
        }
        setBodyText("");
        setAttachedFileData([]);
    };

    // 🔹 Update
    const handleUpdateNote = async () => {
        const note = textRef.current?.innerHTML || "";
        setLoading(true);

        try {
            const normalizedContactId = Number(contact_id);
            if (!Number.isFinite(normalizedContactId)) {
                toast.error("Invalid contact ID", { duration: 3000 });
                setLoading(false);
                return;
            }
            const normalizedOpportunityId = Number(opportunityId);
            if (!Number.isFinite(normalizedOpportunityId)) {
                toast.error("Invalid opportunity ID", { duration: 3000 });
                setLoading(false);
                return;
            }

            const formData = new FormData();
            formData.append("note", note);
            formData.append("contact_id", normalizedContactId.toString());
            formData.append("opportunity_id", normalizedOpportunityId.toString());

            if (attachedFileData?.length > 0) {
                attachedFileData.forEach((file: any) => {
                    // Only append if it's actually a File or Blob
                    if (file instanceof File || file instanceof Blob) {
                        formData.append("attachments[]", file);
                    }
                });
            }

            if (removedFileData?.length > 0) {
                removedFileData.forEach((file: any) => {
                    formData.append("attachments_to_delete[]", file);
                });
            }


            await axios.post(`/notes/${noteId}`, formData);
            refreshData();
            toast.success("Note updated successfully", { duration: 3000 });

            clearForm();
        } catch (error) {
            toast.error("Failed to update note", { duration: 3000 });
        } finally {
            setLoading(false);
        }
    };

    if (fetching) {
        return (
            <div className="p-4 animate-pulse flex flex-col gap-4">
                <div className="h-5 w-32 bg-gray-200 rounded"></div>

                <div className="border border-[#CBD5E1] rounded-md p-3">
                    <div className="h-[250px] w-full bg-gray-200 rounded"></div>

                    <div className="mt-3 flex gap-2">
                        <div className="h-10 w-28 bg-gray-200 rounded"></div>
                        <div className="h-10 w-28 bg-gray-200 rounded"></div>
                    </div>
                </div>

                <div className="flex justify-end">
                    <div className="h-10 w-32 bg-gray-200 rounded"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="p-4 flex flex-col gap-3">
            <p className="font-semibold text-sm rounded-lg">Note</p>
            <div className="border border-[#CBD5E1] rounded-md p-2">
                <div
                    ref={textRef}
                    onInput={(e: React.FormEvent<HTMLDivElement>) =>
                        setBodyText(e.currentTarget.innerHTML || "")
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
                            {/* <span className="text-gray-500 text-xs">
                                ({Math.round(file.size / 1024)} KB)
                            </span> */}
                            <button
                                onClick={() => {
                                    setAttachedFileData((prev) => prev.filter((_, i) => i !== index))
                                    setRemovedFileData((prev: any) => [...prev, file.id])
                                }}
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
                <AiAssistanceButton body={bodyText} setBodyText={setBodyText} className="" textRef={textRef} label="Smart Assist" />
                <Button
                    className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2 px-8"
                    disabled={loading || !bodyText}
                    onClick={noteId ? handleUpdateNote : handleAddNote}
                >
                    {loading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            {noteId ? "Updating..." : "Adding..."}
                        </>
                    ) : (
                        noteId ? "Update Note" : "Add Note"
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
    editMode?: boolean;
    taskData?: any
    setEditMode: (v: boolean) => void
    setSelectedTask: (v: any) => void
    setShowCreationModel: (v: boolean) => void
}

// type Slot = {
//     start_time: string
//     end_time: string
// }

const TaskModel = ({ contact_id, refreshData, opportunityId, editMode, taskData, setEditMode, setSelectedTask, setShowCreationModel }: TaskModelProps) => {
    const textRef = useRef<HTMLDivElement | null>(null);
    const [taskReq, setTaskReq] = useState({
        title: '',
        description: '',
        start_date: '',
        due_date: '',
        assigned_to: '',
        calendarId: '',
        slot: { start_time: '', end_time: '' },
        timezone: '',
        status: 'todo',
        priority: 'medium'
    })
    const [loading, setLoading] = useState(false)
    const [bodyText, setBodyText] = useState("")
    const [attachedFileData, setAttachedFileData] = useState([])
    const [teamMemberSearch, setTeamMemberSearch] = useState('')
    const [removedFileData, setRemovedFileData] = useState<any>([]);
    // const [slots, setSlots] = useState<Slot[]>([])
    // const [slotLoading, setSlotLoading] = useState(false)

    const debouncedSearchValue = useDebounce(teamMemberSearch, 500)
    const { data: teamMembersResponse, isLoading: teamMemberLoading } =
        useListTeamMembers({
            q: debouncedSearchValue,
            limit: 10,
        })
    const [fetching, setFetching] = useState(false);

    const handleAddTask = async (editMode?: boolean) => {
        if (!taskReq.title || taskReq.title.trim() === '') {
            toast.error('Please enter title', { duration: 3000 })
            return
        }
        if (!textRef.current || textRef.current.textContent?.trim() === '') {
            toast.error('Please enter description', { duration: 3000 })
            return
        }
        if (!taskReq.due_date) {
            toast.error("Please select date", { duration: 3000 })
            return
        }
        if (!taskReq.assigned_to) {
            toast.error("Please assign to an employee", { duration: 3000 })
            return
        }
        if (!taskReq.slot.start_time) {
            toast.error("Please select start time", { duration: 3000 });
            return;
        }
        if (!taskReq.slot.end_time) {
            toast.error("Please select end time", { duration: 3000 });
            return;
        }

        // if (!taskReq.slot.start_time || !taskReq.slot.end_time) {
        //     toast.error("Please select time slot", { duration: 3000 })
        //     return
        // }
        const note = textRef.current?.textContent || ''
        setLoading(true)

        try {
            const formData = new FormData()

            // Convert date from MM-dd-yyyy to yyyy-MM-dd format for API
            const [month, day, year] = taskReq.due_date.split('/')
            const formattedDate = `${year}-${month}-${day}`
            formData.append('title', taskReq.title)
            formData.append('contact_id', contact_id.toString())
            formData.append('opportunity_id', opportunityId.toString())
            formData.append('description', note)
            formData.append('assigned_to', taskReq.assigned_to)
            formData.append('status', taskReq.status)
            formData.append('priority', taskReq.priority)
            // Set both start_date and due_date to the same date
            formData.append('start_date', formattedDate)
            formData.append('due_date', formattedDate)

            // Format appointment times properly (remove AM/PM and format as yyyy-MM-dd HH:mm)
            const formatTimeFor24Hour = (time12h: string) => {
                const [time, modifier] = time12h.split(' ')
                let [hours, minutes] = time.split(':')

                if (hours === '12') {
                    hours = modifier === 'AM' ? '00' : '12'
                } else if (modifier === 'PM') {
                    hours = String(parseInt(hours, 10) + 12)
                }

                return `${hours.padStart(2, '0')}:${minutes}`
            }

            const startTime24 = taskReq.slot.start_time.length > 0 ? formatTimeFor24Hour(taskReq.slot.start_time) : '00:00'
            const endTime24 = taskReq.slot.end_time.length > 0 ? formatTimeFor24Hour(taskReq.slot.end_time) : '00:00'

            formData.append('appointment_start_time', `${startTime24}`)
            formData.append('appointment_end_time', `${endTime24}`)

            if (taskReq.timezone) {
                formData.append('timezone', taskReq.timezone)
            }

            if (attachedFileData?.length > 0) {
                attachedFileData.forEach((file: any) => {
                    // Only append if it's actually a File or Blob
                    if (file instanceof File || file instanceof Blob) {
                        formData.append("attachments[]", file);
                    }
                });
            }
            if (removedFileData?.length > 0) {
                removedFileData.forEach((file: any) => {
                    formData.append("attachments_to_delete[]", file);
                });
            }
            if (taskReq.assigned_to.length > 0) formData.append('assigned_to', taskReq.assigned_to)
            if (taskReq.slot.start_time.length > 0) {
                const formattedStart = to24HourFormat(taskReq.due_date, taskReq.slot.start_time);
                const formattedEnd = to24HourFormat(taskReq.due_date, taskReq.slot.end_time);

                formData.append("appointment_start_time", formattedStart);
                formData.append("appointment_end_time", formattedEnd);
            }
            if (taskReq.slot.end_time.length > 0) {
                const formattedEnd = to24HourFormat(taskReq.due_date, taskReq.slot.end_time);
                formData.append('appointment_end_time', formattedEnd);
            }
            if (taskReq.timezone.length > 0) formData.append('timezone', taskReq.timezone)

            function to24HourFormat(date: any, time: any) {
                // Convert date MM/DD/YYYY → YYYY-MM-DD
                const [month, day, year] = date.split('/');
                const formattedDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;

                // Convert time with AM/PM to 24-hour using Date()
                const dt = new Date(`${formattedDate} ${time}`);
                const hours = dt.getHours().toString().padStart(2, '0');
                const minutes = dt.getMinutes().toString().padStart(2, '0');

                return `${formattedDate} ${hours}:${minutes}`; // final: Y-m-d H:i
            }
            if (editMode) {
                await axios.post(`/tasks/${taskData.id}`, formData)
                toast.success("Task updated successfully", { duration: 3000 })
                setEditMode(false)
                setSelectedTask(null)
                setShowCreationModel(false)
            } else {
                await addTask(formData)
                toast.success('Task added successfully', { duration: 3000 })
            }
            if (textRef.current) {
                textRef.current.textContent = "";
            }
            setTaskReq({
                title: '',
                description: '',
                start_date: '',
                due_date: '',
                assigned_to: '',
                calendarId: '',
                slot: { start_time: '', end_time: '' },
                timezone: '',
                status: 'open',
                priority: 'medium'
            })
            setAttachedFileData([])
            setBodyText('')
            // setSlots([])
            refreshData();
        } catch (error) {
            toast.error('Failed to add task', { duration: 3000 })
            console.log(error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        if (editMode) {
            setFetching(true);

            // Allow React to render the skeleton before filling form
            setTimeout(() => {
                if (taskData) {
                    // ---- your existing prefill logic ----
                    const formattedStart = taskData.start_date
                        ? format(new Date(taskData.start_date), "MM/dd/yyyy")
                        : "";

                    const formattedDue = taskData.due_date
                        ? format(new Date(taskData.due_date), "MM/dd/yyyy")
                        : "";

                    // const extractTime = (datetime?: string) => {
                    //     if (!datetime) return "";
                    //     return datetime.slice(11, 16);
                    // };

                    setTaskReq({
                        title: taskData.title ?? "",
                        description: taskData.description ?? "",
                        start_date: formattedStart,
                        due_date: formattedDue,
                        assigned_to: taskData.agent?.id ? String(taskData.agent.id) : "",
                        calendarId: taskData.calendar_id ?? "",
                        slot: {
                            start_time: taskData.start_time || '',
                            end_time: taskData.end_time || '',
                        },
                        timezone: taskData.timezone ?? "",
                        status: taskData.status ?? "",
                        priority: taskData.priority?.toLowerCase() ?? "",
                    });

                    if (textRef.current) {
                        textRef.current.innerHTML = taskData.description ?? "";
                    }

                    if (taskData.attachments.length > 0) {
                        setAttachedFileData(taskData.attachments);
                    }
                }

                setFetching(false);
            }, 0);
        }
    }, [editMode, taskData]);


    useEffect(() => {
        if (editMode && taskData) {

            // Convert backend ISO → MM/dd/yyyy
            const formattedStart = taskData.start_date
                ? format(new Date(taskData.start_date), "MM/dd/yyyy")
                : "";

            const formattedDue = taskData.due_date
                ? format(new Date(taskData.due_date), "MM/dd/yyyy")
                : "";

            // Convert time if backend returns HH:mm:ss or HH:mm
            // const extractTime = (datetime?: string) => {
            //     if (!datetime) return "";
            //     return datetime.slice(11, 16); // takes "HH:mm"
            // };

            setTaskReq({
                title: taskData.title ?? "",
                description: taskData.description ?? "",
                start_date: formattedStart,
                due_date: formattedDue,   // TaskDatePicker reads this
                assigned_to: taskData.agent?.id ? String(taskData.agent.id) : "",
                calendarId: taskData.calendar_id ?? "",

                slot: {
                    start_time: taskData.start_time || '',
                    end_time: taskData.end_time || '',
                },

                timezone: taskData.timezone ?? "",
                status: taskData.status ?? "",
                priority: taskData.priority?.toLowerCase() ?? "",
            });

            if (textRef.current) {
                textRef.current.innerHTML = taskData.description ?? "";
            }
            if (taskData.attachments.length > 0) {
                setAttachedFileData(taskData.attachments);
            }
        }
    }, [editMode, taskData]);

    // Fetch calendar when employee is assigned
    useEffect(() => {
        let isMounted = true

        const fetchCalendarAndTimezone = async () => {
            if (taskReq.assigned_to && taskReq.assigned_to !== 'unassigned') {
                try {
                    const calendar = await fetchDefaultCalendar(taskReq.assigned_to)

                    if (isMounted && calendar?.id) {
                        // Fetch timezone immediately after getting calendar
                        const locationRes = await getUserLocation()

                        if (isMounted) {
                            // Update both calendarId and timezone in a single setState
                            setTaskReq((prev) => ({
                                ...prev,
                                calendarId: calendar.id,
                                timezone: locationRes?.timezone?.name || ''
                            }))
                        }
                    }
                } catch (err) {
                    console.error('Failed to fetch calendar or timezone:', err)
                }
            } else {
                if (isMounted) {
                    setTaskReq((prev) => ({ ...prev, calendarId: '', timezone: '' }))
                    // setSlots([])
                }
            }
        }

        fetchCalendarAndTimezone()

        return () => {
            isMounted = false
        }
    }, [taskReq.assigned_to])

    if (fetching) {
        return (
            <div className="p-4 animate-pulse flex flex-col gap-4">

                <div className="h-5 w-40 bg-gray-200 rounded"></div>
                <div className="h-10 w-full bg-gray-200 rounded"></div>

                <div className="flex gap-2">
                    <div className="h-10 w-full bg-gray-200 rounded"></div>
                    <div className="h-10 w-full bg-gray-200 rounded"></div>
                </div>

                <div className="flex gap-2">
                    <div className="h-10 w-full bg-gray-200 rounded"></div>
                    <div className="h-10 w-full bg-gray-200 rounded"></div>
                </div>

                <div>
                    <div className="h-5 w-32 bg-gray-200 rounded mb-2"></div>
                    <div className="h-10 w-full bg-gray-200 rounded"></div>
                </div>

                <div className="h-[220px] w-full bg-gray-200 rounded"></div>

                <div className="flex justify-end">
                    <div className="h-10 w-32 bg-gray-200 rounded"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="p-4 flex flex-col gap-4">
            <div>
                <p className="mb-2 font-medium text-sm rounded-lg">Assigned To<span className="text-red-500">*</span></p>
                <SearchableSelect
                    value={taskReq.assigned_to}
                    onValueChange={(value) => {
                        setTaskReq((prev) => ({
                            ...prev,
                            assigned_to: value,
                            calendarId: '',
                            timezone: '',
                            slot: { start_time: '', end_time: '' }
                        }))
                        // setSlots([])
                    }}
                    placeholder='Select Employee...'
                    searchPlaceholder='Search employee...'
                    emptyMessage='No employees found.'
                    className={cn('w-full')}
                    onSearch={async (value) => {
                        setTeamMemberSearch(value)
                        return []
                    }}
                    searchResults={
                        teamMembersResponse?.data?.map((el) => ({
                            label: `${el.first_name ?? ""} ${el.last_name ?? ""}`.trim(),
                            value: el.id?.toString(),
                        })) ?? []
                    }
                    isLoading={teamMemberLoading}
                    debounceMs={300}
                />
            </div>
            <div className="flex items-center w-full gap-2">
                <TaskDatePicker taskReq={taskReq} setTaskReq={setTaskReq} />
                {/* Start Time */}
                <TimePicker
                    label="Start Time"
                    value={taskReq.slot.start_time}
                    onChange={(time) => {
                        const [h, m] = time.split(":").map(Number);
                        const start = new Date();
                        start.setHours(h, m);

                        // ⬅ auto add 30 minutes
                        // const end = new Date(start.getTime() + 30 * 60000);
                        // const endTime = taskReq.slot.end_time || `${end.getHours().toString().padStart(2, "0")}:${end.getMinutes().toString().padStart(2, "0")}:00`;
                        const endTime = taskReq.slot.end_time;
                        setTaskReq(prev => ({
                            ...prev,
                            slot: {
                                start_time: time,
                                end_time: endTime   // ⬅ autopatch 30 mins add
                            }
                        }))
                    }}
                />

                {/* End Time */}
                <TimePicker
                    label="End Time"
                    value={taskReq.slot.end_time}                   // <─ ADD
                    disabled={!taskReq.slot.start_time}                      // 🔥 disable until start time is chosen
                    // startTimeForValidation={taskReq.slot.start_time}         // 🔥 prevent selecting earlier time
                    onChange={(e) => {
                        setTaskReq((prev) => ({
                            ...prev,
                            slot: { ...prev.slot, end_time: e }
                        }))
                    }}
                />
            </div>
            {/* <div>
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
            </div> */}
            <div className="flex items-center w-full gap-2">
                {/* STATUS */}
                <div className="w-full">
                    <p className="mb-2 font-medium text-sm rounded-lg">Status</p>
                    <div className="w-full [&>button]:w-full [&_[data-slot=select-item]]:cursor-pointer">
                        <Select
                            value={taskReq.status}
                            onValueChange={(value) =>
                                setTaskReq((prev) => ({ ...prev, status: value }))
                            }
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="todo">To Do</SelectItem>
                                <SelectItem value="in_progress">In Progress</SelectItem>
                                <SelectItem value="done">Done</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* PRIORITY */}
                <div className="w-full">
                    <p className="mb-2 font-medium text-sm rounded-lg">Priority</p>
                    <div className="w-full [&>button]:w-full [&_[data-slot=select-item]]:cursor-pointer">
                        <Select
                            value={taskReq.priority}
                            onValueChange={(value) =>
                                setTaskReq((prev) => ({ ...prev, priority: value }))
                            }
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select Priority" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="low">Low</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="high">High</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>
            <div>
                <p className="mb-2 font-medium text-sm rounded-lg">Title<span className="text-red-500">*</span></p>
                <Input placeholder="Enter Title..." value={taskReq.title} onChange={(e) => setTaskReq({ ...taskReq, title: e.target.value })} />
            </div>
            <div>
                <p className="font-medium text-sm rounded-lg translate-y-1">Description<span className="text-red-500">*</span></p>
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
                            {/* <span className="text-gray-500 text-xs">
                                ({Math.round(file.size / 1024)} KB)
                            </span> */}
                            <button
                                onClick={() => {
                                    setAttachedFileData((prev) => prev.filter((_, i) => i !== index))
                                    setRemovedFileData((prev: any) => [...prev, file.id])
                                }}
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
                    <AiAssistanceButton body={bodyText} setBodyText={setBodyText} className="" textRef={textRef} label="Smart Assist" />
                    <Button className="bg-[#5D5BD4] text-white flex items-center gap-2 px-8" disabled={loading} onClick={() => handleAddTask(editMode)}>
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
                <div className="w-1/6 flex items-start gap-5">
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
                        setBodyText(e.currentTarget.innerHTML || "")
                    }
                    contentEditable
                    className="empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground empty:before:pointer-events-none min-h-[300px] max-h-[400px] overflow-y-auto overflow-x-auto whitespace-pre-wrap break-words border rounded-md p-2"
                    suppressContentEditableWarning
                    data-placeholder="Body Text"
                // onPaste={(e) => {
                //     e.preventDefault();
                //     const text = e.clipboardData.getData("text/plain"); // get only plain text
                //     document.execCommand("insertText", false, text);
                // }}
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
                <AiAssistanceButton body={bodyText} setBodyText={setBodyText} className="" textRef={textRef} label="Smart Assist" />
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

const CreationModel = ({ mode, profileData, refreshData, selectedNoteId, taskData, editMode, setEditMode, setSelectedTask, setShowCreationModel }: any) => {

    const { contact_id, id }: any = useSearch({ from: '/$identifier/_authenticated/opportunities/edit/opportunity' })
    return (
        <Card className="py-0">
            {mode === "notes" && <NotesModel contact_id={contact_id} refreshData={refreshData} opportunityId={id} noteId={selectedNoteId} />}
            {mode === "tasks" && <TaskModel profileData={profileData} contact_id={contact_id} refreshData={refreshData} opportunityId={id} taskData={taskData}
                editMode={editMode}
                setEditMode={setEditMode}
                setSelectedTask={setSelectedTask}
                setShowCreationModel={setShowCreationModel} />}
            {mode === "email" && <EmailModel contact_id={contact_id} refreshData={refreshData} opportunityId={id} profileData={profileData} />}
        </Card>
    )
}

export default CreationModel