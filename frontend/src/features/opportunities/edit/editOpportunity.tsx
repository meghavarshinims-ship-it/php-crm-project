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
import { useEffect, useRef, useState } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import gMeetIcon from "@/assets/GMeet.svg"
import zoomIcon from "@/assets/zoomIcon.svg"
import inPersonIcon from "@/assets/inPersonIcon.svg"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import CreationModel from "../common/CreationModel";
// import ConfirmDeleteTask from "./ConfirmDeleteTask";
import { Check, CheckCheck, ChevronDown, Loader2, Mail, MessageSquareMore, PhoneIcon, Search, Smile, Trash2, X } from "lucide-react";
import { checkCanSendCustomMessage, getCallLogs, getContactById, getMailLogs, getMessagesLogs, getNotes, getTasks, makeCall, sendMessage, updateEmailLog } from "@/api/contact";
// import { useOpportunitiesStore } from "@/stores/opportunitiesStore";
// import ConfirmDeleteNotes from "./ConfirmDeleteNotes";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { FormControl, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { cn } from "@/lib/utils";
import { Calendar } from "@/components/ui/calendar";
import { Controller, FormProvider, useForm } from "react-hook-form";
import { getOpportunityById, updateOpportunity, getContact, getEmployees, getIndustryTypes, getOpportunityStages, getPipelines, getStatuses, getFollowUps, getInterested, getIndustries } from "@/api/Opportunity";
import { toast } from "sonner";
import { AxiosError } from "axios";
import { getTags } from "@/api/contact";
import { useSearch } from '@tanstack/react-router'
import uploadIcon from "@/assets/Contact/uploadFolderInFormIcon.svg"
import PrinterIcon from "@/assets/Contact/PrinterIcon.svg"
import ShiftRightIcon from "@/assets/Contact/ShiftRightIcon.svg"
import DownArrow from "@/assets/Contact/DownArrow.svg"



type Pipeline = {
    id: number
    name: string
    stages?: Stage[]
}

type Stage = {
    id: number
    name: string
}

type Status = {
    id: number
    status: string
}

type Tag = {
    id: number
    name: string
}

type Employee = {
    id: number
    username: string
    employee_id: string
    first_name?: string
    last_name?: string
}

type IndustryType = {
    id: number
    name: string
}

interface Contact {
    id: number;
    first_name: string;
    last_name: string;
}
import { format, isToday, isYesterday } from "date-fns";
import ConfirmDeleteCallLog from "@/features/contacts/ClientDetail/dialogs/ConfirmDeleteCallLog";
// import uploadFromDeviceIcon from "@/assets/uploadFromDeviceIcon.svg"
// import uploadFromMediaIcon from "@/assets/uploadFromMediaIcon.svg"
import ConfirmDeleteMailLog from "@/features/contacts/ClientDetail/dialogs/ConfirmDeleteMailLog";
import { PhoneCallPopup } from "@/features/contacts/ClientDetail/dialogs/PhoneCallPopup";
import { getFileIcons } from "@/features/contacts/ClientDetail/common/CreationModel";
import ConfirmDeleteNotes from "../dialogs/ConfirmDeleteNotes";
import ConfirmDeleteTask from "../dialogs/ConfirmDeleteTask";
import { useContactStore } from "@/stores/contactStore";
import StartWithTemplateModal from "@/features/contacts/ClientDetail/dialogs/StartWithTemplateModal";
import { WhatsAppTemplatePopup } from "@/features/contacts/ClientDetail/dialogs/WhatsAppTemplatePopup";

type TabKey = "opportunity details" | "manage appointment" | "tasks" | "notes" | "calls" | "text" | 'email';
const tabs: { value: TabKey; label: string }[] = [
    { value: "opportunity details", label: "Opportunity Details" },
    { value: "manage appointment", label: "Manage Appointment" },
    { value: "tasks", label: "Tasks" },
    { value: "notes", label: "Notes" },
    { value: "calls", label: "Calls" },
    { value: "text", label: "Text" },
    { value: "email", label: "Email" },
];
// type Props = {
//     open: boolean;
//     setOpen: (open: boolean) => void
// }

