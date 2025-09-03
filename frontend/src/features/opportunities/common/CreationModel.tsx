import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useRef, useState } from "react";
import profileIcon from "@/assets/CreationProfileIcon.svg"
import calendar from "@/assets/appointmentSelectCalendar.svg"
import timer from "@/assets/timer.svg"
import { TextEditorToolbar } from "@/components/commonTextEditorToolbar/RichTextEditor";
import {addNotes, addTask } from "@/api/contact";
import { toast } from 'sonner'
import { Loader2 } from "lucide-react";
import { useSearch } from "@tanstack/react-router";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { useOpportunitiesStore } from "@/stores/opportunitiesStore";


const NotesModel = ({ opportunity_id }: { opportunity_id: number }) => {
    const textRef = useRef<HTMLDivElement | null>(null)
    const [loading, setLoading] = useState(false)
    const setIsAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.setIsAnyThingChangedInOpportunities)
    const isAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.isAnyThingChangedInOpportunities)
    
    const handleAddNote = async () => {
        const note = textRef.current?.textContent || ''
        setLoading(true)
        try {
            await addNotes({ opportunity_id, note })
            setIsAnyThingChangedInOpportunities(!isAnyThingChangedInOpportunities)
            toast.success('Note added successfully', { duration: 3000 })
            if (textRef.current) {
                textRef.current.textContent = "";
            }
        } catch (error) {
            toast.error('Failed to add note', { duration: 3000 })
            console.log(error)
        } finally {
            setLoading(false)
        }
    }
    return (
        <div className="p-4 flex flex-col gap-4">
            <p className="font-semibold text-sm rounded-lg">Note</p>
            <div className="border border-[#CBD5E1] rounded-md p-2">
                <div
                    ref={textRef}
                    contentEditable
                    className="empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground empty:before:pointer-events-none min-h-[120px] max-h-[300px] overflow-y-auto overflow-x-auto whitespace-pre-wrap break-words border rounded-md p-2"
                    suppressContentEditableWarning
                    data-placeholder="Enter Description"
                >
                </div>

                <TextEditorToolbar targetRef={textRef} />
            </div>
            <div className="flex justify-end">
                <Button className="bg-[#5D5BD4] text-white flex items-center gap-2 px-8" disabled={loading} onClick={handleAddNote}>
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
    opportunity_id: number;
    profileData: any;
};

const TaskModel = ({ opportunity_id, profileData }: TaskModelProps) => {
    const textRef = useRef<HTMLDivElement | null>(null);
    const [taskReq, setTaskReq] = useState({ title: '', description: '', start_date: '', due_date: '' })
    const [loading, setLoading] = useState(false)
    const isAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.isAnyThingChangedInOpportunities)
    const setIsAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.setIsAnyThingChangedInOpportunities)
    const [dueCalendarOpen, dueCalendarSetOpen] = useState(false)
    const [startCalendarOpen, startCalendarSetOpen] = useState(false)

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
        try {
            await addTask({
                title: taskReq.title,
                opportunity_id,
                description: note,
                start_date: taskReq.start_date,
                due_date: taskReq.due_date
            })
            setIsAnyThingChangedInOpportunities(!isAnyThingChangedInOpportunities)
            toast.success('Task added successfully', { duration: 3000 })
            if (textRef.current) {
                textRef.current.textContent = "";
                taskReq.title = ''
                taskReq.description = ''
                taskReq.start_date = ''
                taskReq.due_date = ''
            }
        } catch (error) {
            toast.error('Failed to add task', { duration: 3000 })
            console.log(error)
        } finally {
            setLoading(false)
        }
    }
    return (
        <div className="p-4 flex flex-col gap-4">
            <div>
                <p className="font-semibold text-sm rounded-lg">Title</p>
                <Input placeholder="Enter Title..." value={taskReq.title} onChange={(e) => setTaskReq({ ...taskReq, title: e.target.value })} />
            </div>
            <div>
                <p className="font-semibold text-sm rounded-lg">Description</p>
            </div>
            <div className="border border-[#CBD5E1] rounded-md p-2">
                <div
                    ref={textRef}
                    contentEditable
                    className="empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground empty:before:pointer-events-none min-h-[120px] max-h-[300px] overflow-y-auto overflow-x-auto whitespace-pre-wrap break-words border rounded-md p-2"
                    suppressContentEditableWarning
                    data-placeholder="Enter Description"
                >
                </div>

                <TextEditorToolbar targetRef={textRef} />
            </div>

            {/* Here add the toolbar section for editing text. */}
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                    {/* <div className="flex items-center gap-2">
                        <img src={profileIcon} alt="" className="h-4 w-4" />
                        <p className="font-semibold">Jerry Helfer</p>
                    </div> */}
                    <div className="flex items-center gap-2">
                        <img src={profileData.profileUrl || profileIcon} alt="profile picture" className="h-4 w-4 rounded-full object-cover" />
                        <p className="font-semibold">{profileData.name || 'Jerry Helfer'}</p>
                    </div>
                    <div className="border-x-2 border-y-0 px-3 h-6 flex items-center">
                        <Popover open={startCalendarOpen} onOpenChange={startCalendarSetOpen}>
                            <PopoverTrigger asChild>
                                <img src={calendar} alt="" className="h-4 w-4 cursor-pointer" />
                            </PopoverTrigger>
                            <PopoverContent className="w-auto overflow-hidden p-0" align="start">
                                <Calendar
                                    mode="single"
                                    selected={taskReq.start_date ? new Date(taskReq.start_date) : undefined}
                                    captionLayout="label"
                                    onSelect={(date) => {
                                        startCalendarSetOpen(false)
                                        setTaskReq({ ...taskReq, start_date: date?.toISOString().split("T")[0] as string })
                                    }}
                                />
                            </PopoverContent>
                        </Popover>
                    </div>
                    <Popover open={dueCalendarOpen} onOpenChange={dueCalendarSetOpen}>
                        <PopoverTrigger asChild>
                            <img src={timer} alt="" className="h-4 w-4 cursor-pointer" />
                        </PopoverTrigger>
                        <PopoverContent className="w-auto overflow-hidden p-0" align="start">
                            <Calendar
                                mode="single"
                                selected={taskReq.due_date ? new Date(taskReq.due_date) : undefined}
                                captionLayout="label"
                                onSelect={(date) => {
                                    dueCalendarSetOpen(false)
                                    setTaskReq({ ...taskReq, due_date: date?.toISOString().split("T")[0] as string })
                                }}
                            />
                        </PopoverContent>
                    </Popover>
                </div>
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
    )
}

const CreationModel = ({ mode, profileData }: any) => {

    const { id }: any = useSearch({ from: '/$identifier/_authenticated/opportunities/' })
    return (
        <Card>
            {mode === "notes" && <NotesModel opportunity_id={id} />}
            {mode === "tasks" && <TaskModel opportunity_id={id} profileData={profileData} />}
        </Card>
    )
}

export default CreationModel