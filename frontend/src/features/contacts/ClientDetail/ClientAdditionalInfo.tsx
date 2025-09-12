import React, { useEffect, useMemo, useRef, useState } from "react"
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import {
    MessageSquareMore,
    Mail,
    Trash2,
    Smile,
    CheckCheck,
    // ChevronDown,
    Loader2,
    UploadIcon,
    Search,
    Check,
    X,
    Phone
} from "lucide-react"
import CreationModel from "./common/CreationModel";
import { checkCanSendCustomMessage, getCallLogs, getContactById, getMailLogs, getMessagesLogs, getNotes, getTasks, makeCall, sendMessage, updateEmailLog } from "@/api/contact";
import { useContactStore } from "@/stores/contactStore";
import ConfirmDeleteMailLog from "./dialogs/ConfirmDeleteMailLog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import ConfirmDeleteNotes from "./dialogs/ConfirmDeleteNotes";
import ConfirmDeleteTask from "./dialogs/ConfirmDeleteTask";
import pdfIcon from "@/assets/PDF.svg"
import jpgIcon from "@/assets/JPEG.svg"
import pngIcon from "@/assets/PNG.svg"
import csvIcon from "@/assets/CSV.svg"
import PrinterIcon from "@/assets/Contact/PrinterIcon.svg"
import ShiftRightIcon from "@/assets/Contact/ShiftRightIcon.svg"
import DownArrow from "@/assets/Contact/DownArrow.svg"
import uploadFromDeviceIcon from "@/assets/uploadFromDeviceIcon.svg"
import uploadFromMediaIcon from "@/assets/uploadFromMediaIcon.svg"

import ConfirmDeleteDocument from "./dialogs/ConfirmDeleteDocument";
import ConfirmDeleteCallLog from "./dialogs/ConfirmDeleteCallLog";
import { format, isToday, isYesterday } from "date-fns";
import { cn } from "@/lib/utils";
import StartWithTemplateModal from "./dialogs/StartWithTemplateModal";
import { WhatsAppTemplatePopup } from "./dialogs/WhatsAppTemplatePopup";
import { Input } from "@/components/ui/input";
import clearSvg from '@/assets/clearFilter.svg'

// import MediaPreview from "./dialogs/MediaPreview";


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

// type Message = {
//     id: number;
//     sender: 'client' | 'me';
//     name: string;
//     text: string;
//     time: string;
//     avatar?: string;
//     status?: string;

// }