type TaskCardProps = {
    avatar: string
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

function TaskCard({ avatar, title, user, date, status, onDelete }: TaskCardProps) {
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
                                <Avatar className='h-8 w-8'>
                                    <AvatarImage src={avatar} alt={avatar || 'User'} />
                                    <AvatarFallback>
                                        {user ? user.charAt(0).toUpperCase() : 'U'}
                                    </AvatarFallback>
                                </Avatar>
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
                                <Avatar className='w-6 h-6'>
                                    <AvatarImage src={avatar} />
                                    <AvatarFallback className={`font-bold text-xs`}>
                                        {user?.charAt(0)}
                                    </AvatarFallback>
                                </Avatar>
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
                                <AvatarImage src={avatar} alt={avatar || 'User'} />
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

type CallRecord = {
    id: number;
    contact: {
        phone_no: string | null;
    };
    formatted_created_at: string;
    formatted_duration: string;
};

type TransformedCall = {
    id: string;
    number: string;
    type: string;
    date: string;
    duration: string;
};

function transformCalls(rawData: CallRecord[], contactDataById: Record<string, any>) {
    return rawData.reduce((acc, item) => {
        // Convert formatted_created_at into Date object
        const dateObj = new Date(item.formatted_created_at);

        // Group key like "Sep, 2025"
        const monthYear = dateObj.toLocaleString("en-US", {
            month: "short",
            year: "numeric",
        });

        // Format date like "Sep 02, 2025"
        const formattedDate = dateObj.toLocaleString("en-US", {
            month: "short",
            day: "2-digit",
            year: "numeric",
        });

        // Build transformed call object
        const call: TransformedCall = {
            id: String(item.id),
            number: item.contact?.phone_no || "",
            type: item.contact?.phone_no && contactDataById.phone_no === item.contact?.phone_no ? "Personal No" : "Work No",
            date: formattedDate,
            duration: item.formatted_duration,
        };

        // Push into grouped object
        if (!acc[monthYear]) {
            acc[monthYear] = [];
        }
        acc[monthYear].push(call);

        return acc;
    }, {} as Record<string, TransformedCall[]>);
}

type CallCardProps = {
    number: string;
    type: string;
    date: string;
    duration: string;
    onDelete?: () => void;
}

function CallCard({ number, type, date, duration, onDelete }: CallCardProps) {
    return (
        <div className="w-full max-w-full flex flex-col sm:flex-row justify-between items-start sm:items-center border rounded-xl p-4 gap-4 bg-white shadow-sm">
            <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2 text-[#455DE4] cursor-pointer">
                    <img src="/images/ClientInfoIcons/callIn.svg" alt="call-in" className="w-4 h-4" />
                    <p className="text-sm font-medium">{number}</p>
                </div>
                <p className="text-xs text-[#8E8E8E]">{type}</p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 w-full sm:w-auto justify-between sm:justify-end">
                <div className="flex flex-col items-start sm:items-end gap-1">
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

const getIndianTime = (date: string) => {
    const d = new Date(date);

    const istTime12 = d.toLocaleTimeString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    });
    return istTime12
}

const formateMessageLog = (messages: any[]) => {
    const grouped: Record<string, any[]> = {}
    messages.forEach((message) => {
        const msgResponse = JSON.parse(message.response);
        let processedAt = msgResponse?.processed_at;
        !processedAt ? processedAt = message.formatted_created_at : processedAt
        const time = getIndianTime(processedAt)

        // Extract only the date part (without time)
        const dateKey = format(new Date(processedAt), "MMM dd, yyyy")

        const formattedMessage = {
            id: message.id,
            sender:
                message.direction === "outgoing"
                    ? "me"
                    : "client",
            name: message.loggable.first_name,
            text: message.message,
            time,
            avatar: message.loggable.profile,
            status: msgResponse.hasOwnProperty("error") ? "failed" : "sent"
        }

        if (!grouped[dateKey]) {
            grouped[dateKey] = []
        }
        grouped[dateKey].push(formattedMessage)
    })

    // Convert object → array for easier rendering
    return Object.entries(grouped).map(([date, msgs]) => ({
        date,
        messages: msgs,
    }))
}

function LoaderComp() {
    return (
        <div className="w-full h-full flex items-center justify-center">
            <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
                <p className="mt-2 text-gray-600">Loading chats...</p>
            </div>
        </div>
    );
}

// function MessagesList({ messages, initialMessages, isWhatsApp }: any) {
//     const getDateLabel = (date: Date) => {
//         if (isToday(date)) return "Today";
//         if (isYesterday(date)) return "Yesterday";
//         return format(date, "dd MMM yyyy");
//     };

//     let lastDate = "";

//     return (
//         <div className="space-y-4">
//             {messages.length === 0 && initialMessages.length > 0 ? (
//                 <LoaderComp />
//             ) : (
//                 messages.map((msg: any) => {
//                     const msgDate = new Date(msg.timeStamp || msg.date);
//                     return msg.messages.map((msg: any) => {
//                         const isMe = msg.sender === "me";
//                         const dateLabel = getDateLabel(msgDate);

//                         const showDate = dateLabel !== lastDate;
//                         lastDate = dateLabel;
//                         return (
//                             <div key={msg.id} className="space-y-2">
//                                 {showDate && (
//                                     <div className="flex justify-center text-xs text-gray-400 my-2">
//                                         {dateLabel}
//                                     </div>
//                                 )}

//                                 <div
//                                     className={`flex ${isMe ? "justify-end" : "justify-start"
//                                         } items-start`}
//                                 >
//                                     {!isMe && (
//                                         <img
//                                             src={msg.avatar}
//                                             className="w-8 h-8 rounded-full mr-2 flex-shrink-0"
//                                             alt={msg.name}
//                                         />
//                                     )}
//                                     <div
//                                         className={`max-w-[80%] sm:max-w-[75%] md:max-w-[70%] ${isMe ? "text-right" : "text-left"
//                                             }`}
//                                     >
//                                         {!isMe && (
//                                             <div className="text-xs text-gray-500 mb-1 ml-1 break-words">
//                                                 {msg.name}
//                                             </div>
//                                         )}
//                                         <div
//                                             className={`inline-block text-sm rounded-2xl px-4 py-2 break-words ${isMe
//                                                 ? isWhatsApp
//                                                     ? "bg-[#25D366] text-white"
//                                                     : "bg-[#007AFF] text-white"
//                                                 : "bg-[#F1F1F1] text-gray-900"
//                                                 }`}
//                                         >
//                                             <div>{msg.text}</div>
//                                             <div
//                                                 className={`text-[10px] mt-1 flex items-center ${isMe
//                                                     ? "justify-end text-white opacity-70"
//                                                     : "justify-start text-gray-400"
//                                                     }`}
//                                             >
//                                                 <span>{msg.time}</span>
//                                                 {isMe && <CheckCheck className="w-3 h-3 ml-1" />}
//                                             </div>
//                                         </div>
//                                     </div>
//                                 </div>
//                             </div>
//                         );
//                     })
//                 })
//             )}
//         </div>
//     );
// }

// function ChatSection({ isWhatsApp, initialMessages, contactId }: ChatSectionProps) {
//     const [messages, setMessages] = useState<any[]>([]);
//     const [input, setInput] = useState('');
//     // const [fromNumber, setFromNumber] = useState<string | null>(null)
//     const [fromPopOverOpen, setFromPopOverOpen] = useState(false)
//     const [toPopOverOpen, setToPopOverOpen] = useState(false)
//     // const [toNumber, setToNumber] = useState<string | null>(null)
//     const [showEmojiPicker, setShowEmojiPicker] = useState(false)
//     const [loading, setIsLoading] = useState(false);
//     // const fileInputFromDeviceRef = useRef<HTMLInputElement | null>(null);
//     const emojis = [
//         "😀", "😃", "😄", "😁", "😅", "😂", "🤣", "😊", "😍", "🥰",
//         "😘", "😎", "🤩", "🤔", "😏", "🙄", "😢", "😭", "😡", "🤯",
//         "👍", "👎", "👏", "🙌", "🤝", "🙏", "👌", "✌️", "🤞", "👊",
//         "❤️", "💔", "💕", "💖", "💯", "🔥", "⭐", "🌟", "⚡", "🌈",
//         "🎉", "🥳", "🍀", "☀️", "🌙", "🌍", "📞", "💬", "✅", "❌"
//     ];
//     // const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)
//     // const setIsAnyThingChangedInContactDetails = useContactStore((state) => state.setIsAnyThingChangedInContactDetails)
//     const selectedWhatsAppTemplate = useContactStore((state) => state.selectedWhatsAppTemplate)
//     const setSelectedWhatsAppTemplate = useContactStore((state) => state.setSelectedWhatsAppTemplate)
//     // Modal states
//     const [openStartWithTemplateModal, setOpenStartWithTemplateModal] = useState(false)
//     const [openStartWithTemplate, setOpenStartWithTemplate] = useState(false)
//     const [templateList, setTemplateList] = useState([])
//     const [templateSend, setTemplateSend] = useState(false)

//     const SMSfromNumbersArray = ["+12183046617"]
//     // const SMStoNumbersArray = ["+919019095749"]
//     const WHATSAPPfromNumbersArray = ["+14155238886"]
//     // const WHATSAPPtoNumbersArray = ["+918105231859"]
//     const handleEmojiClick = (emoji: string) => {
//         setInput(input + emoji);
//     };

//     const isPayloadValid = (payload: any) => {
//         return (
//             payload.type?.trim() !== "" &&
//             payload.contact_id !== null &&
//             payload.contact_id !== undefined &&
//             payload.contact_id !== 0 && // if 0 is not allowed
//             payload.phone_no !== null &&
//             payload.message?.trim() !== ""
//         )
//     }

//     // Prepare WhatsApp template message payload
//     const prepareTemplatePayload = (templateData: any) => {
//         const payload: any = {
//             type: "WHATSAPP",
//             contact_id: contactId,
//             phone_no: contactData?.phone_no.replace(/\D/g, ""),
//             template_id: templateData.id,
//             message: templateData.preview_text
//         };

//         return payload;
//     };

//     // Create message object for UI display
//     const createMessageFromTemplate = (templateData: any, messageId: number): Message => {
//         const displayText = templateData.preview_text || templateData.body || "Template message";
//         return {
//             id: messageId,
//             sender: 'me',
//             name: 'You',
//             text: displayText,
//             time: new Date().toLocaleTimeString([], {
//                 hour: '2-digit',
//                 minute: '2-digit',
//             }),
//             status: 'sending',
//             isTemplate: true,
//             templateData: templateData,
//             headerImage: templateData.header?.image ? `data:${templateData.header.image.mimeType};base64,${templateData.header.image.data}` : undefined
//         };
//     };

//     // Update message status
//     const updateMessageStatus = (messageId: number, status: Message['status']) => {
//         setMessages((prev) => {
//             return prev.map((group) => ({
//                 ...group,
//                 messages: group.messages.map((msg: Message) =>
//                     msg.id === messageId ? { ...msg, status } : msg
//                 )
//             }));
//         });
//     };

//     // Add message to chat
//     const addMessageToChat = (newMessage: Message) => {
//         setMessages((prev) => {
//             const today = new Date().toDateString();
//             const existingDateGroup = prev.find((group) =>
//                 new Date(group.date).toDateString() === today
//             );

//             if (existingDateGroup) {
//                 return prev.map((group) =>
//                     new Date(group.date).toDateString() === today
//                         ? { ...group, messages: [...group.messages, newMessage] }
//                         : group
//                 );
//             } else {
//                 return [...prev, {
//                     date: new Date(),
//                     messages: [newMessage]
//                 }];
//             }
//         });
//     };

//     // Handle template send
//     const handleTemplateSend = async () => {
//         if (!selectedWhatsAppTemplate) {
//             toast.error('Please select a template first!', { duration: 3000 });
//             return;
//         }

//         const messageId = Date.now();
//         const templateMessage = createMessageFromTemplate(selectedWhatsAppTemplate, messageId);
//         const templatePayload = prepareTemplatePayload(selectedWhatsAppTemplate);

//         console.log('Sending template payload:', templatePayload);

//         // Add message to UI immediately
//         addMessageToChat(templateMessage);
//         setIsLoading(true);

//         try {
//             // Validate payload
//             if (!isPayloadValid(templatePayload)) {
//                 console.error('Invalid template payload:', templatePayload);
//                 throw new Error('Invalid template payload');
//             }

//             // Send template message
//             await sendMessage(templatePayload);

//             // Update message status to sent
//             updateMessageStatus(messageId, 'sent');

//             // Simulate delivery status (you can replace with actual webhook/polling)
//             setTimeout(() => updateMessageStatus(messageId, 'delivered'), 2000);

//             toast.success('Template message sent successfully!', { duration: 3000 });

//             // Clear selected template and close modals
//             setSelectedWhatsAppTemplate(null as any);
//             setOpenStartWithTemplate(false);
//             setOpenStartWithTemplateModal(false);

//         } catch (error) {
//             console.error('Error sending template:', error);
//             updateMessageStatus(messageId, 'failed');
//             toast.error('Failed to send template message!', { duration: 3000 });
//         } finally {
//             setIsLoading(false);
//         }
//     };

//     const handleSend = async (number: string) => {
//         if (!input.trim()) return;
//         const messageId = Date.now();
//         const request = {
//             type: isWhatsApp ? "WHATSAPP" : "SMS",
//             contact_id: contactId,
//             // phone_no: isWhatsApp ? '+918105231859' : '+919019095749',
//             phone_no: number,
//             message: input
//         }
//         if (isPayloadValid(request)) {
//             const newMessage: Message = {
//                 id: messageId,
//                 sender: 'me',
//                 name: 'You',
//                 text: input.trim(),
//                 time: new Date().toLocaleTimeString([], {
//                     hour: '2-digit',
//                     minute: '2-digit',
//                 }),
//             };
//             // setMessages((prev) => [...prev, newMessage]);
//             addMessageToChat(newMessage);
//             setIsLoading(true);

//             try {
//                 await sendMessage(request)
//                 updateMessageStatus(messageId, 'sent');
//                 // setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
//                 toast.success('Message sent successfully!', { duration: 3000 })
//             } catch (error) {
//                 toast.error('Failed to send message!', { duration: 3000 })
//                 updateMessageStatus(messageId, 'failed');
//                 toast.error('Failed to send message!', { duration: 3000 });
//             } finally {
//                 setIsLoading(false);
//             }
//             setInput('');
//         } else {
//             toast.error('Please select from and to number!', { duration: 3000 })
//         }
//     };

//     // const handleDeviceUploadClick = () => {
//     //     // Trigger hidden file input click
//     //     fileInputFromDeviceRef.current?.click();
//     // };

//     // const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
//     //     const files = event.target.files;
//     //     if (files && files.length > 0) {
//     //         // console.log("Selected file(s):", files);

//     //         // Example: upload the file to server
//     //         const formData = new FormData();
//     //         formData.append("file", files[0]);

//     //         // axios.post("/upload", formData).then(...);
//     //     }
//     // };

//     const MessageStatusIcon = ({ status }: { status?: Message['status'] }) => {
//         switch (status) {
//             case 'sending':
//                 return <Loader2 className="w-3 h-3 animate-spin opacity-70" />;
//             case 'sent':
//                 return <Check className="w-3 h-3 opacity-70" />;
//             case 'delivered':
//                 return <CheckCheck className="w-3 h-3 opacity-70" />;
//             case 'read':
//                 return <CheckCheck className="w-3 h-3 text-blue-500" />;
//             case 'failed':
//                 return <X className="w-3 h-3 text-red-500" />;
//             default:
//                 return null;
//         }
//     };

//     useEffect(() => {
//         // setMessages(initialMessages);
//         // setMessages([...initialMessages].reverse());
//         setMessages(
//             [...initialMessages]
//                 .reverse() // reverse groups (by date)
//                 .map((group: any) => ({
//                     ...group,
//                     messages: [...group.messages].reverse(), // reverse messages inside
//                 }))
//         );
//     }, [initialMessages]);
//     return (
//         <>
//             <div className="sticky top-0 bg-white p-3 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
//                 <div className="flex items-center gap-2">
//                     <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center font-semibold text-white text-sm">
//                         U
//                     </div>
//                     <span className="text-sm font-medium">{isWhatsApp ? '8105231859' : '9019095749'}</span>
//                 </div>
//                 <div className="flex items-center gap-6 text-sm text-gray-500 flex-wrap">
//                     {/* From */}
//                     <Popover open={fromPopOverOpen} onOpenChange={setFromPopOverOpen}>
//                         <PopoverTrigger asChild>
//                             <button className="flex items-center gap-2 hover:text-gray-700 w-30 justify-between">
//                                 {/* {fromNumber ? ( */}
//                                 <div className="flex items-center gap-1">
//                                     <span>From: </span>
//                                     {/* <span className="font-medium text-gray-800">{fromNumber.split("+")[1]}</span> */}
//                                     <span className="font-medium text-gray-800">{isWhatsApp ? '14155238886' : '12183046617'}</span>
//                                 </div>
//                                 {/* // ) : ( */}
//                                 {/* // <> */}
//                                 {/* // <span>From</span> */}
//                                 {/* // <ChevronDown className="w-4 h-4" /> */}
//                                 {/* // </> */}
//                                 {/* )} */}
//                             </button>
//                         </PopoverTrigger>
//                         <PopoverContent className="w-40 flex flex-col gap-1">
//                             {(isWhatsApp ? WHATSAPPfromNumbersArray : SMSfromNumbersArray).map((num) => (
//                                 <span
//                                     key={num}
//                                     // onClick={() => { setFromNumber(num); setFromPopOverOpen(false) }}
//                                     onClick={() => { setFromPopOverOpen(false) }}
//                                     className="text-sm cursor-pointer hover:text-muted-foreground border-b p-2"
//                                 >
//                                     {num}
//                                 </span>
//                             ))}
//                         </PopoverContent>
//                     </Popover>

//                     {/* To */}
//                     <Popover open={toPopOverOpen} onOpenChange={setToPopOverOpen}>
//                         <PopoverTrigger asChild>
//                             <button className="flex items-center gap-1 hover:text-gray-700 w-30 justify-between flex-wrap">
//                                 {/* {toNumber ? ( */}
//                                 <div className="flex items-center gap-1">
//                                     <span>To: </span>
//                                     {/* <span className="font-medium text-gray-800">{toNumber.split("+")[1].slice(2)}</span> */}
//                                     <span className="font-medium text-gray-800">{isWhatsApp ? '8105231859' : '9019095749'}</span>
//                                 </div>

//                                 {/* // ) : ( */}
//                                 {/* //     <> */}
//                                 {/* //         <span>To</span> */}
//                                 {/* //         <ChevronDown className="w-4 h-4" /> */}
//                                 {/* //     </> */}
//                                 {/* // )} */}
//                             </button>
//                         </PopoverTrigger>
//                         <PopoverContent className="w-40 flex flex-col gap-1">
//                             {(isWhatsApp ? WHATSAPPtoNumbersArray : SMStoNumbersArray).map((num) => (
//                                 <span
//                                     key={num}
//                                     // onClick={() => { setToNumber(num); setToPopOverOpen(false) }}
//                                     onClick={() => { setToPopOverOpen(false) }}
//                                     className="text-sm cursor-pointer hover:text-muted-foreground border-b p-2"
//                                 >
//                                     {num}
//                                 </span>
//                             ))}
//                         </PopoverContent>
//                     </Popover>
//                 </div>
//             </div>

//             <div className="flex-1 overflow-y-hidden p-3 space-y-4 bg-white min-h-[30vh]">
//                 {/* <div className="flex justify-center text-xs text-gray-400">08/02/2025</div> */}

//                 {/* <div className="flex justify-center text-xs text-gray-400">Today</div>
//                 {messages.length === 0 && initialMessages.length > 0 ? <LoaderComp /> : messages.map((msg) => {
//                     const isMe = msg.sender === 'me';
//                     return (
//                         <div
//                             key={msg.id}
//                             className={`flex ${isMe ? 'justify-end' : 'justify-start'} items-start`}
//                         >
//                             {!isMe && (
//                                 <img
//                                     src={msg.avatar}
//                                     className="w-8 h-8 rounded-full mr-2 flex-shrink-0"
//                                     alt={msg.name}
//                                 />
//                             )}
//                             <div className={`max-w-[80%] sm:max-w-[75%] md:max-w-[70%] ${isMe ? 'text-right' : 'text-left'}`}>
//                                 {!isMe && (
//                                     <div className="text-xs text-gray-500 mb-1 ml-1 break-words">
//                                         {msg.name}
//                                     </div>
//                                 )}
//                                 <div
//                                     className={`inline-block text-sm rounded-2xl px-4 py-2 break-words ${isMe
//                                         ? isWhatsApp
//                                             ? 'bg-[#25D366] text-white'
//                                             : 'bg-[#007AFF] text-white'
//                                         : 'bg-[#F1F1F1] text-gray-900'
//                                         }`}
//                                 >
//                                     <div>{msg.text}</div>
//                                     <div
//                                         className={`text-[10px] mt-1 flex items-center ${isMe
//                                             ? 'justify-end text-white opacity-70'
//                                             : 'justify-start text-gray-400'
//                                             }`}
//                                     >
//                                         <span>{msg.time}</span>
//                                         {isMe && <CheckCheck className="w-3 h-3 ml-1" />}
//                                     </div>
//                                 </div>
//                             </div>
//                         </div>
//                     );
//                 })} */}
//                 <MessagesList messages={messages} initialMessages={initialMessages} isWhatsApp={isWhatsApp} />
//                 {/* {messages.map((msg) => {
//                     const isMe = msg.sender === 'me';
//                     return (
//                         <div
//                             key={msg.id}
//                             className={`flex ${isMe ? 'justify-end' : 'justify-start'} items-start`}
//                         >
//                             {!isMe && (
//                                 <img
//                                     src={msg.avatar}
//                                     className="w-8 h-8 rounded-full mr-2 flex-shrink-0"
//                                     alt={msg.name}
//                                 />
//                             )}
//                             <div className={`max-w-[80%] sm:max-w-[75%] md:max-w-[70%] ${isMe ? 'text-right' : 'text-left'}`}>
//                                 {!isMe && (
//                                     <div className="text-xs text-gray-500 mb-1 ml-1 break-words">
//                                         {msg.name}
//                                     </div>
//                                 )}
//                                 <div
//                                     className={`inline-block text-sm rounded-2xl px-4 py-2 break-words ${isMe
//                                         ? isWhatsApp
//                                             ? 'bg-[#25D366] text-white'
//                                             : 'bg-[#007AFF] text-white'
//                                         : 'bg-[#F1F1F1] text-gray-900'
//                                         }`}
//                                 >
//                                     <div>{msg.text}</div>
//                                     <div
//                                         className={`text-[10px] mt-1 flex items-center ${isMe
//                                             ? 'justify-end text-white opacity-70'
//                                             : 'justify-start text-gray-400'
//                                             }`}
//                                     >
//                                         <span>{msg.time}</span>
//                                         {isMe && <CheckCheck className="w-3 h-3 ml-1" />}
//                                     </div>
//                                 </div>
//                             </div>
//                         </div>
//                     );
//                 })} */}
//             </div>
//             {/* <div className="sticky bottom-0 left-0 right-0 top-0 bg-gray-200 border-t border-gray-200 h-[calc(100%-1px)] z-10">
//                 <MediaPreview />
//             </div> */}

//             <div className="sticky bottom-0 bg-white border-t p-3 flex flex-wrap sm:flex-nowrap items-center gap-2">
//                 <Popover open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
//                     <PopoverTrigger asChild>
//                         <div data-popover-trigger>
//                             <Button variant="ghost" size="icon">
//                                 <Smile className="w-5 h-5" />
//                             </Button>
//                         </div>
//                     </PopoverTrigger>
//                     <PopoverContent className="w-full h-[calc(100vh-300px)] overflow-y-scroll">
//                         <div className="grid grid-cols-5 gap-2 p-2">
//                             {emojis.map(emoji => (
//                                 <button
//                                     key={emoji}
//                                     className="p-2 hover:bg-gray-100 rounded text-lg transition-colors"
//                                     onClick={() => {
//                                         handleEmojiClick(emoji);
//                                         setShowEmojiPicker(false);
//                                     }}
//                                 >
//                                     {emoji}
//                                 </button>
//                             ))}
//                         </div>
//                     </PopoverContent>
//                 </Popover>
//                 <input
//                     value={input}
//                     onChange={(e) => setInput(e.target.value)}
//                     onKeyDown={(e) => e.key === 'Enter' && handleSend()}
//                     className="flex-1 text-sm px-4 py-2 border border-gray-200 rounded-md focus:outline-none w-auto sm:w-auto"
//                     placeholder="Start typing..."
//                 />
//                 <Popover>
//                     <PopoverTrigger asChild>
//                         <img
//                             src="/images/ClientInfoIcons/linkIcon1.svg"
//                             alt="linkIcon"
//                             className="w-4 h-4 cursor-pointer"
//                         />
//                     </PopoverTrigger>
//                     <PopoverContent className="w-auto p-0" side="top" align="end">
//                         <div className="flex flex-col gap-2">
//                             {/* Upload from Device */}
//                             <div
//                                 className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4"
//                                 onClick={handleDeviceUploadClick}
//                             >
//                                 <img src={uploadFromDeviceIcon} alt="Upload From Device" />
//                                 <span className="text-xs font-semibold">Upload from Device</span>
//                             </div>

//                             {/* Hidden File Input */}
//                             <input
//                                 type="file"
//                                 ref={fileInputFromDeviceRef}
//                                 className="hidden"
//                                 onChange={handleFileChange}
//                             />

//                             {/* Upload from Media Storage */}
//                             <div
//                                 className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4"
//                                 onClick={() => {
//                                     // console.log("Open media storage picker");
//                                 }}
//                             >
//                                 <img src={uploadFromMediaIcon} alt="Upload From Media" />
//                                 <span className="text-xs font-semibold">Upload from Media Storage</span>
//                             </div>
//                         </div>
//                     </PopoverContent>
//                 </Popover>
//                 {/* <img src="/images/ClientInfoIcons/AtIcon.svg" alt="AtIcon" className="w-4 h-4" /> */}
//                 <button onClick={handleSend} disabled={input === ''}>
//                     {loading ? (
//                         <>
//                             <Loader2 className="mr-2 h-4 w-4 animate-spin" />
//                         </>
//                     ) : (
//                         <>
//                             {input.trim() === '' ? (
//                                 <img src="/images/ClientInfoIcons/send.svg" alt="send" className="w-4 h-4" />
//                             ) : (
//                                 <img src="/images/ClientInfoIcons/papersend.svg" alt="send" className="w-4 h-4" />
//                             )}
//                         </>
//                     )}
//                 </button>
//             </div>
//         </>

//     );
// }

function MessagesList({ messages, initialMessages, isWhatsApp, MessageStatusIcon }: any) {
    const getDateLabel = (date: Date) => {
        if (isToday(date)) return "Today";
        if (isYesterday(date)) return "Yesterday";
        return format(date, "dd MMM yyyy");
    };

    let lastDate = "";
    return (
        <div className="space-y-4">
            {messages.length === 0 && initialMessages.length > 0 ? (
                <LoaderComp />
            ) : (
                messages.map((msg: any) => {
                    const msgDate = new Date(msg.timeStamp || msg.date);
                    return msg.messages.map((msg: any) => {
                        const isMe = msg.sender === "me";
                        const dateLabel = getDateLabel(msgDate);

                        const showDate = dateLabel !== lastDate;
                        lastDate = dateLabel;
                        return (
                            <div key={msg.id} className="space-y-2">
                                {showDate && (
                                    <div className="flex justify-center text-xs text-gray-400 my-2">
                                        {dateLabel}
                                    </div>
                                )}

                                <div
                                    className={`flex ${isMe ? "justify-end" : "justify-start"
                                        } items-start`}
                                >
                                    {!isMe && (
                                        <img
                                            src={msg.avatar}
                                            className="w-8 h-8 rounded-full mr-2 flex-shrink-0"
                                            alt={msg.name}
                                        />
                                    )}
                                    <div
                                        className={`max-w-[80%] sm:max-w-[75%] md:max-w-[70%] ${isMe ? "text-right" : "text-left"
                                            }`}
                                    >
                                        {!isMe && (
                                            <div className="text-xs text-gray-500 mb-1 ml-1 break-words">
                                                {msg.name}
                                            </div>
                                        )}



                                        <div
                                            className={`inline-block text-sm rounded-2xl px-4 py-2 break-words ${isMe
                                                ? isWhatsApp
                                                    ? msg.status === 'failed'
                                                        ? "bg-red-100 text-red-300 border border-red-300"
                                                        : "bg-[#25D366] text-white"
                                                    : msg.status === 'failed'
                                                        ? "bg-red-100 text-red-300 border border-red-300"
                                                        : "bg-[#007AFF] text-white"
                                                : "bg-[#F1F1F1] text-gray-900"
                                                } ${msg.isTemplate ? "border-l-2 border-l-[var(--crm-btn-color)]" : ""}`}
                                        >

                                            {/* Template Message with Header Image */}
                                            {msg.isTemplate && msg.headerImage && (
                                                <div className="mb-2 w-full flex items-center justify-center mt-6">
                                                    <img
                                                        src={msg.headerImage}
                                                        alt="Template Header"
                                                        className="w-full max-w-[300px] h-40 object-cover rounded-lg"
                                                    />
                                                </div>
                                            )}
                                            {/* Template Badge */}
                                            {msg.isTemplate && (
                                                <div className="text-[10px] opacity-60 mb-1 flex items-center gap-1">
                                                    <span className="bg-blue-500 text-white px-1 py-0.5 rounded text-[8px]">
                                                        TEMPLATE
                                                    </span>
                                                    {msg.templateData?.name && (
                                                        <span className="truncate">
                                                            {msg.templateData.name}
                                                        </span>
                                                    )}
                                                </div>
                                            )}

                                            <div className="whitespace-pre-line">{msg.text}</div>

                                            {/* Template Button Display */}
                                            {msg.isTemplate && msg.templateData?.button_text && (
                                                <Button className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] rounded-lg p-2 mt-2 w-full">
                                                    <div className="text-xs opacity-80 flex items-center justify-center gap-1">
                                                        <span>{msg.templateData.button_text}</span>
                                                    </div>
                                                </Button>
                                            )}

                                            <div
                                                className={`text-[10px] mt-1 flex items-center gap-1 ${isMe
                                                    ? msg.status === 'failed'
                                                        ? "justify-end text-red-600"
                                                        : "justify-end text-white opacity-70"
                                                    : "justify-start text-gray-400"
                                                    }`}
                                            >
                                                <span>{msg.time}</span>
                                                {isMe && MessageStatusIcon && (
                                                    <MessageStatusIcon status={msg.status} />
                                                )}
                                                {/* Fallback status icon if MessageStatusIcon is not provided */}
                                                {isMe && !MessageStatusIcon && (
                                                    <>
                                                        {msg.status === 'failed' ? (
                                                            <X className="w-3 h-3 text-red-500" />
                                                        ) : msg.status === 'sending' ? (
                                                            <Loader2 className="w-3 h-3 animate-spin opacity-70" />
                                                        ) : msg.status === 'delivered' ? (
                                                            <CheckCheck className="w-3 h-3 opacity-70" />
                                                        ) : msg.status === 'sent' ? (
                                                            <Check className="w-3 h-3 opacity-70" />
                                                        ) : (
                                                            <CheckCheck className="w-3 h-3 opacity-70" />
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                        </div>

                                        {/* Failed Message Retry Option */}
                                        {/* {isMe && msg.status === 'failed' && (
                                            <div className="mt-1 text-right">
                                                <button
                                                    className="text-xs text-red-600 hover:text-red-800 underline"
                                                    onClick={() => {
                                                        // Add retry logic here
                                                        console.log('Retry message:', msg.id);
                                                    }}
                                                >
                                                    Retry
                                                </button>
                                            </div>
                                        )} */}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                })
            )}
        </div>
    );
}

interface Message {
    id: number;
    sender: 'me' | 'other';
    name: string;
    text: string;
    time: string;
    status?: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
    isTemplate?: boolean;
    templateData?: any;
    headerImage?: string;
}

interface ChatSectionProps {
    isWhatsApp: boolean;
    initialMessages: any[];
    contactId: number;
    canSendCustomMessage: boolean;
    contactData: any
}


function ChatSection({ isWhatsApp, initialMessages, contactId, canSendCustomMessage, contactData }: ChatSectionProps) {
    const [messages, setMessages] = useState<any[]>([]);
    const [input, setInput] = useState('');
    const [fromPopOverOpen, setFromPopOverOpen] = useState(false)
    const [toPopOverOpen, setToPopOverOpen] = useState(false)
    const [showEmojiPicker, setShowEmojiPicker] = useState(false)
    const [loading, setIsLoading] = useState(false);
    // const fileInputFromDeviceRef = useRef<HTMLInputElement | null>(null);
    const emojis = [
        "😀", "😃", "😄", "😁", "😅", "😂", "🤣", "😊", "😍", "🥰",
        "😘", "😎", "🤩", "🤔", "😏", "🙄", "😢", "😭", "😡", "🤯",
        "👍", "👎", "👏", "🙌", "🤝", "🙏", "👌", "✌️", "🤞", "👊",
        "❤️", "💔", "💕", "💖", "💯", "🔥", "⭐", "🌟", "⚡", "🌈",
        "🎉", "🥳", "🍀", "☀️", "🌙", "🌍", "📞", "💬", "✅", "❌"
    ];

    // Store states
    const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)
    const setIsAnyThingChangedInContactDetails = useContactStore((state) => state.setIsAnyThingChangedInContactDetails)
    const selectedWhatsAppTemplate = useContactStore((state) => state.selectedWhatsAppTemplate)
    const setSelectedWhatsAppTemplate = useContactStore((state) => state.setSelectedWhatsAppTemplate)

    // Modal states
    const [openStartWithTemplateModal, setOpenStartWithTemplateModal] = useState(false)
    const [openStartWithTemplate, setOpenStartWithTemplate] = useState(false)
    const [templateList, setTemplateList] = useState([])
    const [templateSend, setTemplateSend] = useState(false)

    // Phone numbers
    const SMSfromNumbersArray = ["+12183046617"]
    // const SMStoNumbersArray = ["+919019095749"]
    const WHATSAPPfromNumbersArray = ["+14155238886"]
    // const WHATSAPPtoNumbersArray = ["+918105231859"]

    const handleEmojiClick = (emoji: string) => {
        setInput(input + emoji);
    };

    // Enhanced payload validation for templates
    const isPayloadValid = (payload: any) => {
        return (
            payload.type?.trim() !== "" &&
            payload.contact_id !== null &&
            payload.contact_id !== undefined &&
            payload.contact_id !== 0 &&
            payload.phone_no !== null &&
            (payload.message?.trim() !== "" || payload.template_data)
        )
    }

    // Prepare WhatsApp template message payload
    const prepareTemplatePayload = (templateData: any) => {
        const payload: any = {
            type: "WHATSAPP",
            contact_id: contactId,
            phone_no: contactData?.phone_no.replace(/\D/g, ""),
            template_id: templateData.id,
            message: templateData.preview_text
        };

        return payload;
    };

    // Create message object for UI display
    const createMessageFromTemplate = (templateData: any, messageId: number): Message => {
        const displayText = templateData.preview_text || templateData.body || "Template message";
        return {
            id: messageId,
            sender: 'me',
            name: 'You',
            text: displayText,
            time: new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
            }),
            status: 'sending',
            isTemplate: true,
            templateData: templateData,
            headerImage: templateData.header?.image ? `data:${templateData.header.image.mimeType};base64,${templateData.header.image.data}` : undefined
        };
    };

    // Update message status
    const updateMessageStatus = (messageId: number, status: Message['status']) => {
        setMessages((prev) => {
            return prev.map((group) => ({
                ...group,
                messages: group.messages.map((msg: Message) =>
                    msg.id === messageId ? { ...msg, status } : msg
                )
            }));
        });
    };

    // Add message to chat
    const addMessageToChat = (newMessage: Message) => {
        setMessages((prev) => {
            const today = new Date().toDateString();
            const existingDateGroup = prev.find((group) =>
                new Date(group.date).toDateString() === today
            );

            if (existingDateGroup) {
                return prev.map((group) =>
                    new Date(group.date).toDateString() === today
                        ? { ...group, messages: [...group.messages, newMessage] }
                        : group
                );
            } else {
                return [...prev, {
                    date: new Date(),
                    messages: [newMessage]
                }];
            }
        });
    };

    // Handle template send
    const handleTemplateSend = async () => {
        if (!selectedWhatsAppTemplate) {
            toast.error('Please select a template first!', { duration: 3000 });
            return;
        }

        const messageId = Date.now();
        const templateMessage = createMessageFromTemplate(selectedWhatsAppTemplate, messageId);
        const templatePayload = prepareTemplatePayload(selectedWhatsAppTemplate);

        console.log('Sending template payload:', templatePayload);

        // Add message to UI immediately
        addMessageToChat(templateMessage);
        setIsLoading(true);

        try {
            // Validate payload
            if (!isPayloadValid(templatePayload)) {
                console.error('Invalid template payload:', templatePayload);
                throw new Error('Invalid template payload');
            }

            // Send template message
            await sendMessage(templatePayload);

            // Update message status to sent
            updateMessageStatus(messageId, 'sent');

            // Simulate delivery status (you can replace with actual webhook/polling)
            setTimeout(() => updateMessageStatus(messageId, 'delivered'), 2000);

            setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails);
            toast.success('Template message sent successfully!', { duration: 3000 });

            // Clear selected template and close modals
            setSelectedWhatsAppTemplate(null as any);
            setOpenStartWithTemplate(false);
            setOpenStartWithTemplateModal(false);

        } catch (error) {
            console.error('Error sending template:', error);
            updateMessageStatus(messageId, 'failed');
            toast.error('Failed to send template message!', { duration: 3000 });
        } finally {
            setIsLoading(false);
        }
    };

    // Regular message send (existing functionality)
    const handleSend = async (number: string) => {
        if (!input.trim()) return;

        const messageId = Date.now();
        const request = {
            type: isWhatsApp ? "WHATSAPP" : "SMS",
            contact_id: contactId,
            // phone_no: isWhatsApp ? '+918105231859' : '+919019095749',
            phone_no: number,
            message: input
        };

        if (isPayloadValid(request)) {
            const newMessage: Message = {
                id: messageId,
                sender: 'me',
                name: 'You',
                text: input.trim(),
                time: new Date().toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                }),
                status: 'sending'
            };

            addMessageToChat(newMessage);
            setIsLoading(true);

            try {
                await sendMessage(request);
                updateMessageStatus(messageId, 'sent');

                // Simulate delivery status
                setTimeout(() => updateMessageStatus(messageId, 'delivered'), 2000);

                setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails);
                toast.success('Message sent successfully!', { duration: 3000 });
            } catch (error) {
                console.error('Error sending message:', error);
                updateMessageStatus(messageId, 'failed');
                toast.error('Failed to send message!', { duration: 3000 });
            } finally {
                setIsLoading(false);
            }

            setInput('');
        } else {
            toast.error('Please check your message details!', { duration: 3000 });
        }
    };

    // File handling (existing functionality)
    // const handleDeviceUploadClick = () => {
    //     fileInputFromDeviceRef.current?.click();
    // };

    // const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    //     const files = event.target.files;
    //     if (files && files.length > 0) {
    //         console.log("Selected file(s):", files);
    //         const formData = new FormData();
    //         formData.append("file", files[0]);
    //         // Handle file upload logic here
    //     }
    // };

    // Message status icon component
    const MessageStatusIcon = ({ status }: { status?: Message['status'] }) => {
        switch (status) {
            case 'sending':
                return <Loader2 className="w-3 h-3 animate-spin opacity-70" />;
            case 'sent':
                return <Check className="w-3 h-3 opacity-70" />;
            case 'delivered':
                return <CheckCheck className="w-3 h-3 opacity-70" />;
            case 'read':
                return <CheckCheck className="w-3 h-3 text-blue-500" />;
            case 'failed':
                return <X className="w-3 h-3 text-red-500" />;
            default:
                return null;
        }
    };

    useEffect(() => {
        setMessages(
            [...initialMessages]
                .reverse()
                .map((group: any) => ({
                    ...group,
                    messages: [...group.messages].reverse(),
                }))
        );
    }, [initialMessages]);

    // Listen for template selection and auto-send
    useEffect(() => {
        if (selectedWhatsAppTemplate && openStartWithTemplate === false && templateSend) {
            // Template was prepared, now send it
            handleTemplateSend();
        }
    }, [selectedWhatsAppTemplate]);

    return (
        <>
            <div className="sticky top-0 bg-white p-3 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center font-semibold text-white text-sm">
                        U
                    </div>
                    <span className="text-sm font-medium">{contactData?.phone_no.replace(/\D/g, "")}</span>
                </div>

                <div className="flex items-center gap-6 text-sm text-gray-500 flex-wrap lg:justify-end">
                    {/* From */}
                    <Popover open={fromPopOverOpen} onOpenChange={setFromPopOverOpen}>
                        <PopoverTrigger asChild>
                            <button className="flex items-center gap-2 hover:text-gray-700 w-30 justify-between">
                                <div className="flex items-center gap-1">
                                    <span>From: </span>
                                    <span className="font-medium text-gray-800">{isWhatsApp ? '14155238886' : '12183046617'}</span>
                                </div>
                            </button>
                        </PopoverTrigger>
                        <PopoverContent className="w-40 flex flex-col gap-1">
                            {(isWhatsApp ? WHATSAPPfromNumbersArray : SMSfromNumbersArray).map((num) => (
                                <span
                                    key={num}
                                    onClick={() => { setFromPopOverOpen(false) }}
                                    className="text-sm cursor-pointer hover:text-muted-foreground border-b p-2"
                                >
                                    {num}
                                </span>
                            ))}
                        </PopoverContent>
                    </Popover>

                    {/* To */}
                    <Popover open={toPopOverOpen} onOpenChange={setToPopOverOpen}>
                        <PopoverTrigger asChild>
                            <button className="flex items-center gap-1 hover:text-gray-700 w-30 justify-between flex-wrap">
                                <div className="flex items-center gap-1">
                                    <span>To: </span>
                                    <span className="font-medium text-gray-800">{contactData?.phone_no.replace(/\D/g, "")}</span>
                                </div>
                            </button>
                        </PopoverTrigger>
                        <PopoverContent className="w-40 flex flex-col gap-1">
                            {([contactData?.phone_no.replace(/\D/g, "")]).map((num) => (
                                <span
                                    key={num}
                                    onClick={() => { setToPopOverOpen(false) }}
                                    className="text-sm cursor-pointer hover:text-muted-foreground border-b p-2"
                                >
                                    {num}
                                </span>
                            ))}
                        </PopoverContent>
                    </Popover>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-4 bg-white">
                <MessagesList
                    messages={messages}
                    initialMessages={initialMessages}
                    isWhatsApp={isWhatsApp}
                    MessageStatusIcon={MessageStatusIcon}
                />
            </div>


            {!isWhatsApp || (canSendCustomMessage && isWhatsApp && contactData.dnd_whatsapp !== 1) ? (
                contactData.dnd_sms === 1 ? (<div className="text-center text-gray-500 text-sm">You are on Do Not Disturb mode. You can't send messages.</div>) : (
                    <div className="sticky bottom-0 bg-white border-t p-3 flex flex-wrap sm:flex-nowrap items-center gap-2">
                        <Popover open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
                            <PopoverTrigger asChild>
                                <div data-popover-trigger>
                                    <Button variant="ghost" size="icon">
                                        <Smile className="w-5 h-5" />
                                    </Button>
                                </div>
                            </PopoverTrigger>
                            <PopoverContent className="w-full h-[calc(100vh-300px)] overflow-y-scroll">
                                <div className="grid grid-cols-5 gap-2 p-2">
                                    {emojis.map(emoji => (
                                        <Button
                                            key={emoji}
                                            className="p-2 hover:bg-gray-100 rounded text-lg transition-colors"
                                            variant="ghost"
                                            onClick={() => {
                                                handleEmojiClick(emoji);
                                                setShowEmojiPicker(false);
                                            }}
                                        >
                                            {emoji}
                                        </Button>
                                    ))}
                                </div>
                            </PopoverContent>
                        </Popover>

                        <input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSend(contactData?.phone_no.replace(/\D/g, ""))}
                            className="flex-1 text-sm px-4 py-2 border border-gray-200 rounded-md focus:outline-none w-auto sm:w-auto"
                            placeholder="Start typing..."
                        />

                        {/* <Popover>
                            <PopoverTrigger asChild>
                                <img
                                    src="/images/ClientInfoIcons/linkIcon1.svg"
                                    alt="linkIcon"
                                    className="w-4 h-4 cursor-pointer"
                                />
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" side="top" align="end">
                                <div className="flex flex-col gap-2">
                                    <div
                                        className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4"
                                        onClick={handleDeviceUploadClick}
                                    >
                                        <img src={uploadFromDeviceIcon} alt="Upload From Device" />
                                        <span className="text-xs font-semibold">Upload from Device</span>
                                    </div>

                                    <input
                                        type="file"
                                        ref={fileInputFromDeviceRef}
                                        className="hidden"
                                        onChange={handleFileChange}
                                    />

                                    <div
                                        className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4"
                                        onClick={() => {
                                            console.log("Open media storage picker");
                                        }}
                                    >
                                        <img src={uploadFromMediaIcon} alt="Upload From Media" />
                                        <span className="text-xs font-semibold">Upload from Media Storage</span>
                                    </div>
                                </div>
                            </PopoverContent>
                        </Popover> */}

                        <button onClick={() => handleSend(contactData?.phone_no.replace(/\D/g, ""))} disabled={input === ''}>
                            {loading ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                                <>
                                    {input.trim() === '' ? (
                                        <img src="/images/ClientInfoIcons/send.svg" alt="send" className="w-4 h-4" />
                                    ) : (
                                        <img src="/images/ClientInfoIcons/papersend.svg" alt="send" className="w-4 h-4" />
                                    )}
                                </>
                            )}
                        </button>
                    </div>
                )
            ) : (
                contactData.dnd_whatsapp === 1 ? (<div className="text-center text-gray-500 text-sm">You are on Do Not Disturb mode. You can't send messages.</div>) : (
                    <div className="sticky bottom-0 bg-white border-t p-3 flex flex-wrap sm:flex-nowrap items-center gap-2">
                        <div className="flex items-center justify-between w-full" onClick={() => setOpenStartWithTemplateModal(true)}>
                            <p className="font-semibold text-xs">Please make sure to use the template before starting a chat.</p>
                            <p className="text-xs text-[var(--crm-btn-color)] cursor-pointer font-semibold">Use Template</p>
                        </div>
                    </div>
                ))
            }


            <StartWithTemplateModal
                open={openStartWithTemplateModal}
                setOpen={setOpenStartWithTemplateModal}
                setOpenTemplateEdit={setOpenStartWithTemplate}
                setTemplateList={setTemplateList}
                templateList={templateList}
            />
            <WhatsAppTemplatePopup
                open={openStartWithTemplate}
                setOpen={setOpenStartWithTemplate}
                setTemplateSend={setTemplateSend}
            />
        </>
    );
}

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
}

