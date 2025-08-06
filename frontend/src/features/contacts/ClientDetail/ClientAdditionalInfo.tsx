import React, { useState } from "react"
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import {
    PhoneIcon,
    MessageSquareMore,
    Mail,
    Trash2,
} from "lucide-react"

const mockCalls = [
    {
        number: "(251) 555-0192",
        type: "Personal No",
        date: "Jan 11, 2025 4:07 am",
        duration: "10:25",
    },
    {
        number: "(939) 555-0192",
        type: "Work No",
        date: "Jan 11, 2025 4:07 am",
        duration: "10:25",
    },
    {
        number: "(334) 555-0192",
        type: "Work No",
        date: "Jan 11, 2025 4:07 am",
        duration: "10:25",
    },
    {
        number: "(808) 555-0192",
        type: "Personal No",
        date: "Jan 11, 2025 4:07 am",
        duration: "10:25",
    },
    {
        number: "(334) 555-0192",
        type: "Work No",
        date: "Jan 11, 2025 4:07 am",
        duration: "10:25",
    },
    {
        number: "(808) 555-0192",
        type: "Personal No",
        date: "Jan 11, 2025 4:07 am",
        duration: "10:25",
    },
    {
        number: "(334) 555-0192",
        type: "Work No",
        date: "Jan 11, 2025 4:07 am",
        duration: "10:25",
    },
    {
        number: "(808) 555-0192",
        type: "Personal No",
        date: "Jan 11, 2025 4:07 am",
        duration: "10:25",
    },
];

type CallCardProps = {
    number: string;
    type: string;
    date: string;
    duration: string;
    onDelete?: () => void;
};