// type ChatSectionProps = {
//     isWhatsApp: boolean;
//     initialMessages: Message[];
//     contactId: number;
//     canSendCustomMessage: any
// }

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
        const processedAt = JSON.parse(message.response).processed_at
        const time = getIndianTime(processedAt)

        // Extract only the date part (without time)
        const dateKey = format(new Date(processedAt), "MMM dd, yyyy")

        const formattedMessage = {
            id: message.id,
            sender:
                message.loggable_type === "App\\Models\\Tenant\\Contact"
                    ? "me"
                    : "client",
            name: message.loggable.first_name,
            text: message.message,
            time,
            avatar: message.loggable.profile,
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

                                        {/* Template Message with Header Image */}
                                        {msg.isTemplate && msg.headerImage && (
                                            <div className="mb-2">
                                                <img
                                                    src={msg.headerImage}
                                                    alt="Template Header"
                                                    className="w-full max-w-[300px] h-40 object-cover rounded-lg"
                                                />
                                            </div>
                                        )}

                                        <div
                                            className={`inline-block text-sm rounded-2xl px-4 py-2 break-words ${isMe
                                                ? isWhatsApp
                                                    ? msg.status === 'failed'
                                                        ? "bg-red-100 text-red-900 border border-red-300"
                                                        : "bg-[#25D366] text-white"
                                                    : msg.status === 'failed'
                                                        ? "bg-red-100 text-red-900 border border-red-300"
                                                        : "bg-[#007AFF] text-white"
                                                : "bg-[#F1F1F1] text-gray-900"
                                                } ${msg.isTemplate ? "border-l-4 border-l-blue-500" : ""}`}
                                        >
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
                                                <div className="mt-2 pt-2 border-t border-opacity-30 border-gray-400">
                                                    <div className="text-xs opacity-80 flex items-center justify-center gap-1">
                                                        <span>🔗</span>
                                                        <span>{msg.templateData.button_text}</span>
                                                    </div>
                                                </div>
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
                                        {isMe && msg.status === 'failed' && (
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
                                        )}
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



// function ChatSection({ isWhatsApp, initialMessages, contactId, canSendCustomMessage }: ChatSectionProps) {
//     const [messages, setMessages] = useState<any[]>([]);
//     const [input, setInput] = useState('');
//     // const [fromNumber, setFromNumber] = useState<string | null>(null)
//     const [fromPopOverOpen, setFromPopOverOpen] = useState(false)
//     const [toPopOverOpen, setToPopOverOpen] = useState(false)
//     // const [toNumber, setToNumber] = useState<string | null>(null)
//     const [showEmojiPicker, setShowEmojiPicker] = useState(false)
//     const [loading, setIsLoading] = useState(false);
//     const fileInputFromDeviceRef = useRef<HTMLInputElement | null>(null);
//     const emojis = ["😀", "😃", "😄", "😁", "😅", "😂", "🤣", "😊", "😍", "🥰", "😘", "👍", "👎", "❤️", "🔥", "💯"];
//     const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)
//     const setIsAnyThingChangedInContactDetails = useContactStore((state) => state.setIsAnyThingChangedInContactDetails)
//     const [openStartWithTemplateModal, setOpenStartWithTemplateModal] = useState(false)
//     const [openStartWithTemplate, setOpenStartWithTemplate] = useState(false)
//     const [templateList, setTemplateList] = useState([])
//     const SMSfromNumbersArray = ["+12183046617"]
//     const SMStoNumbersArray = ["+919019095749"]
//     const WHATSAPPfromNumbersArray = ["+14155238886"]
//     const WHATSAPPtoNumbersArray = ["+918105231859"]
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

//     const handleSend = async () => {
//         if (!input.trim()) return;
//         const request = {
//             type: isWhatsApp ? "WHATSAPP" : "SMS",
//             contact_id: contactId,
//             phone_no: isWhatsApp ? '+918105231859' : '+919019095749',
//             // phone_no: toNumber,
//             message: input
//         }
//         if (isPayloadValid(request)) {
//             const newMessage: Message = {
//                 id: Date.now(),
//                 sender: 'me',
//                 name: 'You',
//                 text: input.trim(),
//                 time: new Date().toLocaleTimeString([], {
//                     hour: '2-digit',
//                     minute: '2-digit',
//                 }),
//             };
//             // setMessages((prev) => [...prev, newMessage]);
//             setMessages((prev) => {
//                 const date = new Date(); // assume newMessage has date
//                 const existingDateGroup = prev.find((group) => group.date === date);

//                 if (existingDateGroup) {
//                     // Add to existing group
//                     return prev.map((group) =>
//                         group.date === date
//                             ? { ...group, messages: [...group.messages, newMessage] }
//                             : group
//                     );
//                 } else {
//                     // Create new group
//                     return [...prev, { date, messages: [newMessage] }];
//                 }
//             });
//             setIsLoading(true);
//             try {
//                 await sendMessage(request)
//                 setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
//                 toast.success('Message sent successfully!', { duration: 3000 })
//             } catch (error) {
//                 toast.error('Failed to send message!', { duration: 3000 })
//             } finally {
//                 setIsLoading(false);
//             }
//             setInput('');
//         } else {
//             toast.error('Please select from and to number!', { duration: 3000 })
//         }
//     };

//     const handleDeviceUploadClick = () => {
//         // Trigger hidden file input click
//         fileInputFromDeviceRef.current?.click();
//     };

//     const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
//         const files = event.target.files;
//         if (files && files.length > 0) {
//             // console.log("Selected file(s):", files);

//             // Example: upload the file to server
//             const formData = new FormData();
//             formData.append("file", files[0]);

//             // axios.post("/upload", formData).then(...);
//         }
//     };

//     useEffect(() => {
//         // setMessages(initialMessages);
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
//                 {/* <div className="flex items-center gap-2">
//                     <img
//                         src="/images/clientdetail/clientprofile.jpg"
//                         className="w-8 h-8 rounded-full"
//                         alt="profile"
//                     />
//                     <span className="text-sm font-medium">Jerry Helfer</span>
//                 </div> */}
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

//             <div className="flex-1 overflow-y-hidden p-3 space-y-4 bg-white">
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

//             {!isWhatsApp || (canSendCustomMessage && isWhatsApp) ? (
//                 <div className="sticky bottom-0 bg-white border-t p-3 flex flex-wrap sm:flex-nowrap items-center gap-2">
//                     <Popover open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
//                         <PopoverTrigger asChild>
//                             <div data-popover-trigger>
//                                 <Button variant="ghost" size="icon">
//                                     <Smile className="w-5 h-5" />
//                                 </Button>
//                             </div>
//                         </PopoverTrigger>
//                         <PopoverContent className="w-64">
//                             <div className="grid grid-cols-5 gap-2 p-2">
//                                 {emojis.map(emoji => (
//                                     <button
//                                         key={emoji}
//                                         className="p-2 hover:bg-gray-100 rounded text-lg transition-colors"
//                                         onClick={() => {
//                                             handleEmojiClick(emoji);
//                                             setShowEmojiPicker(false);
//                                         }}
//                                     >
//                                         {emoji}
//                                     </button>
//                                 ))}
//                             </div>
//                         </PopoverContent>
//                     </Popover>
//                     <input
//                         value={input}
//                         onChange={(e) => setInput(e.target.value)}
//                         onKeyDown={(e) => e.key === 'Enter' && handleSend()}
//                         className="flex-1 text-sm px-4 py-2 border border-gray-200 rounded-md focus:outline-none w-auto sm:w-auto"
//                         placeholder="Start typing..."
//                     />
//                     <Popover>
//                         <PopoverTrigger asChild>
//                             <img
//                                 src="/images/ClientInfoIcons/linkIcon1.svg"
//                                 alt="linkIcon"
//                                 className="w-4 h-4 cursor-pointer"
//                             />
//                         </PopoverTrigger>
//                         <PopoverContent className="w-auto p-0" side="top" align="end">
//                             <div className="flex flex-col gap-2">
//                                 {/* Upload from Device */}
//                                 <div
//                                     className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4"
//                                     onClick={handleDeviceUploadClick}
//                                 >
//                                     <img src={uploadFromDeviceIcon} alt="Upload From Device" />
//                                     <span className="text-xs font-semibold">Upload from Device</span>
//                                 </div>

//                                 {/* Hidden File Input */}
//                                 <input
//                                     type="file"
//                                     ref={fileInputFromDeviceRef}
//                                     className="hidden"
//                                     onChange={handleFileChange}
//                                 />

//                                 {/* Upload from Media Storage */}
//                                 <div
//                                     className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4"
//                                     onClick={() => {
//                                         // console.log("Open media storage picker");
//                                     }}
//                                 >
//                                     <img src={uploadFromMediaIcon} alt="Upload From Media" />
//                                     <span className="text-xs font-semibold">Upload from Media Storage</span>
//                                 </div>
//                             </div>
//                         </PopoverContent>
//                     </Popover>
//                     {/* <img src="/images/ClientInfoIcons/AtIcon.svg" alt="AtIcon" className="w-4 h-4" /> */}
//                     <button onClick={handleSend} disabled={input === ''}>
//                         {loading ? (
//                             <>
//                                 <Loader2 className="mr-2 h-4 w-4 animate-spin" />
//                             </>
//                         ) : (
//                             <>
//                                 {input.trim() === '' ? (
//                                     <img src="/images/ClientInfoIcons/send.svg" alt="send" className="w-4 h-4" />
//                                 ) : (
//                                     <img src="/images/ClientInfoIcons/papersend.svg" alt="send" className="w-4 h-4" />
//                                 )}
//                             </>
//                         )}
//                     </button>
//                 </div>
//             ) :  (
//                 <div className="sticky bottom-0 bg-white border-t p-3 flex flex-wrap sm:flex-nowrap items-center gap-2">
//                     <div className="flex items-center justify-between w-full" onClick={() => setOpenStartWithTemplateModal(true)}>
//                         <p className="font-semibold text-xs">Please make sure to use the template before starting a chat.</p>
//                         <p className="text-xs text-[var(--crm-btn-color)] cursor-pointer font-semibold">Use Template</p>
//                     </div>
//                 </div>
//             )}

//             <StartWithTemplateModal open={openStartWithTemplateModal} setOpen={setOpenStartWithTemplateModal} setOpenTemplateEdit={setOpenStartWithTemplate} setTemplateList={setTemplateList} templateList={templateList} />
//             <WhatsAppTemplatePopup open={openStartWithTemplate} setOpen={setOpenStartWithTemplate} />
//         </>

//     );
// }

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
    const fileInputFromDeviceRef = useRef<HTMLInputElement | null>(null);
    const emojis = ["😀", "😃", "😄", "😁", "😅", "😂", "🤣", "😊", "😍", "🥰", "😘", "👍", "👎", "❤️", "🔥", "💯"];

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
    const SMStoNumbersArray = ["+919019095749"]
    const WHATSAPPfromNumbersArray = ["+14155238886"]
    const WHATSAPPtoNumbersArray = ["+918105231859"]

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
            phone_no: '+919019095749',
            template_id: templateData.template_id,
            message: templateData.preview_text
        };
        // Add header component if exists
        // if (templateData.header) {
        //     if (templateData.header.type === "image" && templateData.header.image) {
        //         payload.template_data.components.push({
        //             type: "header",
        //             parameters: [{
        //                 type: "image",
        //                 image: {
        //                     data: templateData.header.image.data,
        //                     filename: templateData.header.image.filename,
        //                     mime_type: templateData.header.image.mimeType
        //                 }
        //             }]
        //         });
        //     } else if (templateData.header.type === "text" && templateData.header.text) {
        //         payload.template_data.components.push({
        //             type: "header",
        //             parameters: [{
        //                 type: "text",
        //                 text: templateData.header.text
        //             }]
        //         });
        //     }
        // }

        // // Add body component
        // if (templateData.preview_text) {
        //     payload.template_data.components.push({
        //         type: "body",
        //         parameters: [{
        //             type: "text",
        //             text: templateData.preview_text
        //         }]
        //     });
        // }

        // // Add button component if exists
        // if (templateData.button_text) {
        //     payload.template_data.components.push({
        //         type: "button",
        //         sub_type: "url",
        //         index: 0,
        //         parameters: [{
        //             type: "text",
        //             text: templateData.button_text
        //         }]
        //     });
        // }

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
    const handleSend = async () => {
        if (!input.trim()) return;

        const messageId = Date.now();
        const request = {
            type: isWhatsApp ? "WHATSAPP" : "SMS",
            contact_id: contactId,
            phone_no: isWhatsApp ? '+918105231859' : '+919019095749',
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
    const handleDeviceUploadClick = () => {
        fileInputFromDeviceRef.current?.click();
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = event.target.files;
        if (files && files.length > 0) {
            console.log("Selected file(s):", files);
            const formData = new FormData();
            formData.append("file", files[0]);
            // Handle file upload logic here
        }
    };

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
                    <span className="text-sm font-medium">{isWhatsApp ? '8105231859' : '9019095749'}</span>
                </div>

                <div className="flex items-center gap-6 text-sm text-gray-500 flex-wrap">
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
                                    <span className="font-medium text-gray-800">{isWhatsApp ? '8105231859' : '9019095749'}</span>
                                </div>
                            </button>
                        </PopoverTrigger>
                        <PopoverContent className="w-40 flex flex-col gap-1">
                            {(isWhatsApp ? WHATSAPPtoNumbersArray : SMStoNumbersArray).map((num) => (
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


            {
                contactData.dnd_sms === 1 && contactData.dnd_whatsapp === 1 ? (
                    <div className="sticky bottom-0 bg-white border-t p-3 flex items-center justify-center">
                        <span className="text-sm text-gray-500">DND (All channels)</span>
                    </div>
                ) : // CASE 2: WhatsApp is blocked but SMS is open
                    contactData.dnd_whatsapp === 1 && contactData.dnd_sms === 0 ? (
                        <div className="sticky bottom-0 bg-white border-t p-3 flex items-center justify-center">
                            <span className="text-sm text-gray-500">WhatsApp DND active. You can send SMS.</span>
                        </div>
                    ) : // CASE 3: SMS is blocked but WhatsApp is open
                        contactData.dnd_sms === 1 && contactData.dnd_whatsapp === 0 ? (
                            <div className="sticky bottom-0 bg-white border-t p-3 flex items-center justify-center">
                                <span className="text-sm text-gray-500">SMS DND active. You can use WhatsApp.</span>
                            </div>
                        ) : (
                            !isWhatsApp || (canSendCustomMessage && isWhatsApp) ? (
                                <div className="sticky bottom-0 bg-white border-t p-3 flex flex-wrap sm:flex-nowrap items-center gap-2">
                                    <Popover open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
                                        <PopoverTrigger asChild>
                                            <div data-popover-trigger>
                                                <Button variant="ghost" size="icon">
                                                    <Smile className="w-5 h-5" />
                                                </Button>
                                            </div>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-64">
                                            <div className="grid grid-cols-5 gap-2 p-2">
                                                {emojis.map(emoji => (
                                                    <button
                                                        key={emoji}
                                                        className="p-2 hover:bg-gray-100 rounded text-lg transition-colors"
                                                        onClick={() => {
                                                            handleEmojiClick(emoji);
                                                            setShowEmojiPicker(false);
                                                        }}
                                                    >
                                                        {emoji}
                                                    </button>
                                                ))}
                                            </div>
                                        </PopoverContent>
                                    </Popover>

                                    <input
                                        value={input}
                                        onChange={(e) => setInput(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                        className="flex-1 text-sm px-4 py-2 border border-gray-200 rounded-md focus:outline-none w-auto sm:w-auto"
                                        placeholder="Start typing..."
                                    />

                                    <Popover>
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
                                    </Popover>

                                    <button onClick={handleSend} disabled={input === ''}>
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
                            ) : (
                                <div className="sticky bottom-0 bg-white border-t p-3 flex flex-wrap sm:flex-nowrap items-center gap-2">
                                    <div className="flex items-center justify-between w-full" onClick={() => setOpenStartWithTemplateModal(true)}>
                                        <p className="font-semibold text-xs">Please make sure to use the template before starting a chat.</p>
                                        <p className="text-xs text-[var(--crm-btn-color)] cursor-pointer font-semibold">Use Template</p>
                                    </div>
                                </div>
                            ))}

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
                "/images/ClientInfoIcons/avatarTest.svg",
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


function EmailCard({ email, onDelete }: { email: any; onDelete?: (id: string) => void }) {
    const [expanded, setExpanded] = useState(false);
    const emailCardRef = useRef<HTMLDivElement>(null);
    const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)
    const setIsAnyThingChangedInContactDetails = useContactStore((state) => state.setIsAnyThingChangedInContactDetails)
    const handleEmailStar = async (id: any, isStarred: number) => {
        try {
            await updateEmailLog(id, { is_favorite: isStarred, is_read: 1 })
            setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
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
                            <img
                                src={email.avatar}
                                alt={email.author || "Avatar"}
                                width={24}
                                height={24}
                                className="rounded-full shrink-0"
                            />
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

            {/* Expanded Section */}
            {/* {expanded && (
                <div className="px-4 pb-4 text-sm text-gray-700 h-[257px] ml-6 mt-[-20px]">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 my-5">
                            <span className="text-lg">{email.subject}</span>
                            <img src={ShiftRightIcon} alt="" className="w-4 h-4" />
                        </div>
                        <img src={PrinterIcon} alt="" className="w-6 h-6" />
                    </div>
                    <div className="flex items-center gap-2">
                        <img src={email.avatar} alt={email.author || "Avatar"} className="w-8 h-8 rounded-full" />
                        <div className="flex flex-col">
                            <div>
                                <span className="font-extrabold">{email.author}</span>
                                <span className="text-gray-500"> &lt;{email.email}&gt;</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-gray-500 font-semibold">to me</span>
                                <Popover>
                                    <PopoverTrigger>
                                        <img src={DownArrow} alt="" className="w-3 h-3 mt-1" />
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto">
                                        <span className="text-gray-500 font-semibold ">to: 
                                            <span>{email?.emails?.to_email}</span>
                                        </span>
                                    </PopoverContent>
                                </Popover>
                            </div>
                        </div>
                    </div>
                    <p className="my-5">{email.content} Lorem ipsum dolor sit amet, consectetur adipisicing elit. Tempora corrupti nesciunt beatae! Illum praesentium facilis non consequuntur asperiores beatae laborum quis nihil quibusdam temporibus consequatur, adipisci deserunt soluta magnam reprehenderit.</p>
                </div>
            )} */}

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

                    <div className="flex items-center gap-2">
                        <img
                            src={email.avatar}
                            alt={email.author || "Avatar"}
                            className="w-8 h-8 rounded-full"
                        />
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

function EmailHistory({ groupedEmails, onDelete, activeTab, showCreationModel, setOpenConfirmDelete }: EmailHistoryProps) {
    const isEmpty =
        Object.keys(groupedEmails).length === 0 ||
        Object.values(groupedEmails).every((emails: any) => emails.length === 0);

    if (isEmpty) {
        return (
            <div>
                {showCreationModel && <CreationModel mode={activeTab} />}
                <div className="rounded-xl p-4 text-center text-sm text-gray-500">
                    No email history available.
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6">
            {showCreationModel && <CreationModel mode={activeTab} />}
            {Object.entries(groupedEmails).map(([month, emails]: [any, any]) => (
                <div key={month} className="space-y-3">
                    <h4 className="text-sm font-medium text-gray-500">{month}</h4>
                    {emails.map((email: any) => (
                        // <div key={email.id} className="flex flex-row gap-2 items-start justify-between p-4 border rounded-xl shadow-sm hover:shadow-md transition-all bg-white cursor-pointer"
                        //     onClick={() => {
                        //         console.log(email);
                        //     }}
                        // >
                        //     <div className="flex flex-col gap-1 w-full">
                        //         <div className="flex items-center justify-between">
                        //             <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                        //                 <img
                        //                     src={email.avatar}
                        //                     alt={email.author || "Avatar"}
                        //                     width={24}
                        //                     height={24}
                        //                     className="rounded-full shrink-0"
                        //                 />
                        //                 <span className="truncate">{email.author}</span>

                        //                 {email.isStarred && (
                        //                     <img
                        //                         src="/images/ClientInfoIcons/emptystar.svg"
                        //                         alt="Starred"
                        //                         className="w-4 h-4"
                        //                     />
                        //                 )}
                        //                 {email.isImportant && (
                        //                     <img
                        //                         src="/images/ClientInfoIcons/fullstar.svg"
                        //                         alt="Important"
                        //                         className="w-4 h-4"
                        //                     />
                        //                 )}
                        //                 {email.tagCount && (
                        //                     <span className="flex items-center gap-1 bg-blue-100 text-blue-600 text-[10px] font-semibold px-1.5 py-0.5 rounded-full">
                        //                         <img
                        //                             src="/images/ClientInfoIcons/linkicon.svg"
                        //                             alt="Linked Tags"
                        //                             className="w-3 h-3"
                        //                         />
                        //                         {email.tagCount.toString().padStart(2, "0")}
                        //                     </span>
                        //                 )}
                        //             </div>

                        //             <span className="text-xs text-[#535862]">
                        //                 {email.date}
                        //             </span>
                        //         </div>

                        //         <p className="text-sm font-semibold text-gray-800 truncate sm:whitespace-normal">
                        //             {email.subject}
                        //         </p>
                        //         <p className="text-sm text-gray-600 line-clamp-2 sm:line-clamp-none">
                        //             {email.content}
                        //         </p>
                        //     </div>
                        //     <button
                        //         className="text-gray-400 hover:text-red-500"
                        //         onClick={() => {
                        //             setOpenConfirmDelete(true);
                        //             onDelete?.(email.id)
                        //         }
                        //         }
                        //     >
                        //         <Trash2 className="w-4 h-4" />
                        //     </button>
                        // </div>
                        <EmailCard
                            key={email.id}
                            email={email}
                            onDelete={() => {
                                setOpenConfirmDelete(true);
                                onDelete?.(email.id);
                            }}
                        />
                    ))}
                </div>
            ))}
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
            avatar: item.contact?.profile || "/images/ClientInfoIcons/avatarTest.svg",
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
                            <img
                                src={avatar}
                                alt={author || "Author"}
                                className="w-6 h-6 rounded-full shrink-0"
                            />
                            <p className="font-semibold text-sm text-black truncate">{author}</p>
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


type TaskCardProps = {
    title: string
    user: string
    date: string
    status: "Overdue" | "Completed" | "Upcoming"
    onDelete?: () => void
    avatar: string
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

function TaskCard({ title, user, date, status, onDelete, avatar }: TaskCardProps) {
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
                                    src={avatar}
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
                                <span className="font-semibold">Start Date:</span>
                                <span className="text-black font-medium">{date}</span>
                            </div>
                        </div>

                        <div className="flex flex-col sm:items-end items-start gap-2">
                            <span
                                className={`text-xs font-semibold px-2 py-0.5 rounded ${statusColor} h-1/2`}
                            >
                                {status}
                            </span>

                            <div className="items-center gap-2 hidden sm:invisible sm:flex">
                                <img
                                    src="/images/ClientInfoIcons/avatarTest.svg"
                                    alt="avatar"
                                    className="rounded-full w-5 h-5"
                                />
                                <p className="text-xs text-[#535862]">{user}</p>
                            </div>

                            <div className="flex items-center gap-2 text-xs text-[#8E8E8E]">
                                <img
                                    src="/images/ClientInfoIcons/duedate.svg"
                                    alt="due date"
                                    className="w-4 h-4"
                                />
                                <span className="font-semibold">Due Date:</span>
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

type DocumentCardProps = { file: any; onDelete?: () => void };

function transformFiles(rawData: any[]) {
    return rawData.reduce((acc, item) => {
        // Parse the date from the item
        const dateObj = new Date(item.date);

        // Month & Year key ("Aug, 2025")
        const monthYear = dateObj.toLocaleString("en-US", {
            month: "short",
            year: "numeric",
        });
        const properDate = monthYear.split(" ").join(", ");

        // Readable date ("Aug 22, 2025")
        const formattedDate = dateObj.toLocaleString("en-US", {
            month: "short",
            day: "2-digit",
            year: "numeric",
        });
        // Construct file entry
        const file = {
            id: String(item.id),
            name: item.file_name,
            type: item.type,
            url: item.url,
            date: formattedDate,
            size: item.size ? `${item.size} KB` : "50 KB", // fallback if size not provided
            status: item.error ? "Error" : "100% uploaded", // fallback if error not provided
        };

        // Group by month/year
        if (!acc[properDate]) {
            acc[properDate] = [];
        }
        acc[properDate].push(file);

        return acc;
    }, {} as Record<string, any[]>);
}
const getFileIcons = (file: string) => {
    if (file.endsWith('.pdf')) {
        return pdfIcon
    } else if (file.endsWith('.png')) {
        return pngIcon
    } else if (file.endsWith('.jpg')) {
        return jpgIcon
    } else if (file.endsWith('.csv')) {
        return csvIcon
    }
}
function DocumentCard({ file, onDelete }: DocumentCardProps) {

    return (
        <div className="border rounded-xl p-4 flex flex-col gap-2 shadow-sm bg-white">
            <div className="flex flex-col sm:flex-row justify-between gap-4 w-full items-center">
                <div className="flex flex-col gap-2 w-full">
                    <div className="text-sm flex items-center gap-2">
                        {/* <FileIcon className="w-6 h-6 text-gray-400" /> */}
                        <img src={getFileIcons(file.name)} alt="" />
                        <div className="">
                            <p className="font-medium">{file.name}</p>
                            <p className="text-xs text-gray-500">
                                {file.size}  – {file.status}
                            </p>
                        </div>
                    </div>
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

type TabKey = "call" | "chat" | "email" | "notes" | "task" | "document";

type IconConfig = {
    text: string;
    icon: string | React.ReactNode;
    type: "image" | "component";
}

function ClientAdditionalInfo({ contactId, activeTab, setActiveTab, profileData }: any) {
    const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)
    const setIsAnyThingChangedInContactDetails = useContactStore((state) => state.setIsAnyThingChangedInContactDetails)
    // const [activeTab, setActiveTab] = useState<TabKey>("call");
    const [showWhatsAppChat, setShowWhatsAppChat] = useState(false);
    const [showCreationModel, setShowCreationModel] = useState(false);
    const [showTextChat, setShowTextChat] = useState(true)
    const [callLogsData, setCallLogsData] = useState<any>([])
    const [contactDataById, setContactDataById] = useState<any>([])
    const [emailLogsData, setEmailLogsData] = useState([])
    const [messageLogsData, setMessageLogsData] = useState<any[]>([])
    const [canSendCustomMessage, setCanSendCustomMessage] = useState<any>(false)
    const [notesData, setNotesData] = useState<any[]>([])
    const [taskData, setTaskData] = useState<any[]>([])
    const [documentsData, setDocumentsData] = useState<any[]>([])
    const [openConfirmDelete, setOpenConfirmDelete] = useState(false);
    const [openConfirmDeleteNotes, setOpenConfirmDeleteNotes] = useState(false);
    const [openConfirmDeleteTask, setOpenConfirmDeleteTask] = useState(false);
    const [openConfirmDeleteDocument, setOpenConfirmDeleteDocument] = useState(false);
    const [openConfirmDeleteCallLog, setOpenConfirmDeleteCallLog] = useState(false);
    const [deleteTaskId, setDeleteTaskId] = useState<string | number>(0);
    const [deleteMailId, setDeleteMailId] = useState<string | number>(0);
    const [deleteNotesId, setDeleteNotesId] = useState<string | number>(0);
    const [deleteDocumentId, setDeleteDocumentId] = useState<string | number>(0);
    const [deleteCallLogId, setDeleteCallLogId] = useState<string | number>(0);
    const [openDialPopover, setOpenDialPopover] = useState(false);
    // const [searchTasks, setSearchTasks] = useState("")
    const [searchValues, setSearchValues] = useState<any>({
        call: "",
        chat: "",
        email: "",
        notes: "",
        task: "",
        document: "",
    })

    // Update search value for active tab
    const handleSearchChange = (value: string) => {
        setSearchValues((prev: any) => ({
            ...prev,
            [activeTab]: value,
        }))
    }

    const handleSelectText = () => {
        setShowTextChat(true);
        setShowWhatsAppChat(false);
    };

    const handleSelectWhatsApp = () => {
        setShowTextChat(false);
        setShowWhatsAppChat(true);
    };

    const rightButtonConfig: Record<any, IconConfig> = {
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
        document: {
            text: "Upload",
            icon: <UploadIcon className="w-5 h-5" />,
            type: "component",
        },
    };
    const rightButton = rightButtonConfig[activeTab];

    const tabs: { value: TabKey; label: string; icon: React.ReactNode; isImage?: boolean }[] = [
        { value: "call", label: "Call", icon: <Phone className="w-5 h-5" /> },
        { value: "chat", label: "Text", icon: <MessageSquareMore className="w-5 h-5" /> },
        { value: "email", label: "Email", icon: <Mail className="w-5 h-5" /> },
        { value: "notes", label: "Notes", icon: "/images/ClientInfoIcons/notes.svg", isImage: true },
        { value: "task", label: "Task", icon: "/images/ClientInfoIcons/task.svg", isImage: true },
        { value: "document", label: "Document", icon: "/images/clientdetail/folder.svg", isImage: true },
    ];

    const fetchCallLogs = async () => {
        try {
            const response = await getCallLogs(contactId)
            const data = transformCalls(response, contactDataById)
            setCallLogsData(data)
        } catch (error) {

        }
    }

    const fetchEmailLogs = async () => {
        try {
            const response = await getMailLogs(contactId)
            const data = groupEmailsByMonth(response)
            setEmailLogsData(data)
        } catch (error) {

        }
    }

    const fetchMessagesLogs = async (type?: any) => {
        try {
            const response = await getMessagesLogs(contactId, type)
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

    const fetchAllNotes = async () => {
        try {
            const response = await getNotes(contactId, "contact_id")
            const formattedData = transformNotes(response)
            setNotesData(formattedData)
        } catch (error) {

        }
    }

    const fetchAllTasks = async () => {
        try {
            const response = await getTasks(contactId, "contact_id")
            const formattedData = transformTasks(response)
            setTaskData(formattedData)
        } catch (error) {

        }
    }

    const fetchContactById = async () => {
        try {
            const response = await getContactById(contactId)
            setContactDataById(response)
            const data = transformFiles(response.documents)
            setDocumentsData(data)
        } catch (error) {
            console.error('Error fetching contact:', error);
        }
    };

    const handleMakeCall = async (toNumber: string,) => {
        const request = {
            contact_id: contactId,
            to_number: toNumber,
            record_call: true,
            twiml_url: null
        }
        try {
            await makeCall(request);
            setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
            toast.success('Call started successfully!', { duration: 3000 })
        } catch (error) {
            toast.error('Failed to start call!', { duration: 3000 })
        }
    };

    useEffect(() => {
        fetchEmailLogs()
        if (showTextChat) {
            fetchMessagesLogs("SMS")
        } else {
            fetchMessagesLogs("WHATSAPP")
            verifyCanSendCustomMessage(contactId)
        }
        fetchAllNotes()
        fetchAllTasks()
        fetchContactById()
        fetchCallLogs()
    }, [])
    useMemo(() => {
        fetchEmailLogs()
        if (showTextChat) {
            fetchMessagesLogs("SMS")
        } else {
            fetchMessagesLogs("WHATSAPP")
            verifyCanSendCustomMessage(contactId)
        }
        fetchAllNotes()
        fetchAllTasks()
        fetchContactById()
        fetchCallLogs()
    }, [isAnyThingChangedInContactDetails, showTextChat, showWhatsAppChat])
    return (
        <div className="rounded-xl border p-2 shadow-sm h-[calc(100vh-100px)] flex flex-col">
            <Tabs value={activeTab} onValueChange={(value) => {
                setShowCreationModel(false);
                setActiveTab(value.toLocaleLowerCase() as TabKey);
                if (value === "chat") {
                    handleSelectText();
                }
            }}
                className="flex flex-col gap-4 h-full"
            >
                <TabsList className="grid grid-cols-12 data-[state=active]:grid-cols-8 gap-2 w-full bg-white border-1 border-gray-100">
                    {tabs.map(({ value, label, /*icon, isImage*/ }) => (
                        <TabsTrigger
                            key={value}
                            value={value}
                            className="group flex flex-row items-center justify-center gap-2 text-sm text-gray-600 bg-white 
                 data-[state=active]:bg-[var(--crm-btn-color)] data-[state=active]:text-white 
                 data-[state=active]:border-2 data-[state=active]:border-[#D3D6FB] 
                 rounded-md p-2 transition-all data-[state=active]:col-span-2 border-1 border-gray-300 col-span-2"
                        >
                            {/* {isImage ? (
                                <img
                                    src={icon as string}
                                    alt={`${label}Icon`}
                                    className="w-5 h-5 
                     group-data-[state=active]:filter 
                     group-data-[state=active]:invert 
                     group-data-[state=active]:brightness-0"
                                />
                            ) : (
                                icon
                            )} */}

                            {/* Show label only on lg screens and only if active */}
                            <span className="text-xs">{label}</span>
                        </TabsTrigger>
                    ))}
                </TabsList>

                <div className={cn("flex flex-wrap items-center gap-3", activeTab === "chat" ? "justify-between" : "justify-end")}>
                    {activeTab === "chat" ? (
                        <span className="text-black text-lg font-medium">{showTextChat ? "Text" : "WhatsApp"}</span>
                    ) : (
                        <div className="flex items-center justify-between w-full mb-[-60px]">
                            <Button
                                variant="outline"
                                size="sm"
                                className="flex items-center gap-2 text-gray-600 px-3 py-1.5 text-sm hidden"
                            >
                                <img src="/images/ClientInfoIcons/filter.svg" alt="filter" className="w-4 h-4" />
                                <span className="hidden sm:inline">Filters</span>
                            </Button>
                            <div className="relative">
                                <Input
                                    type="text"
                                    className="w-full placeholder:pl-6"
                                    placeholder="Search"
                                    value={searchValues[activeTab] || ""}
                                    onChange={(e) => handleSearchChange(e.target.value)}
                                />
                                {(!searchValues[activeTab] || searchValues[activeTab].length === 0) && (
                                    <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                )}
                            </div>

                        </div>
                    )}

                    {activeTab === "chat" ? (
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
                    ) : (
                        rightButton.text !== 'Dial Now' ? (
                            !showCreationModel ? <Button className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2" onClick={() => {
                                if (rightButton.text === 'Dial Now') {
                                    setOpenDialPopover(true)
                                } else {
                                    setShowCreationModel(true)
                                }
                            }}>
                                {rightButton.type === "image" ? (
                                    <img
                                        src={rightButton.icon as string}
                                        alt={rightButton.text}
                                        className="w-4 h-4 invert brightness-0 contrast-200"
                                    />
                                ) : (
                                    rightButton.icon
                                )}
                                {rightButton.text}
                            </Button> : (
                                <Button className="border-[1.5px] px-6 border-gray-400" variant="outline" onClick={() => setShowCreationModel(false)}>
                                    <img src={clearSvg} alt="" /> Discard
                                </Button>
                            )
                        ) : (
                            <Popover open={openDialPopover} onOpenChange={setOpenDialPopover}>
                                <PopoverTrigger asChild>
                                    <Button className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2">
                                        {rightButton.type === "image" ? (
                                            <img
                                                src={rightButton.icon as string}
                                                alt={rightButton.text}
                                                className="w-4 h-4 invert brightness-0 contrast-200"
                                            />
                                        ) : (
                                            rightButton.icon
                                        )}
                                        {rightButton.text}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" side="bottom" align="end">
                                    <div className="flex flex-col gap-2">
                                        <div
                                            className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 justify-between"
                                            onClick={() => handleMakeCall("91" + contactDataById.phone_no?.replace(/\D/g, ""))}
                                        >
                                            <span className="text-xs text-muted-foreground font-semibold">Personal No:</span>
                                            <span className="text-xs font-semibold">{contactDataById.phone_no}</span>
                                        </div>
                                        <hr className="mx-4 my-0" />
                                        <div
                                            className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 justify-between"
                                            onClick={() => handleMakeCall("+91" + contactDataById.office_no?.replace(/\D/g, ""))}
                                        >
                                            <span className="text-xs text-muted-foreground font-semibold">Work No:</span>
                                            <span className="text-xs font-semibold">{contactDataById.office_no}</span>
                                        </div>

                                    </div>
                                </PopoverContent>
                            </Popover>
                        )
                    )}
                </div>


                <div className="overflow-y-auto pr-1 space-y-4 max-h-full" style={{
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                }}>
                    <TabsContent value="call" className="flex flex-col gap-4 h-full w-full">
                        {/* <h4 className="text-sm font-medium text-gray-500">Jan, 2025</h4> */}

                        {callLogsData.length === 0 ? (
                            <div className="text-center text-sm text-gray-500 py-6">
                                No call history found.
                            </div>
                        ) : (
                            Object.entries(callLogsData).map(([month, logs]: any) => (
                                <div key={month} className="space-y-3">
                                    <h4 className="text-sm font-medium text-gray-500">{month}</h4>
                                    {logs.length > 0 ? (
                                        logs.map((call: any, idx: number) => (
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
                                        ))
                                    ) : (
                                        <div className="text-center text-sm text-gray-500">
                                            No notes for this month
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                        <ConfirmDeleteCallLog open={openConfirmDeleteCallLog} setOpen={setOpenConfirmDeleteCallLog} deleteCallLogId={deleteCallLogId} refreshData={() => { }} />
                    </TabsContent>
                </div>
                <TabsContent value="chat" className="flex-1 overflow-hidden">
                    <div className="relative rounded-xl px-1 overflow-y-auto space-y-4 max-h-full h-full w-full flex flex-col" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                        {showTextChat && (
                            <ChatSection
                                isWhatsApp={false}
                                initialMessages={messageLogsData}
                                contactId={contactId}
                                canSendCustomMessage={canSendCustomMessage}
                                contactData={contactDataById}
                            />
                        )}
                        {showWhatsAppChat && (
                            <ChatSection
                                isWhatsApp={true}
                                initialMessages={messageLogsData}
                                contactId={contactId}
                                canSendCustomMessage={canSendCustomMessage}
                                contactData={contactDataById}
                            />
                        )}
                    </div>
                </TabsContent>

                <TabsContent value="email" className="overflow-y-auto pr-1 space-y-4 max-h-full" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    <EmailHistory groupedEmails={emailLogsData} onDelete={(id) => setDeleteMailId(id)} activeTab={activeTab} showCreationModel={showCreationModel} setOpenConfirmDelete={setOpenConfirmDelete} />
                    <ConfirmDeleteMailLog open={openConfirmDelete} setOpen={setOpenConfirmDelete} deleteMailId={deleteMailId} refreshData={() => { }} />
                </TabsContent>

                <TabsContent value="notes" className="flex flex-col h-full overflow-y-auto pr-1" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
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
                    <ConfirmDeleteNotes open={openConfirmDeleteNotes} setOpen={setOpenConfirmDeleteNotes} deleteNotesId={deleteNotesId} />
                </TabsContent>

                <TabsContent value="task" className="flex flex-col h-full overflow-y-auto pr-1" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    <div className="flex-1  pr-1" >
                        <div className="flex flex-col gap-4">

                            {showCreationModel && <CreationModel mode={activeTab} profileData={profileData} />}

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
                                                avatar={profileData?.profileUrl}
                                            />
                                        ))}
                                    </div>
                                )))}
                            </div>
                        </div>
                    </div>
                    <ConfirmDeleteTask open={openConfirmDeleteTask} setOpen={setOpenConfirmDeleteTask} deleteTaskId={deleteTaskId} />
                </TabsContent>

                <TabsContent value="document" className="flex flex-col h-full overflow-y-auto pr-1" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    <div className="flex-1  pr-1" >
                        <div className="flex flex-col gap-4">

                            {showCreationModel && <CreationModel mode={activeTab} profileData={profileData} />}

                            <div className="space-y-6">
                                {Object.keys(documentsData).length === 0 ? (
                                    <div className="text-center text-sm text-gray-500 py-6">
                                        No documents available
                                    </div>
                                ) : (Object.entries(documentsData).map(([monthYear, documents]: [any, any]) => (
                                    <div key={monthYear} className="space-y-3">
                                        <h4 className="text-sm font-medium text-gray-500 mb-2">{monthYear}</h4>
                                        {documents.map((document: any, idx: number) => (
                                            <DocumentCard
                                                key={idx}
                                                file={document}
                                                onDelete={() => {
                                                    setDeleteDocumentId(document.id);
                                                    setOpenConfirmDeleteDocument(true);
                                                }}
                                            />
                                        ))}
                                    </div>
                                )))}
                            </div>
                        </div>
                    </div>
                    <ConfirmDeleteDocument open={openConfirmDeleteDocument} setOpen={setOpenConfirmDeleteDocument} deleteDocumentId={deleteDocumentId} contactId={contactId} />
                </TabsContent>

            </Tabs>
        </div >
    )
}

export default ClientAdditionalInfo