type EmailHistoryProps = {
    groupedEmails: any;
    onDelete?: (id: string) => void;
    activeTab?: string
    showCreationModel?: boolean;
    setOpenConfirmDelete: any
    refreshData: any
    searchEmailLogs: any
    toEmail: any
}

function groupEmailsByMonth(data: any) {
    return data.reduce((acc: Record<string, Email[]>, email: any) => {
        // Format month-year as "Jan, 2025"
        const dateObj = new Date(email.sent_at);
        const monthYear = dateObj.toLocaleString("en-US", {
            month: "short",
            year: "numeric",
        });

        // Prepare transformed object
        const formattedEmail = {
            id: String(email.id),
            author: `${email.contact?.first_name || ""} ${email.contact?.last_name || ""}`.trim(),
            avatar:
                email.contact?.profile ||
                "",
            subject: email.subject,
            content: email.body,
            date: email.formatted_sent_at,
            tagCount: email.attachments?.length || undefined,
            isStarred: email.is_favorite || false,
            isImportant: email.is_important || false,
            emails: {
                to: email.to_email,
                cc: email.cc,
                bcc: email.bcc
            },
            email: email?.contact?.email,
            contactId: email?.contact?.id
        };

        // Add into the correct month-year group
        if (!acc[monthYear]) {
            acc[monthYear] = [];
        }
        acc[monthYear].push(formattedEmail);

        return acc;
    }, {});
}