function CallCard({ number, type, date, duration, onDelete }: CallCardProps) {
    return (
        <div className="flex justify-between items-start border rounded-xl p-4">
            <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2 text-[#455DE4] cursor-pointer">
                    <img src="/images/ClientInfoIcons/callIn.svg" alt="call-in" className="w-4 h-4" />
                    <p className="text-sm font-medium">{number}</p>
                </div>
                <p className="text-xs text-[#8E8E8E]">{type}</p>
            </div>

            <div className="flex flex-row gap-4">
                <div className="flex flex-col items-end gap-2">
                    <p className="text-xs text-[#535862]">{date}</p>
                    <p className="text-xs text-gray-500">
                        <span className="text-[#8E8E8E]">Duration: </span>
                        <span className="font-semibold text-black">{duration}</span>
                    </p>
                </div>
                <button onClick={onDelete}>
                    <Trash2 className="w-4 h-4 text-gray-400 hover:text-red-500" />
                </button>
            </div>
        </div>
    );
}


type TabKey = "call" | "chat" | "sms" | "email" | "task";

type IconConfig = {
    text: string;
    icon: string | React.ReactNode;
    type: "image" | "component";
};

type TaskCardProps = {
    title: string
    user: string
    date: string
    status: "Overdue" | "Completed" | "Upcoming"
    onDelete?: () => void
}

function TaskCard({ title, user, date, status }: TaskCardProps) {
    const statusColor = {
        Overdue: "bg-red-100 text-red-600",
        Completed: "bg-green-100 text-green-600",
        Upcoming: "bg-purple-100 text-purple-600",
    }[status]

    return (
        <div className="border rounded-xl p-2 flex justify-between items-center bg-white shadow-sm w-full max-w-xl  relative">
            <div className="space-y-2 h-full">
                <h5 className="font-semibold text-sm text-black">{title}</h5>

                <div className="flex items-center gap-2">
                    <img
                        src="/images/ClientInfoIcons/Avatar.svg"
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

            <div className="flex h-full">
                <div className="space-y-2 flex flex-col items-end justify-between h-[100%]">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded ${statusColor} h-1/2`}>
                        {status}
                    </span>
                    <div className="flex items-center gap-2 text-xs text-[#8E8E8E] h-1/2">
                        <img
                            src="/images/ClientInfoIcons/duedate.svg"
                            alt="due date"
                            className="w-4 h-4"
                        />
                        <span>Due Date:</span>
                        <span className="text-black font-medium">{date}</span>
                    </div>
                </div>

                <div className="flex ">
                    <button className="text-gray-400 hover:text-gray-600 ml-2">
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>



        // <div className="border rounded-xl p-4 space-y-1">
        //     <div className="flex items-center justify-between">
        //         <div>
        //             <h5 className="font-medium">{title}</h5>
        //             <div className="flex items-center gap-2">
        //                 <img src="/images/ClientInfoIcons/Avatar.svg" alt="avathar" className="rounded-2xl w-5 h-5" />
        //                 <p className="text-sm text-[#535862]">{user}</p>
        //             </div>
        //         </div>
        //         <span className={`text-xs font-semibold px-2 py-0.5 rounded ${statusColor}`}>
        //             {status}
        //         </span>
        //     </div>
        //     <div className="flex justify-between text-xs text-gray-500 pt-1">
        //         <div className="flex items-center gap-2">
        //             <img src="/images/ClientInfoIcons/calender.svg" alt="calender" className="calenderIcon" />
        //             <span className="text-[#8E8E8E]">Start Date: </span><span className="text-black"> {date}</span>
        //         </div>
        //         <div className="flex items-center gap-2">
        //             <img src="/images/ClientInfoIcons/duedate.svg" alt="dueDate" className="" />
        //             <span className="text-[#8E8E8E]">Due Date: </span><span className="text-black">{date}</span>
        //         </div>
        //         <div className="flex items-center gap-2">
        //             <img src="/images/ClientInfoIcons/Trash.svg" alt="trash" className="" />
        //         </div>
        //     </div>
        // </div>
    )
}

function ClientAdditionalInfo() {
    const [activeTab, setActiveTab] = useState<TabKey>("call");
    const [showAddTask, setShowAddTask] = useState(false);
    const [showAddNote, setShowAddNote] = useState(false);
    const [showComposeSms, setShowComposeSms] = useState(false);
    const [showStartChat, setShowStartChat] = useState(false);
    const [showDialPad, setShowDialPad] = useState(false);



    const rightButtonConfig: Record<TabKey, IconConfig> = {
        call: {
            text: "Dial Now",
            icon: "/images/ClientInfoIcons/Callplus.svg",
            type: "image",
        },
        chat: {
            text: "Start Chat",
            icon: <MessageSquareMore className="w-5 h-5" />,
            type: "component",
        },
        sms: {
            text: "Compose",
            icon: <Mail className="w-5 h-5" />,
            type: "component",
        },
        email: {
            text: "Add Note",
            icon: "/images/ClientInfoIcons/notes.svg",
            type: "image",
        },
        task: {
            text: "Add Task",
            icon: "/images/ClientInfoIcons/task.svg",
            type: "image",
        },
    };
    const rightButton = rightButtonConfig[activeTab];

    const handleRightButtonClick = () => {
        switch (activeTab) {
            case "task":
                setShowAddTask(true);
                break;
            case "email":
                setShowAddNote(true);
                break;
            case "sms":
                setShowComposeSms(true);
                break;
            case "chat":
                setShowStartChat(true);
                break;
            case "call":
                setShowDialPad(true);
                break;
            default:
                break;
        }
    };
    return (
        <div className="rounded-xl border p-2 shadow-sm h-full flex flex-col">
            <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as TabKey)} className="flex flex-col gap-4 h-full">
                <TabsList className="grid grid-cols-5 gap-2 w-full">
                    <TabsTrigger value="call" className="group flex flex-row items-center justify-center gap-2 text-sm text-gray-600 bg-white data-[state=active]:bg-[#64748B] data-[state=active]:text-white data-[state=active]:border-2 data-[state=active]:border-[#cbd5e1] rounded-md p-2" >
                        <PhoneIcon className="w-5 h-5" />
                        <span className="text-sm hidden group-data-[state=active]:inline">Call</span>
                    </TabsTrigger>

                    <TabsTrigger value="chat" className="group flex flex-row items-center justify-center gap-2 text-sm text-gray-600 bg-white data-[state=active]:bg-[#64748B] data-[state=active]:text-white data-[state=active]:border-2 data-[state=active]:border-[#cbd5e1] rounded-md p-2">
                        <MessageSquareMore className="w-5 h-5" />
                        <span className="text-sm hidden group-data-[state=active]:inline">Text</span>
                    </TabsTrigger>

                    <TabsTrigger value="sms" className="group flex flex-row items-center justify-center gap-2 text-sm text-gray-600 bg-white data-[state=active]:bg-[#64748B] data-[state=active]:text-white data-[state=active]:border-2 data-[state=active]:border-[#cbd5e1] rounded-md p-2">
                        <Mail className="w-5 h-5" />
                        <span className="text-sm hidden group-data-[state=active]:inline">Email</span>
                    </TabsTrigger>

                    <TabsTrigger value="email" className="group flex flex-row items-center justify-center gap-2 text-sm text-gray-600 bg-white data-[state=active]:bg-[#64748B] data-[state=active]:text-white data-[state=active]:border-2 data-[state=active]:border-[#cbd5e1] rounded-md p-2">
                        <img src="/images/ClientInfoIcons/notes.svg" alt="notesIcon" className="w-5 h-5 group-data-[state=active]:brightness-400 group-data-[state=active]:text-white" />
                        <span className="text-sm hidden group-data-[state=active]:inline">Notes</span>
                    </TabsTrigger>

                    <TabsTrigger value="task" className="group flex flex-row items-center justify-center gap-2 text-sm text-gray-600 bg-white data-[state=active]:bg-[#64748B] data-[state=active]:text-white data-[state=active]:border-2 data-[state=active]:border-[#cbd5e1] rounded-md p-2">
                        <img src="/images/ClientInfoIcons/task.svg" alt="taskIcon" className="w-5 h-5 group-data-[state=active]:brightness-400 group-data-[state=active]:text-white" />
                        <span className="text-sm hidden group-data-[state=active]:inline">Task</span>
                    </TabsTrigger>
                </TabsList>

                <div className="flex items-center justify-between">
                    <Button variant="outline" size="sm" className="flex items-center gap-2 text-gray-600">
                        <img src="/images/ClientInfoIcons/filter.svg" alt="filter" className="w-4 h-4" />
                        Filters
                    </Button>

                    <Button className="bg-[#5d5bd4] text-white flex items-center gap-2" onClick={handleRightButtonClick}>
                        {rightButton.type === "image" ? (
                            <img src={rightButton.icon as string} alt={rightButton.text} className="w-4 h-4 invert brightness-0 contrast-200" />
                        ) : (
                            rightButton.icon
                        )}
                        {rightButton.text}
                    </Button>
                </div>


                <div className="overflow-y-auto pr-1 space-y-4 max-h-full" style={{
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                }}>
                    <TabsContent value="call" className="flex flex-col gap-4 h-full">
                        <h4 className="text-sm font-medium text-gray-500">Jan, 2025</h4>

                        {mockCalls.map((call, idx) => (
                            <CallCard
                                key={idx}
                                number={call.number}
                                type={call.type}
                                date={call.date}
                                duration={call.duration}
                                onDelete={() => console.log("Delete", call.number)}
                            />
                        ))}

                    </TabsContent>
                </div>
                <TabsContent value="chat">
                    <div className=" rounded-xl p-4">
                        <h3 className="font-semibold text-sm mb-2">Chat History</h3>
                        <p className="text-center text-gray-500 text-sm">No chat history available</p>
                    </div>
                </TabsContent>
                <TabsContent value="sms">
                    <div className=" rounded-xl p-4">
                        <h3 className="font-semibold text-sm mb-2">mail History</h3>
                        <p className="text-center text-gray-500 text-sm">No mail history available</p>
                    </div>
                </TabsContent>
                <TabsContent value="email">
                    <div className=" rounded-xl p-4">
                        <h3 className="font-semibold text-sm mb-2">Notes</h3>
                        <p className="text-center text-gray-500 text-sm">No notes available</p>
                    </div>
                </TabsContent>

                <TabsContent value="task" className="flex flex-col h-full">
                    <div className="flex-1 overflow-y-auto pr-1" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                        <div className="flex flex-col gap-4">

                            {showAddTask && (
                                <div className="border rounded-xl p-4 space-y-4">
                                    <div className="flex items-center justify-between">
                                        <span className="font-medium text-sm text-gray-600">Create New Task</span>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="text-gray-500"
                                            onClick={() => setShowAddTask(false)}
                                        >
                                            Discard
                                        </Button>
                                    </div>

                                    <input type="text" placeholder="Title" className="w-full p-2 border rounded-md text-sm" />
                                    <textarea placeholder="Description" rows={3} className="w-full p-2 border rounded-md text-sm" />

                                    <div className="flex items-center gap-4 flex-wrap">
                                        <div className="text-sm text-gray-500 flex items-center gap-2">
                                            <img src="/images/avatar.png" alt="avatar" className="w-6 h-6 rounded-full" />
                                            Jerry Helfer
                                        </div>
                                        <input type="date" className="border p-1 rounded-md text-sm" />
                                        <input type="time" className="border p-1 rounded-md text-sm" />
                                    </div>

                                    <div>
                                        <Button className="bg-[#5d5bd4] text-white w-fit px-6">Add Task</Button>
                                    </div>
                                </div>
                            )}

                            <div className="space-y-6">
                                <div>
                                    <h4 className="text-sm font-medium text-gray-500 mb-2">Jan, 2025</h4>
                                    <TaskCard title="Design and Planning" user="James Hall" date="01/07/2025" status="Overdue" />
                                    <TaskCard title="Construction Management" user="Rayna Culhane" date="01/07/2025" status="Completed" />
                                    <TaskCard title="Cost Estimation" user="Omar Rosser" date="01/07/2025" status="Upcoming" />
                                </div>
                                <div>
                                    <h4 className="text-sm font-medium text-gray-500 mb-2">Feb, 2025</h4>
                                    <TaskCard title="Cost Estimation" user="Omar Rosser" date="01/07/2025" status="Upcoming" />
                                </div>
                                <div>
                                    <h4 className="text-sm font-medium text-gray-500 mb-2">Mar, 2025</h4>
                                    <TaskCard title="Construction Management" user="Rayna Culhane" date="01/07/2025" status="Completed" />
                                </div>
                            </div>
                        </div>
                    </div>
                </TabsContent>

            </Tabs>
        </div >
    )
}

export default ClientAdditionalInfo
