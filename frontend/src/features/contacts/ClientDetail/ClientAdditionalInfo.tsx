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
    Phone,
    Paperclip,
    Smile,
    Send,
    CheckCheck,
    ChevronDown,
} from "lucide-react"
import CreationModel from "./common/CreationModel";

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

type Message = {
    id: number;
    sender: 'client' | 'me';
    name: string;
    text: string;
    time: string;
    avatar?: string;
};
type ChatSectionProps = {
    title: string;
    isWhatsApp: boolean;
    onClose: () => void;
};

const initialMessages: Message[] = [
    {
        id: 1,
        sender: 'client',
        name: 'Jane Doe',
        text: 'Hi, is this still available?',
        time: '2:45 PM',
        avatar: '/images/clientdetail/clientprofile.jpg',
    },
    {
        id: 2,
        sender: 'me',
        name: 'You',
        text: 'Yes, it is. Let me know if you’d like to schedule a call.',
        time: '2:46 PM',
    },
    {
        id: 3,
        sender: 'client',
        name: 'Jane Doe',
        text: 'Sounds good. Tomorrow works for me.',
        time: '2:47 PM',
        avatar: '/images/clientdetail/clientprofile.jpg',
    },
];

function ChatSection({ title, isWhatsApp, onClose }: ChatSectionProps) {
    const [messages, setMessages] = useState(initialMessages);
    const [input, setInput] = useState('');

    const handleSend = () => {
        if (!input.trim()) return;
        const newMessage: Message = {
            id: Date.now(),
            sender: 'me',
            name: 'You',
            text: input.trim(),
            time: new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
            }),
        };
        setMessages((prev) => [...prev, newMessage]);
        setInput('');
    };

    return (
        < >
            <div className="sticky top-0 bg-white  p-3 border-b flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <img src="/images/clientdetail/clientprofile.jpg" className="w-8 h-8 rounded-full" />
                    <span className="text-sm font-medium">Jerry Helfer</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                    <span>From</span>
                    <ChevronDown className="w-4 h-4" />
                    <span>To</span>
                    <ChevronDown className="w-4 h-4" />
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-4 bg-white">
                <div className="flex justify-center text-xs text-gray-400">08/02/2025</div>

                {messages.map((msg, index) => {
                    const isMe = msg.sender === 'me';
                    return (
                        <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'} items-start`}>
                            {!isMe && (
                                <img
                                    src={msg.avatar}
                                    className="w-8 h-8 rounded-full mr-2 flex-shrink-0"
                                    alt={msg.name}
                                />
                            )}
                            <div className={`max-w-[75%] ${isMe ? 'text-right' : 'text-left'}`}>
                                {!isMe && (
                                    <div className="text-xs text-gray-500 mb-1 ml-1">{msg.name}</div>
                                )}
                                {/* <div
                                    className={`inline-block text-sm rounded-2xl px-4 py-2 ${isMe
                                        ? 'bg-[#007AFF] text-white'
                                        : 'bg-[#F1F1F1] text-gray-900'
                                        }`}
                                > */}
                                <div
                                    className={`inline-block text-sm rounded-2xl px-4 py-2 ${isMe
                                        ? isWhatsApp
                                            ? 'bg-[#25D366] text-white'
                                            : 'bg-[#007AFF] text-white'
                                        : 'bg-[#F1F1F1] text-gray-900'
                                        }`}
                                >
                                    <div>{msg.text}</div>
                                    <div className={`text-[10px] mt-1 flex items-center ${isMe ? 'justify-end text-white opacity-70' : 'justify-start text-gray-400'
                                        }`}>
                                        <span>{msg.time}</span>
                                        {isMe && (
                                            <CheckCheck className="w-3 h-3 ml-1" />
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}

                <div className="flex justify-center text-xs text-gray-400">Today</div>
            </div>

            <div className="sticky bottom-0 bg-white border-t p-3 flex items-center gap-2">
                <Smile className="w-5 h-5 text-gray-400" />
                <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                    className="flex-1 text-sm px-4 py-2 focus:outline-none"
                    placeholder="Start typing..."
                />
                {/* <Paperclip className="w-5 h-5 text-gray-400 rotate-45" /> */}
                <img src="/images/ClientInfoIcons/linkIcon1.svg" alt="linkIcon" />
                <img src="/images/ClientInfoIcons/AtIcon.svg" alt="AtIcon" />
                <button
                    onClick={handleSend}
                    className=""
                >
                    <img src="/images/ClientInfoIcons/send.svg" alt="AtIcon" />
                </button>
            </div>
        </>
    );
}


const mockEmails: Record<string, Email[]> = {
    "Jan, 2025": [
        {
            id: "1",
            author: "Eddie Lake",
            avatar: "/images/ClientInfoIcons/avatarTest.svg",
            subject: "Please review budget for this term",
            content: "Hello, Hope you’re doing well. Please check this file for your review...",
            date: "Jan 20, 2025 11:20 am",
            tagCount: 2,
            isStarred: true,
        },
        {
            id: "2",
            author: "Abram Septimus",
            avatar: "/images/ClientInfoIcons/avatarTest.svg",
            subject: "Please review budget for this term",
            content: "Hello, Hope you’re doing well. Please check this file for your review...",
            date: "Jan 10, 2025 8:25 am",
            isImportant: true,
        },
        {
            id: "3",
            author: "Craig Geidt",
            avatar: "/images/ClientInfoIcons/avatarTest.svg",
            subject: "Please review budget for this term",
            content: "Hello, Hope you’re doing well. Please check this file for your review...",
            date: "Jan 25, 2025 10:19 pm",
            isStarred: true,
        },
    ],
    "Feb, 2025": [
        {
            id: "4",
            author: "Craig Geidt",
            avatar: "/images/ClientInfoIcons/avatarTest.svg",
            subject: "Please review budget for this term",
            content: "Hello, Hope you’re doing well. Please check this file for your review...",
            date: "Feb 25, 2025 10:19 pm",
        },
    ],
};

type Email = {
    id: string;
    author: string;
    avatar: string;
    subject: string;
    content: string;
    date: string;
    tagCount?: number;
    isStarred?: boolean;
    isImportant?: boolean;
};

type EmailHistoryProps = {
    groupedEmails: Record<string, Email[]>;
    onDelete?: (id: string) => void;
    activeTab?: string
    showCreationModel?: boolean;
};

function EmailHistory({ groupedEmails, onDelete, activeTab, showCreationModel }: EmailHistoryProps) {
    const isEmpty =
        Object.keys(groupedEmails).length === 0 ||
        Object.values(groupedEmails).every((emails) => emails.length === 0);

    if (isEmpty) {
        return (
            <div className="rounded-xl p-4 text-center text-sm text-gray-500">
                No email history available.
            </div>
        );
    }
    return (
        <div className="flex flex-col gap-6">
            {showCreationModel && <CreationModel mode={activeTab} />}
            {Object.entries(groupedEmails).map(([month, emails]) => (
                <div key={month} className="space-y-3">
                    <h4 className="text-sm font-medium text-gray-500">{month}</h4>
                    {emails.map((email) => (
                        <div key={email.id} className="flex flex-row gap-2 items-start justify-between p-4 border rounded-xl shadow-sm hover:shadow-md transition-all bg-white"                        >
                            <div className="flex flex-col gap-1 w-full">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                                        <img
                                            src={email.avatar}
                                            alt={email.author}
                                            width={24}
                                            height={24}
                                            className="rounded-full"
                                        />
                                        {email.author}
                                        {email.isStarred && (
                                            <span className=""><img src="/images/ClientInfoIcons/emptystar.svg" alt="emptystar" /></span>
                                        )}
                                        {email.isImportant && (
                                            <span className=""><img src="/images/ClientInfoIcons/fullstar.svg" alt="fullstar" /></span>
                                        )}
                                        {email.tagCount && (
                                            <span className="flex bg-blue-100 text-blue-600 text-[10px] font-semibold px-1.5 py-0.5 rounded-full">
                                                <img src="/images/ClientInfoIcons/linkicon.svg" alt="" /> {email.tagCount.toString().padStart(2, "0")}
                                            </span>
                                        )}
                                    </div>
                                    <span className="text-xs text-[#535862] whitespace-nowrap">
                                        {email.date}
                                    </span>
                                </div>
                                <p className="text-sm font-semibold text-gray-800">
                                    {email.subject}
                                </p>
                                <p className="text-sm text-gray-600 ">
                                    {email.content}
                                </p>
                            </div>
                            <button
                                className="text-gray-400 hover:text-red-500"
                                onClick={() => onDelete?.(email.id)}
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    ))}
                </div>
            ))}
        </div>
    );
}


const mockNotes = {
    "Jan, 2025": [
        {
            id: "1",
            author: "Eddie Lake",
            avatar: "/images/ClientInfoIcons/avatarTest.svg",
            content:
                "Aliquam a dui vel justo fringilla euismod id id enim. Nunc non semper tellus. Pellentesque vitae tellus non dui fermentum hendrerit. In vel imperdiet mi. Aliquam erat volutpat. Cras dapibus orci eu eros tempus efficitur. Nulla rhoncus arcu nec dictum condimentum. Aenean sapien leo, maximus nec magna vel, gravida auctor quam. Cras congue massa.",
            date: "Jan 05, 2025",
        },
        {
            id: "2",
            author: "Emery Torff",
            avatar: "/images/ClientInfoIcons/avatarTest.svg",
            content: "Hello, Hope you're doing well. Please check this file for your review...",
            date: "Jan 05, 2025",
        },
    ],
    "Feb, 2025": [
        {
            id: "3",
            author: "Abram Septimus",
            avatar: "/images/ClientInfoIcons/avatarTest.svg",
            content: "Hello, Hope you're doing well. Please check this file for your review...",
            date: "Feb 05, 2025",
        },
        {
            id: "4",
            author: "Lydia Franci",
            avatar: "/images/ClientInfoIcons/avatarTest.svg",
            content: "Hello, Hope you're doing well. Please check this file for your review...",
            date: "Feb 05, 2025",
        },
    ],
    "Mar, 2025": [
        {
            id: "5",
            author: "Angel Septimus",
            avatar: "/images/ClientInfoIcons/avatarTest.svg",
            content: "Hello, Hope you're doing well. Please check this file for your review...",
            date: "Mar 05, 2025",
        },
    ],
};

type Note = {
    id: string;
    author: string;
    avatar: string;
    content: string;
    date: string;
};

type NoteCardProps = Note & {
    onDelete?: () => void;
};

function NoteCard({ author, avatar, content, date, onDelete }: NoteCardProps) {
    const [expanded, setExpanded] = useState(false);

    const toggleExpanded = () => setExpanded((prev) => !prev);

    return (
        <div className="border rounded-xl p-4 flex flex-col gap-2 shadow-sm ">
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-start justify-between flex-col gap-2 w-full">
                    <div className="flex flex-row items-center gap-2 justify-between w-full">
                        <div className="flex items-center gap-2">
                            <div>
                                {content.length > 100 && (
                                    <button
                                        onClick={toggleExpanded}
                                        className="text-xs underline w-fit"
                                    >
                                        {expanded ? <img src="/images/clientdetail/Uparrow.svg" alt="showMore" className="text-[#64748B]" /> : <img src="/images/clientdetail/Downarrow.svg" alt="expand" />}
                                    </button>
                                )}
                            </div>
                            <img src={avatar} alt={author} className="w-6 h-6 rounded-full" />
                            <p className="font-semibold text-sm text-black">{author}</p>
                        </div>
                        <p className="text-xs text-[#535862]">{date}</p>
                    </div>
                    <div>
                        <p className={`text-sm text-gray-700 ${!expanded ? 'line-clamp-2' : ''}`}>
                            {content}
                        </p>
                    </div>
                </div>
                <button onClick={onDelete} className=" text-gray-400 hover:text-red-500">
                    <Trash2 className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
}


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

        // <div className="border rounded-xl p-2 flex justify-between items-center bg-white shadow-sm w-full max-w-xl  relative">
        //     <div className="space-y-2 h-full">
        //         <h5 className="font-semibold text-sm text-black">{title}</h5>

        //         <div className="flex items-center gap-2">
        //             <img
        //                 src="/images/ClientInfoIcons/avatarTest.svg"
        //                 alt="avatar"
        //                 className="rounded-full w-5 h-5"
        //             />
        //             <p className="text-sm text-[#535862]">{user}</p>
        //         </div>

        //         <div className="flex items-center gap-2 text-xs text-[#8E8E8E]">
        //             <img
        //                 src="/images/ClientInfoIcons/calender.svg"
        //                 alt="calendar"
        //                 className="w-4 h-4"
        //             />
        //             <span>Start Date:</span>
        //             <span className="text-black font-medium">{date}</span>
        //         </div>
        //     </div>

        //     <div className="flex h-full">
        //         <div className="space-y-2 flex flex-col items-end justify-between h-[100%]">
        //             <span className={`text-xs font-semibold px-2 py-0.5 rounded ${statusColor} h-1/2`}>
        //                 {status}
        //             </span>
        //             <div className="flex items-center gap-2 text-xs text-[#8E8E8E] h-1/2">
        //                 <img
        //                     src="/images/ClientInfoIcons/duedate.svg"
        //                     alt="due date"
        //                     className="w-4 h-4"
        //                 />
        //                 <span>Due Date:</span>
        //                 <span className="text-black font-medium">{date}</span>
        //             </div>
        //         </div>

        //         <div className="flex ">
        //             <button className="text-gray-400 hover:text-gray-600 ml-2">
        //                 <Trash2 className="w-4 h-4" />
        //             </button>
        //         </div>
        //     </div>
        // </div>
        <div className="border rounded-xl p-3 flex flex-col gap-2 shadow-sm mb-4">
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-start justify-between flex-col gap-2 w-full">
                    <div className="flex flex-row items-center gap-2 justify-between w-full">
                        <div className="flex items-start flex-col gap-2">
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
                        <div className="flex items-center flex-row gap-2 ">
                            <div className="flex items-end flex-col gap-2 justify-between">
                                <span className={`text-xs font-semibold px-2 py-0.5 rounded ${statusColor} h-1/2`}>
                                    {status}
                                </span>

                                <div className="flex items-center gap-2 invisible">
                                    <img
                                        src="/images/ClientInfoIcons/avatarTest.svg"
                                        alt="avatar"
                                        className="rounded-full w-5 h-5"
                                    />
                                    <p className="text-sm text-[#535862]">{user}</p>
                                </div>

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
                            <button className=" text-gray-400 hover:text-red-500">
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        // <div className="border rounded-xl p-4 space-y-1">
        //     <div className="flex items-center justify-between">
        //         <div>
        //             <h5 className="font-medium">{title}</h5>
        //             <div className="flex items-center gap-2">
        //                 <img src="/images/ClientInfoIcons/avatarTest.svg" alt="avathar" className="rounded-2xl w-5 h-5" />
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
type TabKey = "call" | "chat" | "email" | "notes" | "task";

type IconConfig = {
    text: string;
    icon: string | React.ReactNode;
    type: "image" | "component";
};

function ClientAdditionalInfo() {
    const [activeTab, setActiveTab] = useState<TabKey>("call");
    // const [showAddTask, setShowAddTask] = useState(false);
    // const [showAddNote, setShowAddNote] = useState(false);
    // const [showComposeSms, setShowComposeSms] = useState(false);
    // const [showStartChat, setShowStartChat] = useState(false);
    // const [showDialPad, setShowDialPad] = useState(false);
    const [showWhatsAppChat, setShowWhatsAppChat] = useState(false);
    const [showCreationModel, setShowCreationModel] = useState(false);
    const [showTextChat, setShowTextChat] = useState(true);
    // const [showDialPad, setShowDialPad] = useState(false);


    const handleSelectText = () => {
        setShowTextChat(true);
        setShowWhatsAppChat(false);
    };

    const handleSelectWhatsApp = () => {
        setShowTextChat(false);
        setShowWhatsAppChat(true);
    };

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
        email: {
            text: "Compose",
            icon: <Mail className="w-5 h-5" />,
            type: "component",
        },
        notes: {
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

    // const handleRightButtonClick = () => {
    //     switch (activeTab) {
    //         case "task":
    //             setShowAddTask(true);
    //             break;
    //         case "notes":
    //             setShowAddNote(true);
    //             break;
    //         case "email":
    //             setShowComposeSms(true);
    //             break;
    //         case "chat":
    //             setShowStartChat(true);
    //             break;
    //         case "call":
    //             setShowDialPad(true);
    //             break;
    //         default:
    //             break;
    //     }
    // };
    return (
        <div className="rounded-xl border p-2 shadow-sm h-full flex flex-col">
            {/* <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as TabKey) } className="flex flex-col gap-4 h-full"> */}
            <Tabs value={activeTab} onValueChange={(value) => {
                setShowCreationModel(false);
                setActiveTab(value.toLocaleLowerCase() as TabKey);
                if (value === "chat") {
                    handleSelectText();
                }
            }}
                className="flex flex-col gap-4 h-full"
            >
                <TabsList className="grid grid-cols-5 gap-2 w-full">
                    <TabsTrigger value="call" className="group flex flex-row items-center justify-center gap-2 text-sm text-gray-600 bg-white data-[state=active]:bg-[#64748B] data-[state=active]:text-white data-[state=active]:border-2 data-[state=active]:border-[#cbd5e1] rounded-md p-2" >
                        <PhoneIcon className="w-5 h-5" />
                        <span className="text-sm hidden group-data-[state=active]:inline">Call</span>
                    </TabsTrigger>

                    <TabsTrigger value="chat" className="group flex flex-row items-center justify-center gap-2 text-sm text-gray-600 bg-white data-[state=active]:bg-[#64748B] data-[state=active]:text-white data-[state=active]:border-2 data-[state=active]:border-[#cbd5e1] rounded-md p-2">
                        <MessageSquareMore className="w-5 h-5" />
                        <span className="text-sm hidden group-data-[state=active]:inline">Text</span>
                    </TabsTrigger>

                    <TabsTrigger value="email" className="group flex flex-row items-center justify-center gap-2 text-sm text-gray-600 bg-white data-[state=active]:bg-[#64748B] data-[state=active]:text-white data-[state=active]:border-2 data-[state=active]:border-[#cbd5e1] rounded-md p-2">
                        <Mail className="w-5 h-5" />
                        <span className="text-sm hidden group-data-[state=active]:inline">Email</span>
                    </TabsTrigger>

                    <TabsTrigger value="notes" className="group flex flex-row items-center justify-center gap-2 text-sm text-gray-600 bg-white data-[state=active]:bg-[#64748B] data-[state=active]:text-white data-[state=active]:border-2 data-[state=active]:border-[#cbd5e1] rounded-md p-2">
                        <img src="/images/ClientInfoIcons/notes.svg" alt="notesIcon" className="w-5 h-5 group-data-[state=active]:brightness-400 group-data-[state=active]:text-white" />
                        <span className="text-sm hidden group-data-[state=active]:inline">Notes</span>
                    </TabsTrigger>

                    <TabsTrigger value="task" className="group flex flex-row items-center justify-center gap-2 text-sm text-gray-600 bg-white data-[state=active]:bg-[#64748B] data-[state=active]:text-white data-[state=active]:border-2 data-[state=active]:border-[#cbd5e1] rounded-md p-2">
                        <img src="/images/ClientInfoIcons/task.svg" alt="taskIcon" className="w-5 h-5 group-data-[state=active]:brightness-400 group-data-[state=active]:text-white" />
                        <span className="text-sm hidden group-data-[state=active]:inline">Task</span>
                    </TabsTrigger>
                </TabsList>

                <div className="flex items-center justify-between">
                    {activeTab === "chat" ? (<>
                        <span className="text-black text-lg font-medium">Text</span>
                    </>) : (
                        <Button variant="outline" size="sm" className="flex items-center gap-2 text-gray-600">
                            <img src="/images/ClientInfoIcons/filter.svg" alt="filter" className="w-4 h-4" />
                            Filters
                        </Button>)}

                    {activeTab === "chat" ? (
                        <div className="flex items-center gap-2">
                            <Button
                                size="sm"
                                className={`flex items-center gap-2 ${showTextChat
                                    ? "bg-indigo-500 text-white"
                                    : "bg-gray-200 text-gray-700"
                                    }`}
                                onClick={handleSelectText}
                            >
                                <MessageSquareMore className="w-4 h-4" />
                            </Button>

                            <Button
                                size="sm"
                                className={`flex items-center gap-2 ${showWhatsAppChat
                                    ? "bg-indigo-500 text-white"
                                    : "bg-gray-200 text-gray-700"
                                    }`}
                                onClick={handleSelectWhatsApp}
                            >
                                <img src="/images/ClientInfoIcons/whatsapp.svg" alt="" />
                            </Button>
                        </div>
                    ) : (
                        !showCreationModel ? <Button className="bg-[#5d5bd4] text-white flex items-center gap-2" onClick={() => setShowCreationModel(true)}>
                            {rightButton.type === "image" ? (
                                <img src={rightButton.icon as string} alt={rightButton.text} className="w-4 h-4 invert brightness-0 contrast-200" />
                            ) : (
                                rightButton.icon
                            )}
                            {rightButton.text}
                        </Button> : (
                            <Button className="border-2 px-6" variant="outline" onClick={() => setShowCreationModel(false)}>
                                Discard
                            </Button>
                        )
                    )}
                </div>


                <div className="overflow-y-auto pr-1 space-y-4 max-h-full" style={{
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                }}>
                    <TabsContent value="call" className="flex flex-col gap-4 h-full">
                        <h4 className="text-sm font-medium text-gray-500">Jan, 2025</h4>

                        {mockCalls.length === 0 ? (
                            <p>No call history found.</p>
                        ) : (
                            mockCalls.map((call, idx) => (
                                <CallCard
                                    key={idx}
                                    number={call.number}
                                    type={call.type}
                                    date={call.date}
                                    duration={call.duration}
                                    onDelete={() => console.log("Delete", call.number)}
                                />
                            ))
                        )}
                    </TabsContent>
                </div>
                <TabsContent value="chat" className="flex-1 overflow-hidden">
                    <div className="relative rounded-xl px-1 overflow-y-auto space-y-4 max-h-full h-full w-full flex flex-col" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                        {showTextChat && (
                            <ChatSection
                                title="Text"
                                isWhatsApp={false}
                                onClose={() => setShowTextChat(false)}
                            />
                        )}
                        {showWhatsAppChat && (
                            <ChatSection
                                title="Text"
                                isWhatsApp={true}
                                onClose={() => setShowWhatsAppChat(false)}
                            />
                        )}
                    </div>
                </TabsContent>
                <TabsContent value="email" className="overflow-y-auto pr-1 space-y-4 max-h-full" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    <EmailHistory groupedEmails={mockEmails} onDelete={(id) => console.log("Delete email", id)} activeTab={activeTab} showCreationModel={showCreationModel} />
                </TabsContent>
                <TabsContent value="notes" className="flex flex-col h-full overflow-y-auto pr-1" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    {showCreationModel && <CreationModel mode={activeTab} />}
                    <div className="rounded-xl px-1 space-y-6 max-h-full">
                        {Object.keys(mockNotes).length === 0 ? (
                            <div className="text-center text-sm text-gray-500 py-6">
                                No notes available
                            </div>
                        ) : (
                            Object.entries(mockNotes).map(([month, notes]) => (
                                <div key={month} className="space-y-3">
                                    <h4 className="text-sm font-medium text-gray-500">{month}</h4>
                                    {notes.length > 0 ? (
                                        notes.map((note) => (
                                            <NoteCard
                                                key={note.id}
                                                {...note}
                                                onDelete={() => console.log("Delete", note.id)}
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
                </TabsContent>

                <TabsContent value="task" className="flex flex-col h-full overflow-y-auto pr-1" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    <div className="flex-1  pr-1" >
                        <div className="flex flex-col gap-4">

                            {/* {showAddTask && (
                                // <div className="border rounded-xl p-4 space-y-4">
                                //     <div className="flex items-center justify-between">
                                //         <span className="font-medium text-sm text-gray-600">Create New Task</span>
                                //         <Button
                                //             variant="ghost"
                                //             size="sm"
                                //             className="text-gray-500"
                                //             onClick={() => setShowAddTask(false)}
                                //         >
                                //             Discard
                                //         </Button>
                                //     </div>

                                //     <input type="text" placeholder="Title" className="w-full p-2 border rounded-md text-sm" />
                                //     <textarea placeholder="Description" rows={3} className="w-full p-2 border rounded-md text-sm" />

                                //     <div className="flex items-center gap-4 flex-wrap">
                                //         <div className="text-sm text-gray-500 flex items-center gap-2">
                                //             <img src="/images/avatar.png" alt="avatar" className="w-6 h-6 rounded-full" />
                                //             Jerry Helfer
                                //         </div>
                                //         <input type="date" className="border p-1 rounded-md text-sm" />
                                //         <input type="time" className="border p-1 rounded-md text-sm" />
                                //     </div>

                                //     <div>
                                //         <Button className="bg-[#5d5bd4] text-white w-fit px-6">Add Task</Button>
                                //     </div>
                                // </div>
                                <CreationModel mode="Email" />
                            )} */}
                            {showCreationModel && <CreationModel mode={activeTab} />}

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