const handlePrint = (printContent: any) => {
    if (!printContent) return;

    const printWindow = window.open("", "_blank", "width=800,height=600");
    if (printWindow) {
        printWindow.document.write(`
  <html>
    <head>
      <title>Print</title>
      <style>
        /* You can add Tailwind classes or custom styles here */
        body { font-family: sans-serif; padding: 20px; }
      </style>
    </head>
    <body>
      ${printContent.innerHTML}
    </body>
  </html>
`);
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
        printWindow.close();
    }
}

function EmailCard({ email, onDelete, refreshData }: { email: any; onDelete?: (id: string) => void, refreshData: any }) {
    const [expanded, setExpanded] = useState(false);
    const emailCardRef = useRef<HTMLDivElement>(null);
    const handleEmailStar = async (id: any, isStarred: number) => {
        try {
            await updateEmailLog(id, { is_favorite: isStarred, is_read: 1 })
            refreshData()
            toast.success(`Email marked as ${isStarred === 1 ? 'favorite' : 'normal'}.`, { duration: 3000 })
        } catch (error) {
            toast.error('Failed to star email!', { duration: 3000 })
        }
    }

    return (
        <div
            key={email.id}
            className="flex flex-col gap-2 border rounded-xl shadow-sm hover:shadow-md transition-all bg-white cursor-pointer"
            onClick={() => setExpanded((prev) => !prev)}
        >
            {/* Top Section */}
            <div className="flex flex-row gap-2 items-start justify-between p-4 w-full">
                <div className="flex flex-col gap-1 w-full">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                            <Avatar className='w-6 h-6'>
                                <AvatarImage src={email.avatar} />
                                {/* <AvatarFallback className={`font-bold ${fallBackColorClasses[Math.floor(Math.random() * fallBackColorClasses.length)]} text-xs`}>{opportunity.contact.first_name.split('')[0]}</AvatarFallback> */}
                                <AvatarFallback className={`font-bold text-xs`}>
                                    {email.author?.charAt(0)}
                                </AvatarFallback>
                            </Avatar>
                            <span className="truncate">{email.author}</span>

                            {email.isStarred ? (
                                <img
                                    src="/images/ClientInfoIcons/fullstar.svg"
                                    alt="Important"
                                    className="w-4 h-4"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleEmailStar(email.id, 0);
                                    }}
                                />
                            ) : (<img
                                src="/images/ClientInfoIcons/emptystar.svg"
                                alt="Starred"
                                className="w-4 h-4"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleEmailStar(email.id, 1);
                                }}
                            />)}
                            {email.tagCount && (
                                <span className="flex items-center gap-1 bg-blue-100 text-blue-600 text-[10px] font-semibold px-1.5 py-0.5 rounded-full">
                                    <img
                                        src="/images/ClientInfoIcons/linkicon.svg"
                                        alt="Linked Tags"
                                        className="w-3 h-3"
                                    />
                                    {email.tagCount.toString().padStart(2, "0")}
                                </span>
                            )}
                        </div>

                        <span className="text-xs text-[#535862]">{email.date}</span>
                    </div>
                    {!expanded && (
                        <>
                            <p className="text-sm font-semibold text-gray-800 truncate sm:whitespace-normal">
                                {email.subject}
                            </p>
                            <p
                                className={`text-sm text-gray-600 ${expanded ? "" : "line-clamp-2 sm:line-clamp-none"
                                    }`}
                            >
                                {email.content && email.content.length > 100 ? email.content.slice(0, 100) + "..." : email.content}
                            </p>

                        </>
                    )}
                </div>

                <button
                    className="text-gray-400 hover:text-red-500"
                    onClick={(e) => {
                        e.stopPropagation(); // prevent expand toggle
                        onDelete?.(email.id);
                    }}
                >
                    <Trash2 className="w-4 h-4" />
                </button>
            </div>

            {expanded && (
                <div
                    className="px-4 pb-4 text-sm text-gray-700 h-[257px] ml-6 mt-[-20px]"
                    onClick={(e) => e.stopPropagation()} // ✅ prevent bubbling to parent
                >
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 my-5">
                            <span className="text-lg">{email.subject}</span>
                            <img src={ShiftRightIcon} alt="" className="w-4 h-4" />
                        </div>
                        <img src={PrinterIcon} alt="" className="w-6 h-6" onClick={(e) => {
                            e.stopPropagation();
                            handlePrint(emailCardRef.current);
                        }} />
                    </div>

                    <div className="flex gap-2">
                        {/* <img
                            src={email.avatar}
                            alt={email.author || "Avatar"}
                            className="w-8 h-8 rounded-full"
                        /> */}
                        <Avatar className='w-6 h-6'>
                            <AvatarImage src={email.avatar} />
                            {/* <AvatarFallback className={`font-bold ${fallBackColorClasses[Math.floor(Math.random() * fallBackColorClasses.length)]} text-xs`}>{opportunity.contact.first_name.split('')[0]}</AvatarFallback> */}
                            <AvatarFallback className={`font-bold text-xs`}>
                                {email.author?.charAt(0)}
                            </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col" ref={emailCardRef}>
                            <div>
                                <span className="font-extrabold">{email.author}</span>
                                <span className="text-gray-500 font-semibold"> &lt;{email.email}&gt;</span>
                            </div>

                            <div className="flex items-center gap-2">
                                <span className="text-gray-500 font-semibold">to me</span>

                                <Popover>
                                    <PopoverTrigger asChild>
                                        <button
                                            className="p-0 bg-transparent border-none cursor-pointer"
                                            onClick={(e) => e.stopPropagation()} // ✅ avoid bubbling
                                        >
                                            <img src={DownArrow} alt="" className="w-3 h-3 mt-1" />
                                        </button>
                                    </PopoverTrigger>

                                    <PopoverContent
                                        className="w-auto"
                                        onClick={(e) => e.stopPropagation()} // ✅ prevent closing parent on click inside
                                        align="start"
                                    >
                                        <span className="text-gray-500 font-semibold flex flex-col">
                                            <div className="flex items-center gap-2">
                                                to: <span className="text-black font-normal">{email?.emails?.to}</span>
                                            </div>

                                            {email.emails?.cc && (
                                                <div className="flex items-center gap-2">
                                                    cc: <span className="text-black font-normal">{email?.emails?.cc}</span>
                                                </div>
                                            )}
                                            {email.emails?.bcc && (
                                                <div className="flex items-center gap-2">
                                                    bcc: <span className="text-black font-normal">{email?.emails?.bcc}</span>
                                                </div>
                                            )}
                                        </span>
                                    </PopoverContent>
                                </Popover>
                            </div>
                            <p className="my-5">
                                {email.content}
                            </p>
                        </div>
                    </div>

                    {/* <p className="my-5">
                        {email.content}
                    </p> */}
                </div>
            )}

        </div>
    );
}

