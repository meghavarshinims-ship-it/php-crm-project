import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { useEffect, useMemo, useState } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import gMeetIcon from "@/assets/GMeet.svg"
import zoomIcon from "@/assets/zoomIcon.svg"
import inPersonIcon from "@/assets/inPersonIcon.svg"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import CreationModel from "../common/CreationModel";
import ConfirmDeleteTask from "./ConfirmDeleteTask";
import { Search, Trash2 } from "lucide-react";
import { useSearch } from "@tanstack/react-router";
import { getNotes, getTasks } from "@/api/contact";
import { useContactStore } from "@/stores/contactStore";
import ConfirmDeleteNotes from "./ConfirmDeleteNotes";

type TabKey = "opportunity details" | "manage appointment" | "tasks" | "notes";
const tabs: { value: TabKey; label: string }[] = [
    { value: "opportunity details", label: "Opportunity Details" },
    { value: "manage appointment", label: "Manage Appointment" },
    { value: "tasks", label: "Tasks" },
    { value: "notes", label: "Notes" }
];
type Props = {
    open: boolean;
    setOpen: (open: boolean) => void;
}

type TaskCardProps = {
    title: string
    user: string
    date: string
    status: "Overdue" | "Completed" | "Upcoming"
    onDelete?: () => void
}