function EmailHistory({ groupedEmails, onDelete, activeTab, showCreationModel, setOpenConfirmDelete, refreshData, searchEmailLogs, toEmail }: EmailHistoryProps) {
    const isEmpty =
        Object.keys(groupedEmails).length === 0 ||
        Object.values(groupedEmails).every((emails: any) => emails.length === 0);

    if (isEmpty) {
        return (
            <div>
                {showCreationModel && <CreationModel mode={activeTab} refreshData={refreshData} profileData={{ toEmail }} />}
                <div className="rounded-xl p-4 text-center text-sm text-gray-500">
                    No email history available.
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6">
            {showCreationModel && <CreationModel mode={activeTab} refreshData={refreshData} profileData={{ toEmail }} />}
            {Object.keys(groupedEmails).length === 0 ? (
                <div className="text-center text-sm text-gray-500 py-6">
                    No emails found
                </div>
            ) : (
                Object.entries(groupedEmails).map(([month, emails]: [any, any]) => {
                    // 👇 filter emails by author, subject, or content
                    const filteredEmails = emails.filter((email: any) =>
                        email.author.toLowerCase().includes(searchEmailLogs.toLowerCase()) ||
                        email.subject.toLowerCase().includes(searchEmailLogs.toLowerCase()) ||
                        email.content.toLowerCase().includes(searchEmailLogs.toLowerCase())
                    );

                    if (filteredEmails.length === 0) return <NoResultFound />;

                    return (
                        <div key={month} className="space-y-3">
                            <h4 className="text-sm font-medium text-gray-500">{month}</h4>
                            {filteredEmails.map((email: any) => (
                                <EmailCard
                                    key={email.id}
                                    email={email}
                                    onDelete={() => {
                                        setOpenConfirmDelete(true);
                                        onDelete?.(email.id);
                                    }}
                                    refreshData={refreshData}
                                />
                            ))}
                        </div>
                    );
                })
            )}

        </div>
    );
}

const DatePickerInput = ({
    control,
    name,
    label,
    placeholder = "Pick a date",
}: {
    control: any;
    name: string;
    label?: string;
    placeholder?: string;
}) => {
    return (
        <Controller
            control={control}
            name={name}
            render={({ field }) => {
                const dateValue: Date | undefined =
                    field.value instanceof Date
                        ? field.value
                        : typeof field.value === "string" && field.value !== ""
                            ? new Date(field.value)
                            : undefined;

                return (
                    <FormItem className="flex flex-col">
                        {label && <FormLabel>{label}</FormLabel>}
                        <Popover>
                            <PopoverTrigger asChild>
                                <FormControl>
                                    <Button
                                        variant="outline"
                                        className={cn(
                                            "w-full pl-3 text-left font-normal",
                                            !dateValue && "text-muted-foreground"
                                        )}
                                    >
                                        {dateValue ? format(dateValue, "PPP") : <span>{placeholder}</span>}
                                        <img
                                            src="/images/clientdetail/calenderIcon.svg"
                                            alt="calendar icon"
                                            className="ml-auto h-4 w-4 "
                                        />
                                    </Button>
                                </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                                <Calendar mode="single" selected={dateValue} onSelect={field.onChange} initialFocus />
                            </PopoverContent>
                        </Popover>
                        <FormMessage />
                    </FormItem>
                );
            }}
        />
    );
};

// type FormValues = {
//     expectedClosingDate?: Date;
//     estimatedMoveInDate?: Date;
//     intendedClosingDay?: Date;
//     notesModifiedDate?: Date;
//     tags: number[];
//     attachment?: string
// };

type FormValues = {
    primaryContactName: string;
    primaryEmail: string;
    primaryPhoneNo: string;
    additionalContacts: number[];
    opportunityName: string;
    pipelineId: number | null;
    stageId: number | null;
    statusId: number | null;
    opportunityValue: string;
    ownerId: number | null;
    followerId: number | null;
    businessName: string;
    opportunitySource: string;
    tags: number[];
    industryTypeId: number | null;
    followUpId: number | null;
    expectedClosingDate: string | null;
    estimatedMoveInDate: string | null;
    industry: string | null;
    priority: string | null;
    interestedId: number | null;
    intendedClosingDay: string | null;
    notesModifiedDate: string | null;
    attachment?: File | null;
};

type OpportunityDetailProps = {
    data: any;
};

function normalizeOpportunityData(apiData: any): FormValues {
    if (!apiData) {
        return {
            primaryContactName: "",
            primaryEmail: "",
            primaryPhoneNo: "",
            additionalContacts: [],
            opportunityName: "",
            pipelineId: null,
            stageId: null,
            statusId: null,
            opportunityValue: "",
            ownerId: null,
            followerId: null,
            businessName: "",
            opportunitySource: "",
            tags: [],
            industryTypeId: null,
            followUpId: null,
            expectedClosingDate: null,
            estimatedMoveInDate: null,
            industry: null,
            priority: null,
            interestedId: null,
            intendedClosingDay: null,
            notesModifiedDate: null,
            attachment: null,
        };
    }

    return {
        primaryContactName: apiData?.contact
            ? `${apiData.contact.first_name || ''} ${apiData.contact.last_name || ''}`.trim()
            : "",
        primaryEmail: apiData?.email ?? "",
        primaryPhoneNo: apiData?.phone_no ?? "",
        additionalContacts: apiData?.additional_contacts?.map((c: any) => c.id) ?? [],

        opportunityName: apiData?.opportunity_name ?? "",
        pipelineId: apiData?.pipeline?.id ?? apiData?.pipline_id ?? null,
        // stageId: apiData?.stage?.id ?? apiData?.opportunity_stage_id ?? null,
        stageId: (
            apiData?.stage?.id ??
            apiData?.opportunity_stage_id ??
            apiData?.opportunityStage?.id ??
            null
        ),

        // statusId: apiData?.status?.id ?? apiData?.opportunity_status_id ?? null,
        statusId: (apiData?.status?.id ??
            apiData?.opportunity_status_id ??
            apiData?.opportunityStatus?.id ??
            null),

        opportunityValue: apiData?.opportunity_value ?? "",
        ownerId: apiData?.owner?.id ?? null,
        // followerId: apiData?.follower?.id ?? null,
        followerId: (apiData?.follower?.id ??
            (Array.isArray(apiData.followers) && apiData.followers.length > 0
                ? apiData.followers[0].id
                : null)),
        businessName: apiData?.business_name ?? "",
        opportunitySource: apiData?.opportunity_source ?? "",

        tags: apiData?.tags?.map((t: any) => t.id) ?? [],

        industryTypeId: apiData?.industry_type?.id ?? apiData?.industryType?.id ?? null,
        followUpId: apiData?.follow_up?.id ?? apiData?.followUp?.id ?? null,
        expectedClosingDate: apiData?.expected_closing_date ?? null,
        estimatedMoveInDate: apiData?.contact?.estimated_move_in ?? null,
        industry: apiData?.industry?.name ?? null,
        priority: apiData?.priority ?? null,
        interestedId: apiData?.interested?.id ?? null,
        intendedClosingDay: apiData?.intended_closing_day ?? null,
        notesModifiedDate: apiData?.notes_modified_date ?? null,
        attachment: null,
    };
}

function EmployeeSelectPopover({ employees, field }: { employees: any[], field: any }) {
    const [selectedEmployee, setSelectedEmployee] = useState<number | null>(field.value ?? null)

    const toggleEmployee = (empId: number) => {
        if (selectedEmployee === empId) {
            setSelectedEmployee(null)
            field.onChange(null)
        } else {
            setSelectedEmployee(empId)
            field.onChange(empId)
        }
    }

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button type="button" variant="outline" className="w-full justify-between">
                    {selectedEmployee
                        ? `${employees.find((emp) => emp.id === selectedEmployee)?.first_name ?? ""} ${employees.find((emp) => emp.id === selectedEmployee)?.last_name ?? ""}`
                        : <span className="text-slate-500">Select Follower</span>}
                </Button>
            </PopoverTrigger>

            <PopoverContent
                align="start"
                sideOffset={4}
                style={{ width: "var(--radix-popover-trigger-width)" }}
                className="p-2 max-h-[200px] overflow-y-auto"
            >
                <div className="flex flex-col gap-2">
                    {employees.length > 0 ? (
                        employees.map((emp) => (
                            <label key={emp.id} className="flex items-center space-x-2 cursor-pointer">
                                <Checkbox
                                    checked={selectedEmployee === emp.id}
                                    onCheckedChange={() => toggleEmployee(emp.id)}
                                    className="h-5 w-5 border border-gray-300"
                                />
                                <span className="text-sm">{emp.first_name} {emp.last_name}</span>
                            </label>
                        ))
                    ) : (
                        <p className="text-sm text-gray-500">No Data Found</p>
                    )}
                </div>
            </PopoverContent>
        </Popover>
    )
}

const DocumentModel = ({ field }: { field: any }) => {
    const fileRef = useRef<HTMLInputElement | null>(null)
    const [file, setFile] = useState<File | null>(null)
    const [isDragging, setIsDragging] = useState(false)

    const [progress, setProgress] = useState<number>(0)
    const [timeRemaining, setTimeRemaining] = useState<string>("")
    const [isSimulating, setIsSimulating] = useState(false)

    const simulateProgress = () => {
        setProgress(0)
        setIsSimulating(true)
        let current = 0
        const totalTime = 3000 // 3 seconds simulation
        const interval = 200
        const steps = totalTime / interval
        const increment = 100 / steps
        let elapsed = 0

        const timer = setInterval(() => {
            current += increment
            elapsed += interval
            setProgress(Math.min(100, Math.round(current)))
            const remaining = Math.max(0, Math.ceil((totalTime - elapsed) / 1000))
            setTimeRemaining(`${remaining} seconds remaining`)

            if (current >= 100) {
                clearInterval(timer)
                setIsSimulating(false)
                setTimeRemaining("")
            }
        }, interval)
    }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selected = e.target.files?.[0]
        if (selected) {
            setFile(selected)
            simulateProgress()
            field.onChange(selected);
        }
    }

    const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault()
        setIsDragging(false)
        const droppedFile = e.dataTransfer.files?.[0]
        if (droppedFile) {
            setFile(droppedFile)
            simulateProgress()
        }
    }

    return (
        <div className="flex flex-col gap-4 p-2">

            {/* Upload Box */}
            <div className="rounded-md">
                <label
                    htmlFor="fileInput"
                    onDragOver={(e) => {
                        e.preventDefault()
                        setIsDragging(true)
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-lg cursor-pointer text-center text-sm space-y-2 transition ${isDragging
                        ? "border-indigo-500 bg-blue-100"
                        : "border-[var(--crm-btn-color)] bg-white"
                        }`}
                >
                    <div className="p-2 bg-white rounded-lg mb-2">
                        <img src={uploadIcon} alt="upload" className="w-16 h-16" />
                    </div>
                    <p className="text-black font-semibold">Drag your file(s) to start uploading</p>
                    <div className="flex items-center gap-2">
                        <div className="flex-1 border-1 w-[80px] border-t border-gray-100"></div>
                        <p className="text-gray-500 text-sm">OR</p>
                        <div className="flex-1 border-1 w-[80px] border-t border-gray-100"></div>
                    </div>

                    <Button
                        type="button"
                        variant="outline"
                        className="border border-gray-300"
                        onClick={() => fileRef.current?.click()}
                    >
                        Browse files
                    </Button>
                    <p className="text-[var(--crm-btn-color)] text-sm font-semibold">
                        Only support .jpg, .png, .svg and .zip files
                    </p>
                    <input
                        id="fileInput"
                        type="file"
                        accept=".jpg,.png,.svg,.zip"
                        className="hidden"
                        onChange={handleFileChange}
                        ref={fileRef}
                    />
                </label>

                {/* File Upload Progress or Preview */}
                {file && (
                    <div className="mt-4 space-y-2">
                        {isSimulating ? (
                            <div className="p-3 border rounded-lg bg-white shadow-sm">
                                <p className="text-sm text-gray-600 mb-1">
                                    Uploading... {progress}% • {timeRemaining}
                                </p>
                                <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                                    <div
                                        className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] hover:bg-[var(--crm-btnHover-color)] h-2 rounded-full transition-all"
                                        style={{ width: `${progress}%` }}
                                    />
                                </div>
                            </div>
                        ) : (
                            <div className="flex items-center justify-between p-3 border rounded-lg bg-white shadow-sm">
                                <div className="flex items-center gap-3">
                                    <img src={getFileIcons(file.name)} alt="" className="w-8 h-8" />
                                    <div>
                                        <p className="font-medium text-sm">{file.name}</p>
                                        <p className="text-xs text-gray-500">
                                            {(file.size / 1024 / 1024).toFixed(2)} MB
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => {
                                        if (fileRef.current) fileRef.current.value = ""
                                        setFile(null)
                                        setProgress(0)
                                    }}
                                    className="text-gray-400 hover:text-red-500"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}


export function OpportunityDetail({ data }: OpportunityDetailProps) {
    const [loading, setLoading] = useState(false);
    const [pipelines, setPipelines] = useState<Pipeline[]>([]);
    const [stages, setStages] = useState<Stage[]>([]);
    const [statuses, setStatuses] = useState<Status[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [tags, setTags] = useState<Tag[]>([]);
    const [industryTypes, setIndustryTypes] = useState<IndustryType[]>([]);
    const [followUps, setFollowUps] = useState<any[]>([]);
    const [industries, setIndustries] = useState<any[]>([]);
    const [interestedList, setInterestedList] = useState<any[]>([]);
    const [selectDataLoading, setSelectDataLoading] = useState(true);

    const fetchSelectData = async () => {
        try {
            setSelectDataLoading(true);
            const [pipelinesRes, statusesRes, employeesRes, contactsRes, tagsRes, industryTypesRes, followUpsRes, industriesRes, interestedRes] = await Promise.all([
                getPipelines(),
                getStatuses(),
                getEmployees(),
                getContact(),
                getTags(),
                getIndustryTypes(),
                getFollowUps(),
                getIndustries(),
                getInterested(),
            ]);
            setPipelines(pipelinesRes);
            setStatuses(statusesRes);
            setEmployees(employeesRes);
            setContacts(contactsRes);
            setTags(tagsRes);
            setIndustryTypes(industryTypesRes);
            setFollowUps(followUpsRes);
            setIndustries(industriesRes);
            setInterestedList(interestedRes);
        } catch (err) {
            console.error("Failed fetching select data: ", err);
        } finally {
            setSelectDataLoading(false);
        }
    };


    useEffect(() => {
        fetchSelectData();
    }, [open]);


    const form = useForm<FormValues>({

        defaultValues: normalizeOpportunityData(data),
    });
    const { control, watch, setValue, reset, handleSubmit } = form;

    const pipelineId = watch("pipelineId");

    useEffect(() => {
        if (pipelineId) {
            getOpportunityStages(pipelineId)
                .then((res) => {
                    // If current opportunityStage not in res, add it manually
                    const currentStageId = data?.opportunityStage?.id;
                    let updatedStages = res || [];

                    if (
                        currentStageId &&
                        !updatedStages.find((stage: Stage) => stage.id === currentStageId)
                    ) {
                        updatedStages = [...updatedStages,
                        { id: currentStageId, name: data.opportunityStage.name || "Current Stage" }
                        ];
                    }

                    setStages(updatedStages);
                })
                .catch(() => setStages([]));
        } else {
            setStages([]);
        }
    }, [pipelineId, data?.opportunityStage]);


    const selectedTags = watch("tags");
    const additionalContactsSelected = watch("additionalContacts");


    // useEffect(() => {
    //     if (data && Object.keys(data).length > 0) {
    //         setLoading(true);
    //         if (!selectDataLoading) {
    //             const normalizedData = normalizeOpportunityData(data);
    //             reset(normalizedData);
    //             setLoading(false);
    //         }
    //     }
    // }, [data, reset, selectDataLoading]);
    useEffect(() => {
        setLoading(true);
        if (
            data &&
            !selectDataLoading &&
            Object.keys(data).length > 0
        ) {
            reset(normalizeOpportunityData(data))
            setLoading(false);
        }
    }, [data, reset, selectDataLoading, stages])


    const toggleTag = (tagId: number) => {
        const newTags = selectedTags.includes(tagId)
            ? selectedTags.filter((id) => id !== tagId)
            : [...selectedTags, tagId];
        setValue("tags", newTags);
    };
    const toggleAdditionalContact = (contactId: number) => {
        let newContacts = additionalContactsSelected ?? [];
        if (newContacts.includes(contactId)) {
            newContacts = newContacts.filter((id) => id !== contactId);
        } else {
            if (newContacts.length < 10) newContacts.push(contactId);
        }
        setValue("additionalContacts", newContacts);
    };

    function mapFormToPayload(values: FormValues) {
        const payload: any = {
            opportunity_name: values.opportunityName,
            opportunity_value: values.opportunityValue,
            pipline_id: values.pipelineId,
            opportunity_stage_id: values.stageId,
            opportunity_status_id: values.statusId,
            owner_id: values.ownerId,
            follower_id: values.followerId,
            business_name: values.businessName,
            opportunity_source: values.opportunitySource,
            tag_ids: values.tags,
            industry_type_id: values.industryTypeId,
            follow_up_id: values.followUpId,
            expected_closing_date: values.expectedClosingDate,
            industry: values.industry,
            priority: values.priority,
            interested_id: values.interestedId,
            intended_closing_day: values.intendedClosingDay,
            notes_modified_date: values.notesModifiedDate,
            _method: "PUT",
            contact_id: data?.contact?.id,
            additional_contact_ids: values.additionalContacts,
        };

        if (values.attachment) {
            const formData = new FormData();
            Object.entries(payload).forEach(([key, value]) => {
                if (value !== null && value !== undefined) {
                    if (Array.isArray(value)) {
                        value.forEach(v => formData.append(`${key}[]`, v));
                    } else {
                        formData.append(key, value as any);
                    }
                }
            });
            formData.append("attachment", values.attachment);
            return formData;
        }

        return payload;
    }
    // console.log(data.id, 'data.id');

    const onSubmit = async (values: FormValues) => {
        try {
            setLoading(true);
            const payload = mapFormToPayload(values);
            await updateOpportunity(data.id, payload);
            // alert("Opportunity updated successfully ✅");
            console.log("Opportunity updated successfully ");
            toast.success("Opportunity updated successfully", { duration: 3000 });

        } catch (error) {
            const err = error as AxiosError<any>;
            console.error("Update failed:", err);

            const responseMessage =
                err.response?.data?.message ||
                "Something went wrong while updating the opportunity.";

            const fieldErrors = err.response?.data?.errors;

            if (fieldErrors && typeof fieldErrors === "object") {
                const messages = Object.values(fieldErrors)
                    .flat()
                    .filter((msg): msg is string => typeof msg === "string");

                if (messages.length > 0) {
                    messages.forEach((msg) => toast.error(msg));
                } else {
                    toast.error(responseMessage, { duration: 3000 });
                }
            } else {
                toast.error(responseMessage, { duration: 3000 });
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <FormProvider {...form}>
            <form onSubmit={handleSubmit(onSubmit)}>
                <h3 className="font-semibold text-foreground mb-4 border-b-2 border-gray-200 pb-1">
                    Contact Details
                </h3>
                {loading && (
                    <div className="fixed inset-0 bg-white bg-opacity-60 z-50 flex flex-col items-center justify-center rounded-3xl">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
                        <p className="mt-2 text-gray-600 text-sm">Loading...</p>
                    </div>
                )}
                <div className="grid grid-cols-2 gap-4 p-2">
                    <div>
                        <Controller
                            control={control}
                            name="primaryContactName"
                            render={({ field }) => (
                                <div>
                                    <Label className="text-sm mb-2">
                                        Primary Contact Name<span className="text-red-500">*</span>
                                    </Label>
                                    <Input
                                        {...field}
                                        placeholder="Enter Primary Contact Name"
                                        className="border-2"
                                    />
                                </div>
                            )}
                        />
                    </div>

                    <div>
                        <Controller
                            control={control}
                            name="primaryEmail"
                            render={({ field }) => (
                                <div>
                                    <Label className="text-sm mb-2">Primary Email</Label>
                                    <Input
                                        {...field}
                                        placeholder="Enter Primary Email"
                                        className="border-1"
                                    />
                                </div>
                            )}
                        />
                    </div>

                    <div className="space-y-2">
                        <Controller
                            control={control}
                            name="primaryPhoneNo"
                            render={({ field }) => (
                                <div className="space-y-2">
                                    <Label>Primary Phone No</Label>
                                    <div className="flex items-center border border-[#D1D5DB] rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-gray-300">
                                        <div className="flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[60px] bg-[#f8fafc]">
                                            <img
                                                src="/images/clientdetail/flagIcon.svg"
                                                alt="US Flag"
                                                className="w-5 h-5 object-contain"
                                            />
                                            <ChevronDown className="w-3 h-3 text-gray-500" />
                                        </div>
                                        <input
                                            {...field}
                                            type="tel"
                                            inputMode="numeric"
                                            placeholder="Enter Primary Phone No"
                                            className="w-full px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none border-none"
                                        />
                                    </div>
                                </div>
                            )}
                        />
                    </div>

                    <div>
                        <Label className="text-sm mb-2">Additional Contacts (Max:10)</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="w-full justify-between"
                                >
                                    {additionalContactsSelected && additionalContactsSelected.length > 0
                                        ? `${additionalContactsSelected.length} selected`
                                        : "Add Additional Contacts"}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent
                                align="start"
                                sideOffset={4}
                                style={{ width: "var(--radix-popover-trigger-width)" }}
                                className="p-2 max-h-[200px] overflow-y-auto"
                            >
                                <div className="flex flex-col gap-2">
                                    {contacts.length > 0 ? (
                                        contacts.map((contact) => (
                                            <label
                                                key={contact.id}
                                                className="flex items-center space-x-2 cursor-pointer"
                                            >
                                                <Checkbox
                                                    checked={additionalContactsSelected?.includes(contact.id) || false}
                                                    onCheckedChange={() => toggleAdditionalContact(contact.id)}
                                                    className="h-5 w-5 border border-gray-300"
                                                />
                                                <span className="text-sm">
                                                    {contact.first_name} {contact.last_name}
                                                </span>
                                            </label>
                                        ))
                                    ) : (
                                        <p className="text-sm text-gray-500">No Data Found</p>
                                    )}
                                </div>
                            </PopoverContent>
                        </Popover>
                    </div>
                </div>
                <h3 className="font-semibold text-foreground mb-4 border-b-2 border-gray-200 pb-1 mt-6">
                    Opportunity Details
                </h3>
                <div className="grid grid-cols-2 gap-4 p-2">

                    <div>
                        <Controller
                            control={control}
                            name="opportunityName"
                            render={({ field }) => (
                                <div>
                                    <Label className="text-sm mb-2">Opportunity Name</Label>
                                    <Input {...field} placeholder="Enter Opportunity Name" />
                                </div>
                            )}
                        />
                    </div>

                    <div>
                        <Label className="text-sm mb-2">Pipeline</Label>
                        <Controller
                            control={control}
                            name="pipelineId"
                            render={({ field }) => (
                                <Select onValueChange={(val) => field.onChange(Number(val))} value={String(field.value ?? "")}>
                                    <SelectTrigger className="w-full border-1">
                                        <SelectValue placeholder="Select Pipeline" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {pipelines.length > 0 ? (
                                            pipelines.map((p) => (
                                                <SelectItem key={p.id} value={String(p.id)}>
                                                    {p.name}
                                                </SelectItem>
                                            ))
                                        ) : (
                                            <SelectItem value="no-data" disabled>
                                                No Data Found
                                            </SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>

                    <div>
                        <Label className="text-sm mb-2">Stage</Label>
                        <Controller
                            control={control}
                            name="stageId"
                            render={({ field }) => (
                                <Select
                                    onValueChange={(val) => field.onChange(Number(val))}
                                    value={field.value !== null && field.value !== undefined ? String(field.value) : ""}
                                >
                                    <SelectTrigger className="w-full border-1">
                                        <SelectValue placeholder="Select Stage" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {stages.length > 0 ? (
                                            stages.map((s) => (
                                                <SelectItem key={s.id} value={String(s.id)}>
                                                    {s.name}
                                                </SelectItem>
                                            ))
                                        ) : (
                                            <SelectItem value="no-data" disabled>No Data Found</SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>

                    <div>
                        <Label className="text-sm mb-2">Status</Label>
                        <Controller
                            control={control}
                            name="statusId"
                            render={({ field }) => (
                                <Select onValueChange={(val) => field.onChange(Number(val))} value={String(field.value ?? "")}>
                                    <SelectTrigger className="w-full border-1">
                                        <SelectValue placeholder="Select Status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {statuses.length > 0 ? (
                                            statuses.map((st) => (
                                                <SelectItem key={st.id} value={String(st.id)}>
                                                    {st.status}
                                                </SelectItem>
                                            ))
                                        ) : (
                                            <SelectItem value="no-data" disabled>
                                                No Data Found
                                            </SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>

                    <div>
                        <Controller
                            control={control}
                            name="opportunityValue"
                            render={({ field }) => (
                                <div>
                                    <Label className="text-sm mb-2">Opportunity Value</Label>
                                    <Input {...field} type="number" step="0.01" />
                                </div>
                            )}
                        />
                    </div>

                    <div>
                        <Label className="text-sm mb-2">Owner</Label>
                        <Controller
                            control={control}
                            name="ownerId"
                            render={({ field }) => (
                                <Select onValueChange={(val) => field.onChange(Number(val))} value={String(field.value ?? "")}>
                                    <SelectTrigger className="w-full border-1">
                                        <SelectValue placeholder="Select Owner" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {employees.length > 0 ? (
                                            employees.map((emp) => (
                                                <SelectItem key={emp.id} value={String(emp.id)}>
                                                    {emp.first_name} {emp.last_name}
                                                </SelectItem>
                                            ))
                                        ) : (
                                            <SelectItem value="no-data" disabled>
                                                No Data Found
                                            </SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>

                    <div>
                        <Label className="text-sm mb-2">Followers</Label>
                        <Controller
                            control={control}
                            name="followerId"
                            render={({ field }) => (
                                // <Select onValueChange={(val) => field.onChange(Number(val))} value={String(field.value ?? "")}>
                                //     <SelectTrigger className="w-full border-1">
                                //         <SelectValue placeholder="Select Follower" />
                                //     </SelectTrigger>
                                //     <SelectContent>
                                //         {employees.length > 0 ? (
                                //             employees.map((emp) => (
                                //                 <SelectItem key={emp.id} value={String(emp.id)}>
                                //                     {emp.first_name} {emp.last_name}
                                //                 </SelectItem>
                                //             ))
                                //         ) : (
                                //             <SelectItem value="no-data" disabled>
                                //                 No Data Found
                                //             </SelectItem>
                                //         )}
                                //     </SelectContent>
                                // </Select>
                                <EmployeeSelectPopover employees={employees} field={field} />
                            )}
                        />
                    </div>

                    <div>
                        <Controller
                            control={control}
                            name="businessName"
                            render={({ field }) => (
                                <div>
                                    <Label className="text-sm mb-2">Business Name</Label>
                                    <Input {...field} />
                                </div>
                            )}
                        />
                    </div>

                    <div>
                        <Controller
                            control={control}
                            name="opportunitySource"
                            render={({ field }) => (
                                <div>
                                    <Label className="text-sm mb-2">Opportunity Source</Label>
                                    <Input {...field} />
                                </div>
                            )}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>Tags</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button type="button" variant="outline" className="w-full justify-between">
                                    {selectedTags.length === 0 ? (
                                        <span className="text-slate-500">Select Tags</span>
                                    ) : selectedTags.length === 1 ? (
                                        tags.find((tag) => tag.id === selectedTags[0])?.name
                                    ) : (
                                        `${selectedTags.length} selected`
                                    )}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent
                                align="start"
                                sideOffset={4}
                                style={{ width: "var(--radix-popover-trigger-width)" }}
                                className="p-2 max-h-[200px] overflow-y-auto"
                            >
                                <div className="flex flex-col gap-2">
                                    {tags.length > 0 ? (
                                        tags.map((tag) => (
                                            <label key={tag.id} className="flex items-center space-x-2 cursor-pointer">
                                                <Checkbox
                                                    checked={selectedTags.includes(tag.id)}
                                                    onCheckedChange={() => toggleTag(tag.id)}
                                                    className="h-5 w-5 border border-gray-300"
                                                />
                                                <span className="text-sm">{tag.name}</span>
                                            </label>
                                        ))
                                    ) : (
                                        <p className="text-sm text-gray-500">No Data Found</p>
                                    )}
                                </div>
                            </PopoverContent>
                        </Popover>
                    </div>

                    <div>
                        <Label className="text-sm mb-2">Industry Type</Label>
                        <Controller
                            control={control}
                            name="industryTypeId"
                            render={({ field }) => (
                                <Select onValueChange={(val) => field.onChange(Number(val))} value={String(field.value ?? "")}>
                                    <SelectTrigger className="w-full border-1">
                                        <SelectValue placeholder="Select Industry Type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {industryTypes.length > 0 ? (
                                            industryTypes.map((ind) => (
                                                <SelectItem key={ind.id} value={String(ind.id)}>
                                                    {ind.name}
                                                </SelectItem>
                                            ))
                                        ) : (
                                            <SelectItem value="no-data" disabled>
                                                No Data Found
                                            </SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>

                    <div>
                        <Label className="text-sm mb-2">Follow Up</Label>
                        <Controller
                            control={control}
                            name="followUpId"
                            render={({ field }) => (
                                <Select onValueChange={(val) => field.onChange(Number(val))} value={String(field.value ?? "")}>
                                    <SelectTrigger className="w-full border-1">
                                        <SelectValue placeholder="Select Follow Up" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {followUps.length > 0 ? (
                                            followUps.map((fu) => (
                                                <SelectItem key={fu.id} value={String(fu.id)}>
                                                    {fu.name}
                                                </SelectItem>
                                            ))
                                        ) : (
                                            <SelectItem value="no-data" disabled>
                                                No Data Found
                                            </SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>

                    <div>
                        <Label className="text-sm mb-2">Expected Closing Date</Label>
                        <DatePickerInput control={control} name="expectedClosingDate" />
                    </div>
                    <div>
                        <Label className="text-sm mb-2">Estimated Move In Date</Label>
                        <DatePickerInput control={control} name="estimatedMoveInDate" />
                    </div>
                    <div>
                        <Label className="text-sm mb-2">Industry</Label>
                        <Controller
                            control={control}
                            name="industry"
                            render={({ field }) => (
                                <Select onValueChange={(val) => field.onChange(val)} value={field.value ?? ""}>
                                    <SelectTrigger className="w-full border-1">
                                        <SelectValue placeholder="Select Industry" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {industries.length > 0 ? (
                                            industries.map((ind: any) => (
                                                <SelectItem key={ind.id} value={ind.name}>
                                                    {ind.name}
                                                </SelectItem>
                                            ))
                                        ) : (
                                            <SelectItem value="no-data" disabled>
                                                No Data Found
                                            </SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>
                    <div>
                        <Label className="text-sm mb-2">Priority</Label>
                        <Controller
                            control={control}
                            name="priority"
                            render={({ field }) => (
                                <Select
                                    value={String(field.value ?? "")}
                                    onValueChange={field.onChange}
                                >
                                    <SelectTrigger className="w-full border-1">
                                        <SelectValue placeholder="Select Priority" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="A-HIGH">A-HIGH</SelectItem>
                                        <SelectItem value="B-MEDIUM">B-MEDIUM</SelectItem>
                                        <SelectItem value="C-LOW">C-LOW</SelectItem>
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>

                    <div>
                        <Label className="text-sm mb-2">Interested</Label>
                        <Controller
                            control={control}
                            name="interestedId"
                            render={({ field }) => (
                                <Select onValueChange={(val) => field.onChange(Number(val))} value={String(field.value ?? "")}>
                                    <SelectTrigger className="w-full border-1">
                                        <SelectValue placeholder="Select Interested" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {interestedList.length > 0 ? (
                                            interestedList.map((i) => (
                                                <SelectItem key={i.id} value={String(i.id)}>
                                                    {i.name}
                                                </SelectItem>
                                            ))
                                        ) : (
                                            <SelectItem value="no-data" disabled>
                                                No Data Found
                                            </SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>
                    <div>
                        <Label className="text-sm mb-2">Intended Day of Closing</Label>
                        <DatePickerInput control={control} name="intendedClosingDay" />
                    </div>

                    <div>
                        <Label className="text-sm mb-2">Notes Modified Date</Label>
                        <DatePickerInput control={control} name="notesModifiedDate" />
                    </div>
                </div>

                <div className="col-span-2">
                    <Label className="text-sm mb-2 ml-2">Add Attachment</Label>
                    <Controller
                        control={control}
                        name="attachment"
                        render={({ field }) => (
                            // <div
                            //     className="border-2 border-dashed border-black rounded-lg p-6 text-center items-center text-sm text-gray-500 cursor-pointer bg-white hover:bg-gray-50"
                            //     onClick={() => document.getElementById("fileInput")?.click()}
                            // >
                            //     <input
                            //         id="fileInput"
                            //         type="file"
                            //         accept=".png,.jpg,.jpeg,.pdf"
                            //         className="hidden"
                            //         onChange={(e) => {
                            //             if (e.target.files && e.target.files[0]) {
                            //                 field.onChange(e.target.files[0]); // store in react-hook-form
                            //             }
                            //         }}
                            //     />
                            //     <img src="/images/Opportunity/upload.svg" alt="upload" className="mx-auto mb-2" />
                            //     <p>
                            //         {field.value
                            //             ? field.value.name
                            //             : "Click to upload or drag and drop"}
                            //     </p>
                            //     <p className="text-xs">PNG, JPG (max. 800x400px) or PDF</p>
                            // </div>
                            <DocumentModel field={field} />
                        )}
                    />
                </div>


                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mt-6">
                    <div className="flex flex-col gap-1 text-sm text-muted-foreground">
                        <p>
                            Created By: <span className="text-[#455DE4]">{data?.contact?.first_name + ' ' + data?.contact?.last_name || 'N/A'}</span>
                        </p>
                        <p>
                            Created On: <span className="text-black">{data?.created_at_formatted_date || 'N/A'}</span>
                        </p>
                    </div>
                    <div className="flex gap-4 mt-4 sm:mt-0">
                        <Button className="w-[155px] h-[48px]" variant="outline">
                            Cancel
                        </Button>
                        <Button className="w-[155px] h-[48px] bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] hover:bg-[var(--crm-btnHover-color)] text-white" type="submit" disabled={loading}>
                            {loading ? "Updating..." : "Update"}
                        </Button>
                    </div>
                </div>
            </form>
        </FormProvider>
    );
}

const NoResultFound = () => {
    return (
        <div className="flex flex-col gap-1 text-sm text-muted-foreground text-center">
            <p>No result round</p>
        </div>
    )
}

const EditOpportunities = ({ }) => {
    const { id, contact_id }: any = useSearch({ from: '/$identifier/_authenticated/opportunities/edit/opportunity' })
    const [loading, setLoading] = useState(false)
    const [showCreationModel, setShowCreationModel] = useState(false)
    const [notesData, setNotesData] = useState<any[]>([])
    const [taskData, setTaskData] = useState<any[]>([])
    const [openConfirmDeleteNotes, setOpenConfirmDeleteNotes] = useState(false)
    const [openConfirmDeleteTask, setOpenConfirmDeleteTask] = useState(false)
    const [deleteTaskId, setDeleteTaskId] = useState<string | number>(0)
    const [deleteNotesId, setDeleteNotesId] = useState<string | number>(0)
    const [activeTab, setActiveTab] = useState<TabKey>("opportunity details")
    const [searchTasks, setSearchTasks] = useState("")
    const [searchNotes, setSearchNotes] = useState("")
    const [searchCallLogs, setSearchCallLogs] = useState("")
    const [searchEmailLogs, setSearchEmailLogs] = useState("")
    const [opportunityData, setOpportunityData] = useState<any>(null);
    const [openDialPopover, setOpenDialPopover] = useState(false);
    const [callLogsData, setCallLogsData] = useState<any>([])
    const [emailLogsData, setEmailLogsData] = useState([])
    const [messageLogsData, setMessageLogsData] = useState<any[]>([])
    const [deleteMailId, setDeleteMailId] = useState<string | number>(0);
    const [showTextChat, setShowTextChat] = useState(true)
    const [showWhatsAppChat, setShowWhatsAppChat] = useState(false);
    const [openConfirmDeleteCallLog, setOpenConfirmDeleteCallLog] = useState(false);
    const [deleteCallLogId, setDeleteCallLogId] = useState<string | number>(0);
    const [openConfirmDelete, setOpenConfirmDelete] = useState(false);
    const [reloadFlag, setReloadFlag] = useState(0);
    const [initiatedCallId, setInitiatedCallId] = useState(0)
    const [contactDataById, setContactDataById] = useState<any>([])
    const [selectedCallingNumber, setSelectedCallingNumber] = useState("")
    const [openNumberListPopover, setOpenNumberListPopover] = useState(false)
    const [canSendCustomMessage, setCanSendCustomMessage] = useState<any>(false)

    const refreshData = () => setReloadFlag((prev) => prev + 1);


    // const isAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.isAnyThingChangedInOpportunities)

    const fetchAllNotes = async () => {
        try {
            // if (contact_id === undefined) return
            const response = await getNotes(id, "opportunity_id")
            const formattedData = transformNotes(response)
            setNotesData(formattedData)
        } catch (error) {

        }
    }

    const fetchAllTasks = async () => {
        try {
            // if (contact_id === undefined) return
            const response = await getTasks(id, "opportunity_id")
            const formattedData = transformTasks(response)
            // const filteredTasks = formattedData[Object.keys(formattedData)[0]].filter((task: any) => {
            //     const search = searchTasks.toLowerCase();
            //     setTaskData(filteredTasks)
            //     return (
            //         task.title.toLowerCase().includes(search) ||
            //         task.user.toLowerCase().includes(search) ||
            //         task.date.toLowerCase().includes(search) ||
            //         task.status.toLowerCase().includes(search)
            //     );
            // });
            setTaskData(formattedData)
        } catch (error) {

        }
    }

    const fetchContactById = async () => {
        try {
            const response = await getContactById(contact_id)
            setContactDataById(response)
        } catch (error) {
            console.error('Error fetching contact:', error);
        }
    };

    const handleMakeCall = async (toNumber: string, refreshData: () => void) => {
        const request = {
            contact_id: contact_id,
            to_number: toNumber,
            record_call: true,
            twiml_url: null
        }
        try {
            const response = await makeCall(request);
            // toast.success('Call started successfully!', { duration: 3000 })
            setInitiatedCallId(response.id)
            refreshData()
        } catch (error) {
            toast.error('Failed to start call!', { duration: 3000 })
        }
    }

    const fetchCallLogs = async () => {
        try {
            if (contact_id === undefined) return
            const response = await getCallLogs(contact_id)
            const data = transformCalls(response, opportunityData)
            setCallLogsData(data)
        } catch (error) {

        }
    }
    const fetchEmailLogs = async () => {
        try {
            if (contact_id === undefined) return
            const response = await getMailLogs(contact_id)
            const data = groupEmailsByMonth(response)
            setEmailLogsData(data)
        } catch (error) {

        }
    }

    const fetchMessagesLogs = async (type?: any) => {
        try {
            if (contact_id === undefined) return
            const response = await getMessagesLogs(contact_id, type)
            const data = formateMessageLog(response)
            setMessageLogsData(data)
        } catch (error) {

        }
    }

    const verifyCanSendCustomMessage = async (contactId: number) => {
        try {
            const response = await checkCanSendCustomMessage(contactId)
            setCanSendCustomMessage(response)
        } catch (error) {
            console.error('Error fetching contact:', error);
        }
    }

    const handleSelectText = () => {
        setShowTextChat(true);
        setShowWhatsAppChat(false);
    };

    const handleSelectWhatsApp = () => {
        setShowTextChat(false);
        setShowWhatsAppChat(true);
    };

    useEffect(() => {
        if (showTextChat) {
            fetchMessagesLogs("SMS")
        } else {
            fetchMessagesLogs("WHATSAPP")
        }
    }, [showTextChat])

    // useEffect(() => {
    //     if (id && open) {
    //         getOpportunityById(id).then((response) => setOpportunityData(response)).catch(console.error);
    //     }
    //     fetchAllNotes()
    //     fetchAllTasks()
    //     fetchCallLogs()
    //     fetchEmailLogs()
    //     if (showTextChat) {
    //         fetchMessagesLogs("SMS")
    //     } else {
    //         fetchMessagesLogs("WHATSAPP")
    //     }
    // }, [id, open])
    useEffect(() => {
        if (id) {
            getOpportunityById(id)
                .then((response) => setOpportunityData(response))
                .catch(console.error);

            fetchAllNotes();
            fetchAllTasks();
            fetchContactById();
            fetchCallLogs();
            fetchEmailLogs();
            if (showTextChat) {
                fetchMessagesLogs("SMS");
            } else {
                fetchMessagesLogs("WHATSAPP");
                verifyCanSendCustomMessage(id)
            }
        }
    }, [id, reloadFlag]);


    return (
        <div className="rounded-xl p-2 h-full min-h-[365px] flex flex-col">
            <Tabs onValueChange={(value) => {
                setShowCreationModel(false);
                setActiveTab(value.toLocaleLowerCase() as TabKey);
            }} value={activeTab}>
                <TabsList className="grid grid-cols-28 gap-2 w-full bg-white border-1 border-gray-100">
                    {tabs.map(({ value, label }) => (
                        <TabsTrigger
                            key={value}
                            value={value}
                            className="group flex flex-row items-center justify-center gap-2 text-sm text-gray-600 bg-white 
                 data-[state=active]:bg-[var(--crm-btn-color)] data-[state=active]:text-white 
                 data-[state=active]:border-2 data-[state=active]:border-[#D3D6FB] 
                 rounded-md p-2 transition-all data-[state=active]:col-span-4 border-1 border-gray-300 col-span-4"
                        >

                            <span className="text-[10px]">{label}</span>
                        </TabsTrigger>
                    ))}
                </TabsList>
                <div className="overflow-y-auto pr-1 space-y-4 max-h-[500px]" style={{
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                }}>
                    <TabsContent value="opportunity details" className="flex flex-col gap-4 w-full">
                        <OpportunityDetail data={opportunityData} />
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
                                <p className="text-muted-foreground text-sm">Created By: <span className="text-[#455DE4]">{opportunityData?.contact?.first_name + ' ' + opportunityData?.contact?.last_name || 'N/A'}</span></p>
                                <p className="text-muted-foreground text-sm">Created On: <span className="text-black">{opportunityData?.created_at_formatted_date || 'N/A'}</span></p>
                            </div>
                            <div className="flex items-center justify-end gap-5 mt-4">
                                <Button className="w-[155px] h-[48px]" variant={"outline"} disabled={loading} onClick={() => setLoading(true)}>Cancel</Button>
                                <Button className="w-[155px] h-[48px] bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white" disabled={loading} onClick={() => setLoading(true)}>Update</Button>
                            </div>
                        </div>
                    </TabsContent>
                    <TabsContent value="tasks" className="flex flex-col gap-4 h-full w-full">
                        <div className="flex items-center justify-between m-2">
                            <div className="relative">
                                <Input type="text" className="w-full placeholder:p-0 pl-[30px]" placeholder="Search" value={searchTasks} onChange={(e) => setSearchTasks(e.target.value)} />
                                {searchTasks.length === 0 && <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />}
                            </div>
                            {!showCreationModel ? (<Button className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2" onClick={() => setShowCreationModel(true)}>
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

                                {showCreationModel && <CreationModel mode={activeTab} profileData={{ name: opportunityData?.contact?.first_name + " " + opportunityData?.contact?.last_name, profileUrl: opportunityData?.contact?.profile }} refreshData={refreshData} />}

                                <div className="space-y-6">
                                    {Object.keys(taskData).length === 0 ? (
                                        <div className="text-center text-sm text-gray-500 py-6">
                                            No tasks available
                                        </div>
                                    ) : (Object.entries(taskData).map(([monthYear, tasks]) => {
                                        const filteredTasks = tasks.filter((task: any) =>
                                            task.title.toLowerCase().includes(searchTasks.toLowerCase())
                                        );

                                        if (filteredTasks.length === 0) return <NoResultFound />;
                                        return (
                                            <div key={monthYear}>
                                                <h4 className="text-sm font-medium text-gray-500 mb-2">{monthYear}</h4>
                                                {tasks.map((task: any, idx: number) => (
                                                    <TaskCard
                                                        key={idx}
                                                        avatar={opportunityData?.contact?.profile || ""}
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
                                            </div>)
                                    }))}
                                </div>
                            </div>
                        </div>
                        <ConfirmDeleteTask open={openConfirmDeleteTask} setOpen={setOpenConfirmDeleteTask} deleteTaskId={deleteTaskId} refreshData={refreshData} />
                    </TabsContent>
                    <TabsContent value="notes" className="flex flex-col gap-4 h-full w-full">
                        <div className="flex items-center justify-between m-2">
                            <div className="relative">
                                <Input type="text" className="w-full placeholder:p-0 pl-[30px]" placeholder="Search" value={searchNotes} onChange={(e) => setSearchNotes(e.target.value)} />
                                {searchNotes.length === 0 && <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />}
                            </div>
                            {!showCreationModel ? (<Button className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2" onClick={() => setShowCreationModel(true)}>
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
                                {showCreationModel && <CreationModel mode={activeTab} profileData={{ name: opportunityData?.contact?.first_name + " " + opportunityData?.contact?.last_name, profileUrl: opportunityData?.contact?.profile }} refreshData={refreshData} />}
                                <div className="rounded-xl px-1 space-y-6 max-h-full mt-3">
                                    {Object.keys(notesData).length === 0 ? (
                                        <div className="text-center text-sm text-gray-500 py-6">
                                            No notes available
                                        </div>
                                    ) : (
                                        Object.entries(notesData).map(([month, notes]) => {
                                            // filter notes by search term
                                            const filteredNotes = notes.filter((note: any) =>
                                                note.content.toLowerCase().includes(searchNotes.toLowerCase())
                                            );

                                            if (filteredNotes.length === 0) return <NoResultFound />;

                                            return (
                                                <div key={month} className="space-y-3">
                                                    <h4 className="text-sm font-medium text-gray-500">{month}</h4>
                                                    {filteredNotes.map((note: any) => (
                                                        <NoteCard
                                                            key={note.id}
                                                            {...note}
                                                            onDelete={() => {
                                                                setDeleteNotesId(note.id);
                                                                setOpenConfirmDeleteNotes(true);
                                                            }}
                                                        />
                                                    ))}
                                                </div>
                                            );
                                        })
                                    )}

                                </div>
                            </div>
                        </div>
                        <ConfirmDeleteNotes open={openConfirmDeleteNotes} setOpen={setOpenConfirmDeleteNotes} deleteNotesId={deleteNotesId} refreshData={refreshData} />
                    </TabsContent>
                    <TabsContent value="calls" className="flex flex-col gap-4 h-full w-full">
                        <div className="flex items-center justify-between m-2">
                            <div className="relative">
                                <Input type="text" className="w-full placeholder:p-0 pl-[30px]" placeholder="Search" value={searchCallLogs} onChange={(e) => setSearchCallLogs(e.target.value)} />
                                {searchCallLogs.length === 0 && <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />}
                            </div>
                            <Popover open={openNumberListPopover} onOpenChange={setOpenNumberListPopover}>
                                <PopoverTrigger asChild>
                                    <Button className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2">
                                        <PhoneIcon className="w-5 h-5" />
                                        Dial Now
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" side="bottom" align="end">
                                    <div className="flex flex-col gap-2">
                                        <div
                                            className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 justify-between"
                                            onClick={() => {
                                                setOpenDialPopover(true);
                                                setOpenNumberListPopover(false);
                                                setSelectedCallingNumber(opportunityData?.contact?.phone_no?.replace(/\D/g, ""));
                                                handleMakeCall("91" + opportunityData?.contact?.phone_no?.replace(/\D/g, ""), refreshData)
                                            }
                                            }
                                        >
                                            <span className="text-xs text-muted-foreground font-semibold">Personal No:</span>
                                            <span className="text-xs font-semibold">{opportunityData?.contact?.phone_no}</span>
                                        </div>
                                        <hr className="mx-4 my-0" />
                                        <div
                                            className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 justify-between"
                                            onClick={() => {
                                                setOpenDialPopover(true);
                                                setOpenNumberListPopover(false);
                                                setSelectedCallingNumber(opportunityData?.contact?.phone_no?.replace(/\D/g, ""));
                                                handleMakeCall("+91" + opportunityData?.contact?.office_no?.replace(/\D/g, ""), refreshData)
                                            }
                                            }
                                        >
                                            <span className="text-xs text-muted-foreground font-semibold">Work No:</span>
                                            <span className="text-xs font-semibold">{opportunityData?.contact?.office_no}</span>
                                        </div>

                                    </div>
                                </PopoverContent>
                            </Popover>
                            <PhoneCallPopup open={openDialPopover} setOpen={setOpenDialPopover} callId={initiatedCallId} number={selectedCallingNumber} refreshData={refreshData} />
                        </div>
                        <div className="flex-1  pr-1" >
                            <div className="flex flex-col gap-4">
                                <div className="rounded-xl px-1 space-y-6 max-h-full mt-3">
                                    {Object.keys(callLogsData).length === 0 ? (
                                        <div className="text-center text-sm text-gray-500 font-semibold">
                                            No call history found.
                                        </div>
                                    ) : (
                                        Object.entries(callLogsData).map(([month, logs]: any) => {
                                            // 👇 filter logs based on search input
                                            const filteredLogs = logs.filter((call: any) =>
                                                call.number.toLowerCase().includes(searchCallLogs.toLowerCase()) ||
                                                call.type.toLowerCase().includes(searchCallLogs.toLowerCase()) ||
                                                call.date.toLowerCase().includes(searchCallLogs.toLowerCase())
                                            );

                                            if (filteredLogs.length === 0) return <NoResultFound />;

                                            return (
                                                <div key={month} className="space-y-3">
                                                    <h4 className="text-sm font-medium text-gray-500">{month}</h4>
                                                    {filteredLogs.map((call: any, idx: number) => (
                                                        <CallCard
                                                            key={idx}
                                                            number={call.number}
                                                            type={call.type}
                                                            date={call.date}
                                                            duration={call.duration}
                                                            onDelete={() => {
                                                                setDeleteCallLogId(call.id);
                                                                setOpenConfirmDeleteCallLog(true);
                                                            }}
                                                        />
                                                    ))}
                                                </div>
                                            );
                                        })
                                    )}

                                </div>
                            </div>
                        </div>
                        <ConfirmDeleteCallLog open={openConfirmDeleteCallLog} setOpen={setOpenConfirmDeleteCallLog} deleteCallLogId={deleteCallLogId} refreshData={refreshData} />
                    </TabsContent>
                    <TabsContent value="text" className="flex flex-col gap-4 h-full w-full">
                        <div className="flex items-center justify-between m-2">
                            {/* <div className="relative">
                                        <Input type="text" className="w-full placeholder:p-0 pl-[30px]" placeholder="Search" value={searchNotes} onChange={(e) => setSearchNotes(e.target.value)} />
                                        {searchNotes.length === 0 && <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />}
                                    </div> */}
                            <span className="text-black text-lg font-medium">{showTextChat ? "Text" : "WhatsApp"}</span>
                            <div className="flex items-center gap-2">
                                <Button
                                    size="sm"
                                    className={`flex items-center gap-2 ${showTextChat
                                        ? "bg-[var(--crm-btn-color)] text-white"
                                        : "bg-[#D3D6FB] text-gray-700"
                                        }`}
                                    onClick={handleSelectText}
                                >
                                    <MessageSquareMore className="w-4 h-4" />
                                </Button>

                                <Button
                                    size="sm"
                                    className={`flex items-center gap-2 ${showWhatsAppChat
                                        ? "bg-[var(--crm-btn-color)] text-white"
                                        : "bg-[#D3D6FB] text-gray-700"
                                        }`}
                                    onClick={handleSelectWhatsApp}
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill={showWhatsAppChat ? "white" : "#615fff"} className="bi bi-whatsapp" viewBox="0 0 16 16">
                                        <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
                                    </svg>
                                </Button>
                            </div>
                        </div>
                        <div className="flex-1  pr-1" >
                            <div className="flex flex-col gap-4">
                                <div className="rounded-xl px-1 space-y-6 max-h-full mt-3">
                                    {/* {showTextChat && (
                                        <ChatSection
                                            isWhatsApp={false}
                                            initialMessages={messageLogsData}
                                            contactId={contact_id}
                                        />
                                    )}
                                    {showWhatsAppChat && (
                                        <ChatSection
                                            isWhatsApp={true}
                                            initialMessages={messageLogsData}
                                            contactId={contact_id}
                                        />
                                    )} */}
                                    <ChatSection
                                        isWhatsApp={!showTextChat}
                                        initialMessages={messageLogsData}
                                        contactId={contact_id}
                                        canSendCustomMessage={canSendCustomMessage}
                                        contactData={contactDataById}
                                    />
                                </div>
                            </div>
                        </div>
                    </TabsContent>
                    <TabsContent value="email" className="flex flex-col gap-4 h-full w-full">
                        <div className="flex items-center justify-between m-2">
                            <div className="relative">
                                <Input type="text" className="w-full placeholder:p-0 pl-[30px]" placeholder="Search" value={searchEmailLogs} onChange={(e) => setSearchEmailLogs(e.target.value)} />
                                {searchEmailLogs.length === 0 && <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />}
                            </div>
                            {!showCreationModel ? (<Button className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2" onClick={() => setShowCreationModel(true)}>
                                <Mail className="w-5 h-5" />
                                Compose
                            </Button>) : (
                                <Button className="border-[1.5px] px-6 border-gray-400" variant="outline" onClick={() => setShowCreationModel(false)}>
                                    Discard
                                </Button>
                            )}

                        </div>
                        <div className="flex-1  pr-1" >
                            <div className="flex flex-col gap-4">
                                <div className="rounded-xl px-1 space-y-6 max-h-full mt-3">
                                    <EmailHistory groupedEmails={emailLogsData} onDelete={(id) => setDeleteMailId(id)} activeTab={activeTab} showCreationModel={showCreationModel} setOpenConfirmDelete={setOpenConfirmDelete} refreshData={refreshData} searchEmailLogs={searchEmailLogs} toEmail={contactDataById.email} />
                                    <ConfirmDeleteMailLog open={openConfirmDelete} setOpen={setOpenConfirmDelete} deleteMailId={deleteMailId} refreshData={refreshData} />
                                </div>
                            </div>
                        </div>
                    </TabsContent>
                </div>
            </Tabs>
        </div>
    )
}

export default EditOpportunities