function transformTasks(rawTasks: any[]) {
    // Step 1: sort by start_date
    const sorted = [...rawTasks].sort(
        (a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime()
    );

    // Step 2: reduce into grouped structure
    return sorted.reduce((acc, task) => {
        const dateObj = new Date(task.start_date);

        // Month-Year header (e.g. "Aug, 2025")
        const monthYear = dateObj.toLocaleString("en-US", {
            month: "short",
            year: "numeric",
        });

        // Simplified task
        const formattedTask = {
            id: task.id,
            title: task.title,
            user: `${task.contact?.first_name || ""} ${task.contact?.last_name || ""}`.trim(),
            date: task.formatted_start_date, // already "dd/mm/yyyy"
            status: task.status || "Upcoming", // fallback if null
        };

        if (!acc[monthYear]) {
            acc[monthYear] = [];
        }
        acc[monthYear].push(formattedTask);

        return acc;
    }, {} as Record<string, { title: string; user: string; date: string; status: string }[]>);
}

function TaskCard({ title, user, date, status, onDelete }: TaskCardProps) {
    const statusColor = {
        Overdue: "bg-red-100 text-red-600",
        Completed: "bg-green-100 text-green-600",
        Upcoming: "bg-purple-100 text-purple-600",
    }[status];

    return (
        <div className="border rounded-xl p-3 flex flex-col gap-2 shadow-sm mb-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex flex-col gap-2 w-full">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
                        <div className="flex flex-col gap-2">
                            <h5 className="font-semibold text-sm text-black">{title}</h5>

                            <div className="flex items-center gap-2">
                                <img
                                    src="/images/ClientInfoIcons/avatarTest.svg"
                                    alt="avatar"
                                    className="rounded-full w-5 h-5"
                                />
                                <p className="text-sm text-[#535862]">{user}</p>
                            </div>

                            <div className="flex items-center gap-2 text-xs text-[#8E8E8E]">
                                <img
                                    src="/images/ClientInfoIcons/calender.svg"
                                    alt="calendar"
                                    className="w-4 h-4"
                                />
                                <span>Start Date:</span>
                                <span className="text-black font-medium">{date}</span>
                            </div>
                        </div>

                        <div className="flex flex-col sm:items-end items-start gap-2">
                            <span
                                className={`text-xs font-semibold px-2 py-0.5 rounded ${statusColor} h-1/2`}
                            >
                                {status}
                            </span>

                            {user && <div className="items-center gap-2 hidden sm:invisible sm:flex">
                                <img
                                    src="/images/ClientInfoIcons/avatarTest.svg"
                                    alt="avatar"
                                    className="rounded-full w-5 h-5"
                                />
                                <p className="text-sm text-[#535862]">{user}</p>
                            </div>}

                            <div className="flex items-center gap-2 text-xs text-[#8E8E8E]">
                                <img
                                    src="/images/ClientInfoIcons/duedate.svg"
                                    alt="due date"
                                    className="w-4 h-4"
                                />
                                <span>Due Date:</span>
                                <span className="text-black font-medium">{date}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <button className="text-gray-400 hover:text-red-500 self-end sm:self-auto" onClick={onDelete}>
                    <Trash2 className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
}

type Note = {
    id: string;
    author: string;
    avatar: string;
    content: string;
    date: string;
}

function transformNotes(rawData: any[]) {
    return rawData.reduce((acc, item) => {
        // Format month & year key ("Aug, 2025")
        const dateObj = new Date(item.date);
        const monthYear = dateObj.toLocaleString("en-US", {
            month: "short",
            year: "numeric",
        });

        // Format readable date ("Aug 17, 2025")
        const formattedDate = dateObj.toLocaleString("en-US", {
            month: "short",
            day: "2-digit",
            year: "numeric",
        });

        // Construct transformed note
        const note = {
            id: String(item.id),
            author: `${item.contact?.first_name || ""} ${item.contact?.last_name || ""}`.trim(),
            avatar: item.contact?.profile || "",
            content: item.note,
            date: formattedDate,
        };

        // Push into grouped object
        if (!acc[monthYear]) {
            acc[monthYear] = [];
        }
        acc[monthYear].push(note);

        return acc;
    }, {} as Record<string, any[]>);
}


type NoteCardProps = Note & {
    onDelete?: () => void;
}

function NoteCard({ author, avatar, content, date, onDelete }: NoteCardProps) {
    const [expanded, setExpanded] = useState(false);

    const toggleExpanded = () => setExpanded((prev) => !prev);

    return (
        <div className="border rounded-xl p-4 flex flex-col gap-2 shadow-sm bg-white">
            <div className="flex flex-col sm:flex-row justify-between gap-4 w-full">
                <div className="flex flex-col gap-2 w-full">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap min-w-0">
                            {content.length > 100 && (
                                <button onClick={toggleExpanded} className="text-xs underline w-fit shrink-0">
                                    {expanded ? (
                                        <img
                                            src="/images/clientdetail/Uparrow.svg"
                                            alt="Collapse content"
                                            className="text-[#64748B]"
                                        />
                                    ) : (
                                        <img
                                            src="/images/clientdetail/Downarrow.svg"
                                            alt="Expand content"
                                            className=""
                                        />
                                    )}
                                </button>
                            )}
                            {/* <img
                                src={avatar}
                                alt={author || "Author"}
                                className="w-6 h-6 rounded-full shrink-0"
                            /> */}
                            <Avatar className='h-8 w-8'>
                                <AvatarImage src='/avatars/01.png' alt={avatar || 'User'} />
                                <AvatarFallback>
                                    {author ? author.charAt(0).toUpperCase() : 'U'}
                                </AvatarFallback>
                            </Avatar>
                            <p className="font-semibold text-sm text-black truncate">{author || "User"}</p>
                        </div>

                        <p className="text-xs text-[#535862] whitespace-nowrap">{date}</p>
                    </div>

                    <p className={`text-sm text-gray-700 ${!expanded ? "line-clamp-2" : ""}`}>
                        {content}
                    </p>
                </div>

                <div className="flex sm:items-start justify-end sm:justify-center mt-1 sm:mt-0">
                    <button onClick={onDelete} className="text-gray-400 hover:text-red-500">
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );
}

const EditOpportunities = ({ open, setOpen }: Props) => {
    const { id }: any = useSearch({ from: '/$identifier/_authenticated/opportunities/' })
    const [loading, setLoading] = useState(false)
    const [showCreationModel, setShowCreationModel] = useState(false)
    const [notesData, setNotesData] = useState<any[]>([])
    const [taskData, setTaskData] = useState<any[]>([])
    const [openConfirmDeleteNotes, setOpenConfirmDeleteNotes] = useState(false)
    const [openConfirmDeleteTask, setOpenConfirmDeleteTask] = useState(false)
    const [deleteTaskId, setDeleteTaskId] = useState<string | number>(0)
    const [deleteNotesId, setDeleteNotesId] = useState<string | number>(0)
    const [activeTab, setActiveTab] = useState<TabKey>("tasks")
    const [searchTasks, setSearchTasks] = useState("")
    const [searchNotes, setSearchNotes] = useState("")
    const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)
    // const setIsAnyThingChangedInContactDetails = useContactStore((state) => state.setIsAnyThingChangedInContactDetails)

    const fetchAllNotes = async () => {
        try {
            const response = await getNotes(id, "opportunity_id")
            const formattedData = transformNotes(response)
            setNotesData(formattedData)
        } catch (error) {

        }
    }

    const fetchAllTasks = async () => {
        try {
            const response = await getTasks(id, "opportunity_id")
            const formattedData = transformTasks(response)
            const filteredTasks = formattedData.filter((task: any) => {
                const search = searchTasks.toLowerCase();
                return (
                    task.title.toLowerCase().includes(search) ||
                    task.user.toLowerCase().includes(search) ||
                    task.date.toLowerCase().includes(search) ||
                    task.status.toLowerCase().includes(search)
                );
            });
            setTaskData(filteredTasks)
        } catch (error) {

        }
    }

    useEffect(() => {
        fetchAllNotes()
        fetchAllTasks()
    }, [open])
    useMemo(() => {
        fetchAllNotes()
        fetchAllTasks()
    }, [isAnyThingChangedInContactDetails])

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="sm:max-w-[925px] border-none h-auto rounded-3xl">
                <DialogHeader>
                    <DialogTitle>Edit Hexagon ITs</DialogTitle>
                </DialogHeader>
                <div className="rounded-xl p-2 h-full min-h-[365px] flex flex-col">
                    <Tabs onValueChange={(value) => {
                        setShowCreationModel(false);
                        setActiveTab(value.toLocaleLowerCase() as TabKey);
                    }}>
                        <TabsList className="grid grid-cols-8 gap-2 w-full">
                            {tabs.map(({ value, label }) => (
                                <TabsTrigger
                                    key={value}
                                    value={value}
                                    className="group flex flex-row items-center justify-center gap-2 text-sm text-gray-600 bg-white 
                                     data-[state=active]:bg-[#64748B] data-[state=active]:text-white 
                                     data-[state=active]:border-2 data-[state=active]:border-[#cbd5e1] 
                                     rounded-md p-2 transition-all col-span-2"
                                >

                                    <span>{label}</span>
                                </TabsTrigger>
                            ))}
                        </TabsList>
                        <div className="overflow-y-auto pr-1 space-y-4 max-h-[500px]" style={{
                            scrollbarWidth: 'none',
                            msOverflowStyle: 'none',
                        }}>
                            <TabsContent value="opportunity details" className="flex flex-col gap-4 h-full w-full">

                            </TabsContent>
                            <TabsContent value="manage appointment" className="flex flex-col gap-4 w-full">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <Label className="text-sm mb-2">Calendar</Label>
                                        <Select>
                                            <SelectTrigger className="w-full border-[#64748B] border-1">
                                                <SelectValue placeholder="Select a fruit" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectGroup>
                                                    <SelectLabel>Select Calendar</SelectLabel>
                                                    <SelectItem value="Madelyn Torff">
                                                        <Avatar className="mr-2">
                                                            <AvatarImage src="https://github.com/shadcn.png" />
                                                            <AvatarFallback>M</AvatarFallback>
                                                        </Avatar>
                                                        Madelyn Torff
                                                    </SelectItem>
                                                    <SelectItem value="Shadcn">
                                                        <Avatar className="mr-2">
                                                            <AvatarImage src={""} />
                                                            <AvatarFallback>S</AvatarFallback>
                                                        </Avatar>
                                                        Surendra
                                                    </SelectItem>
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <Label className="text-sm mb-2">Meeting Platform</Label>
                                        <Select>
                                            <SelectTrigger className="w-full border-[#64748B]  border-1">
                                                <SelectValue placeholder="Select a fruit" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectGroup>
                                                    <SelectLabel>Select Meeting Platform</SelectLabel>
                                                    <SelectItem value="google meet">
                                                        <img src={gMeetIcon} alt="" srcSet="" />
                                                        Google Meet
                                                    </SelectItem>
                                                    <SelectItem value="zoom">
                                                        <img src={zoomIcon} alt="" srcSet="" />
                                                        Zoom
                                                    </SelectItem>
                                                    <SelectItem value="in person">
                                                        <img src={inPersonIcon} alt="" srcSet="" />
                                                        In Person
                                                    </SelectItem>
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <Label className="text-sm mb-2">Meeting Location</Label>
                                        <Input placeholder="Meeting Location" className="border-[#64748B]  border-1" />
                                    </div>
                                    <div>
                                        <Label className="text-sm mb-2">Title</Label>
                                        <Input placeholder="Enter Title" className="border-[#64748B]  border-1" />
                                    </div>
                                    <div className="flex flex-col justify-start items-start gap-1 mt-4">
                                        <p className="text-muted-foreground text-sm">Created By: <span className="text-[#455DE4]">{"Brandon Aminoff"}</span></p>
                                        <p className="text-muted-foreground text-sm">Created On: <span className="text-black">{"Jul 15 2025, 05:34pm (GMT +04)"}</span></p>
                                    </div>
                                    <div className="flex items-center justify-end gap-5 mt-4">
                                        <Button className="px-10 py-5" variant={"outline"} disabled={loading} onClick={() => setLoading(true)}>Cancel</Button>
                                        <Button className="px-10 py-5" disabled={loading} onClick={() => setLoading(true)}>Update</Button>
                                    </div>
                                </div>
                            </TabsContent>
                            <TabsContent value="tasks" className="flex flex-col gap-4 h-full w-full">
                                <div className="flex items-center justify-between m-2">
                                    <div className="relative">
                                        <Input type="text" className="w-full placeholder:pl-6" placeholder="Search" value={searchTasks} onChange={(e) => setSearchTasks(e.target.value)} />
                                        {searchTasks.length === 0 && <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />}
                                    </div>
                                    {!showCreationModel ? (<Button className="bg-[#5d5bd4] text-white flex items-center gap-2" onClick={() => setShowCreationModel(true)}>
                                        <img
                                            src={"/images/ClientInfoIcons/task.svg"}
                                            alt={"Add Task"}
                                            className="w-4 h-4 invert brightness-0 contrast-200"
                                        />
                                        Add Task
                                    </Button>) : (
                                        <Button className="border-[1.5px] px-6 border-gray-400" variant="outline" onClick={() => setShowCreationModel(false)}>
                                            Discard
                                        </Button>)}
                                </div>
                                <div className="flex-1  pr-1" >
                                    <div className="flex flex-col gap-4">

                                        {showCreationModel && <CreationModel mode={activeTab} profileData={{ name: '', profileUrl: '' }} />}

                                        <div className="space-y-6">
                                            {Object.keys(taskData).length === 0 ? (
                                                <div className="text-center text-sm text-gray-500 py-6">
                                                    No tasks available
                                                </div>
                                            ) : (Object.entries(taskData).map(([monthYear, tasks]) => (
                                                <div key={monthYear}>
                                                    <h4 className="text-sm font-medium text-gray-500 mb-2">{monthYear}</h4>
                                                    {tasks.map((task: any, idx: number) => (
                                                        <TaskCard
                                                            key={idx}
                                                            title={task.title}
                                                            user={task.user}
                                                            date={task.date}
                                                            status={task.status}
                                                            onDelete={() => {
                                                                setDeleteTaskId(task.id);
                                                                setOpenConfirmDeleteTask(true);
                                                            }}
                                                        />
                                                    ))}
                                                </div>
                                            )))}
                                        </div>
                                    </div>
                                </div>
                                <ConfirmDeleteTask open={openConfirmDeleteTask} setOpen={setOpenConfirmDeleteTask} deleteTaskId={deleteTaskId} />
                            </TabsContent>
                            <TabsContent value="notes" className="flex flex-col gap-4 h-full w-full">
                                <div className="flex items-center justify-between m-2">
                                    <div className="relative">
                                        <Input type="text" className="w-full placeholder:pl-6" placeholder="Search" value={searchNotes} onChange={(e) => setSearchNotes(e.target.value)} />
                                        {searchNotes.length === 0 && <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />}
                                    </div>
                                    {!showCreationModel ? (<Button className="bg-[#5d5bd4] text-white flex items-center gap-2" onClick={() => setShowCreationModel(true)}>
                                        <img
                                            src={"/images/ClientInfoIcons/notes.svg"}
                                            alt={"Add Notes"}
                                            className="w-4 h-4 invert brightness-0 contrast-200"
                                        />
                                        Add Notes
                                    </Button>) : (
                                        <Button className="border-[1.5px] px-6 border-gray-400" variant="outline" onClick={() => setShowCreationModel(false)}>
                                            Discard
                                        </Button>)}
                                </div>
                                <div className="flex-1  pr-1" >
                                    <div className="flex flex-col gap-4">
                                        {showCreationModel && <CreationModel mode={activeTab} />}
                                        <div className="rounded-xl px-1 space-y-6 max-h-full mt-3">
                                            {Object.keys(notesData).length === 0 ? (
                                                <div className="text-center text-sm text-gray-500 py-6">
                                                    No notes available
                                                </div>
                                            ) : (
                                                Object.entries(notesData).map(([month, notes]) => (
                                                    <div key={month} className="space-y-3">
                                                        <h4 className="text-sm font-medium text-gray-500">{month}</h4>
                                                        {notes.length > 0 ? (
                                                            notes.map((note: any) => (
                                                                <NoteCard
                                                                    key={note.id}
                                                                    {...note}
                                                                    onDelete={() => {
                                                                        setDeleteNotesId(note.id);
                                                                        setOpenConfirmDeleteNotes(true);
                                                                    }}
                                                                />
                                                            ))
                                                        ) : (
                                                            <div className="text-center text-sm text-gray-500">
                                                                No notes for this month
                                                            </div>
                                                        )}
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <ConfirmDeleteNotes open={openConfirmDeleteNotes} setOpen={setOpenConfirmDeleteNotes} deleteNotesId={deleteNotesId} />
                            </TabsContent>
                        </div>
                    </Tabs>
                </div >
            </DialogContent >
        </Dialog >
    )
}

export default EditOpportunities