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
    Phone,
    Videotape,
    Download,
    Eye,
    PlayCircle,
    Star,
    Reply,
    Printer,
    ChevronUp,
} from "lucide-react"
import CreationModel from "./common/CreationModel";
import { checkCanSendCustomMessage, getCallLogs, getContactById, getMailLogs, getMessagesLogs, getNotes, getTasks,/* makeCall,*/ sendMessage, updateEmailLog } from "@/api/contact";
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
import zipIcon from "@/assets/ZIP.svg"
// import PrinterIcon from "@/assets/Contact/PrinterIcon.svg"
//import EmptyMsgState from "@/assets/Contact/EmptyMsgState.svg"
// import ShiftRightIcon from "@/assets/Contact/ShiftRightIcon.svg"
// import DownArrow from "@/assets/Contact/DownArrow.svg"
import uploadFromDeviceIcon from "@/assets/uploadFromDeviceIcon.svg"
// import uploadFromMediaIcon from "@/assets/uploadFromMediaIcon.svg"
import EmailAttachedFile from "@/assets/Contact/EmailAttachedFile.svg"
import EmailAttachedFile1 from "@/assets/Contact/EmailAttachedFile1.svg"

import ConfirmDeleteDocument from "./dialogs/ConfirmDeleteDocument";
import ConfirmDeleteCallLog from "./dialogs/ConfirmDeleteCallLog";
import { format, isToday, isYesterday } from "date-fns";
import { cn } from "@/lib/utils";
import StartWithTemplateModal from "./dialogs/StartWithTemplateModal";
import { WhatsAppTemplatePopup } from "./dialogs/WhatsAppTemplatePopup";
import { Input } from "@/components/ui/input";
import clearSvg from '@/assets/clearFilter.svg'
// import blackReplayIcon from '@/assets/Contact/blackReplayIcon.svg'
import { Skeleton } from "@/components/ui/skeleton";
import { PhoneCallPopup } from "./dialogs/PhoneCallPopup";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import MediaPreview from "./dialogs/MediaPreview";
import { useTwilioClient } from "@/hooks/useTwilioClient";
import { useNavigate, useParams } from "@tanstack/react-router";
// import { getTwilioDetails } from "@/api/twilio";
import AudioPlayerPopup from "./dialogs/AudioPlayerPopup";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
// import CommonEmailCard from "@/components/commonEmailCard/CommonEmailCard";
import { ReplyEditor } from "./common/ReplyEditor";
import { useConnectionStatusStore } from "@/stores/connectionStatus";
import { EmptyCardState } from "../components/EmptyCard/EmptyState";

import EmptyNoCall from "@/assets/Contact/4nocall.svg"
import EmptyNoText from "@/assets/Contact/6notext.svg"
// import EmptyNoEmail from "@/assets/Contact/1email.png"
import EmptyNoNote from "@/assets/Contact/9nonotes.svg"
import EmptyNoTask from "@/assets/Contact/3notask.svg"
import EmptyNoFile from "@/assets/Contact/5nofile.svg"
import { useSearch } from "@tanstack/react-router";
import { fallBackColorClasses } from "@/components/common-table/columns/opportunitiesColumns";

type CallRecord = {
    id: number;
    contact: {
        phone_no: string | null;
    };
    formatted_created_at: string;
    formatted_duration: string;
    recording_url?: string
};

type TransformedCall = {
    id: string;
    number: string;
    type: string;
    date: string;
    time: string;
    duration: string;
    recording_url?: string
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

        const time = dateObj.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
        })
        // Build transformed call object
        const call: TransformedCall = {
            id: String(item.id),
            number: item.contact?.phone_no || "",
            type: item.contact?.phone_no && contactDataById.phone_no === item.contact?.phone_no ? "Primary No" : "Secondary No",
            date: formattedDate,
            time: time,
            duration: item.formatted_duration,
        };

        if (item?.recording_url) {
            call.recording_url = item.recording_url
        }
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
    time: string;
    duration: string;
    recording_url?: string
    onDelete?: () => void;
}

function CallCard({ number, type, date, time, duration, recording_url, onDelete }: CallCardProps) {
    return (
        <div className="w-full max-w-full flex flex-col sm:flex-row justify-between items-start sm:items-center border rounded-xl p-4 gap-4 bg-white shadow-sm">
            <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 text-[#455DE4]">
                    <img src="/images/ClientInfoIcons/callIn.svg" alt="call-in" className="w-4 h-4" />
                    <p className="text-sm font-medium">{number}</p>
                </div>
                {recording_url && recording_url !== "" && (
                    <>
                        <div className="flex items-center gap-2">
                            <Videotape className="w-4 h-4 text-red-300" />
                            <p className="text-md text-[#8E8E8E]">Recording</p>
                            {/* <Play className="w-4 h-4 text-[#8E8E8E] hover:text-[var(--crm-btn-color)] cursor-pointer hover:scale-110" onClick={() => window.open(recording_url, "_blank")} /> */}
                            <AudioPlayerPopup recording_url={recording_url} />
                        </div>
                    </>
                )}
                <p className="text-xs text-[#8E8E8E]">{type}</p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 w-full sm:w-auto justify-between sm:justify-end">
                <div className="flex flex-col items-start sm:items-end gap-1">
                    <p className="text-xs text-[#535862]">{date}</p>
                    <p className="text-xs text-[#535862]">{time}</p>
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

        const formattedMessage: any = {
            id: message.id,
            sender:
                message.direction === "outgoing"
                    ? "me"
                    : "client",
            name: message.loggable.first_name,
            text: message.message,
            time,
            avatar: message.loggable.profile,
            status: (msgResponse.hasOwnProperty("error") || message.status === 0) ? "failed" : "sent"
        }

        if (!grouped[dateKey]) {
            grouped[dateKey] = []
        }
        if (message.hasOwnProperty("template_data") && message.is_template_message) {
            const btnText = message.template_data.components.find((item: any) => item.type === "BUTTONS")
            formattedMessage.isTemplate = true,
                formattedMessage.templateData = message.template_data,
                formattedMessage.templateData.button_text = btnText?.buttons[0].text,
                formattedMessage.text = (message.status === 0 && message.template_data?.preview_text + '\n\n' + message.message) || message.template_data?.preview_text || message.template_data.body || "Template message",
                formattedMessage.headerImage = message.template_data?.header?.image ? `data:${message.template_data?.header.image.mimeType};base64,${message.template_data?.header.image.data}` :
                    message.template_data?.media_urls
        }
        if (message.attachments.length > 0) {
            formattedMessage.attachments = message.attachments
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

export function MessageAttachments({ msg, downloadFileFromChat }: any) {
    const [preview, setPreview] = useState<{ type: string; url: string } | null>(null);

    const handlePreview = (type: string, url: string) => {
        setPreview({ type, url });
    };

    const handleClose = () => setPreview(null);

    return (
        <>
            {msg.attachments.map((attachment: any, idx: number) => {
                const { type, url, file_name } = attachment;

                if (type?.startsWith("image/")) {
                    return (
                        <div key={idx} className="flex items-center">
                            <img
                                src={url}
                                alt={`Attachment ${idx}`}
                                className="w-40 h-40 object-cover rounded-md cursor-pointer hover:opacity-90 transition"
                                onClick={() => handlePreview(type, url)}
                            />
                        </div>
                    );
                }

                if (type?.startsWith("video/") || type?.startsWith("audio/")) {
                    return (
                        <div key={idx} className="flex items-center gap-2">
                            <PlayCircle
                                className="w-5 h-5 text-[var(--crm-btn-color)] cursor-pointer hover:scale-110 transition"
                                onClick={() => handlePreview(type, url)}
                            />
                            <p className="truncate max-w-[200px]">{file_name}</p>
                            <Download
                                className="w-4 h-4 text-[var(--crm-btn-color)] hover:text-[var(--crm-btn-color)] cursor-pointer hover:scale-110"
                                onClick={() => downloadFileFromChat(url, file_name)}
                            />
                        </div>
                    );
                }

                // Fallback: for PDFs, docs, etc.
                return (
                    <div key={idx} className="flex items-center gap-3">
                        <p className="truncate max-w-[200px]">{file_name}</p>
                        <Download
                            className="w-4 h-4 text-[var(--crm-btn-color)] hover:text-[var(--crm-btn-color)] cursor-pointer hover:scale-110"
                            onClick={() => downloadFileFromChat(url, file_name)}
                        />
                    </div>
                );
            })}

            {/* Preview Dialog */}
            <Dialog open={!!preview} onOpenChange={handleClose}>
                <DialogContent className="max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>Preview</DialogTitle>
                    </DialogHeader>
                    {preview?.type?.startsWith("video/") && (
                        <video
                            src={preview.url}
                            controls
                            className="w-full max-h-[80vh] rounded-lg"
                        />
                    )}
                    {preview?.type?.startsWith("audio/") && (
                        <audio
                            src={preview.url}
                            controls
                            className="w-full rounded-lg"
                        />
                    )}
                    {preview?.type?.startsWith("image/") && (
                        <img
                            src={preview.url}
                            alt="Preview"
                            className="w-full rounded-lg object-contain max-h-[80vh]"
                        />
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

function MessagesList({ messages, isWhatsApp, MessageStatusIcon }: any) {
    const getDateLabel = (date: Date) => {
        if (isToday(date)) return "Today";
        if (isYesterday(date)) return "Yesterday";
        return format(date, "dd MMM yyyy");
    };
    const chatsLoading = useContactStore((state) => state.chatsLoading);

    let lastDate = "";
    const downloadFileFromChat = (url: any, name: any) => {
        const link = document.createElement("a");
        link.href = url;
        link.download = name;
        link.target = "_blank";
        link.click();
    }
    return (
        <div className="space-y-4">
            {chatsLoading ? (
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
                                        <Avatar className='w-8 h-8 rounded-full mr-2 flex-shrink-0'>
                                            <AvatarImage src={msg.avatar} alt={msg.name} />
                                            <AvatarFallback className={`font-bold text-xs`}>{msg.name[0]}</AvatarFallback>
                                        </Avatar>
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
                                                    {(() => {
                                                        const data = msg.headerImage;

                                                        if (data?.IMAGE) {
                                                            return (
                                                                <img
                                                                    src={data.IMAGE.url}
                                                                    alt="Template Header"
                                                                    className="w-full max-w-[300px] h-40 object-cover rounded-lg"
                                                                />
                                                            );
                                                        } else if (data?.VIDEO) {
                                                            return (
                                                                <video
                                                                    controls
                                                                    className="w-full max-w-[300px] h-40 object-cover rounded-lg"
                                                                >
                                                                    <source src={data.VIDEO.url} type="video/mp4" />
                                                                    Your browser does not support the video tag.
                                                                </video>
                                                            );
                                                        } else if (data?.PDF) {
                                                            return (
                                                                <a
                                                                    href={data.PDF.url}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="w-full max-w-[300px] h-40 flex items-center justify-center bg-gray-100 border rounded-lg text-blue-600 font-medium hover:underline"
                                                                >
                                                                    📄 View PDF
                                                                </a>
                                                            );
                                                        } else if (data?.LOCATION) {
                                                            const { latitude, longitude, name } = data.LOCATION;
                                                            return (
                                                                <iframe
                                                                    src={`https://maps.google.com/maps?q=${latitude},${longitude}&z=15&output=embed`}
                                                                    className="w-full max-w-[300px] h-40 rounded-lg"
                                                                    title={name || "Location Preview"}
                                                                ></iframe>
                                                            );
                                                        } else {
                                                            return (
                                                                <div className="w-full max-w-[300px] h-40 bg-gray-200 rounded-lg flex items-center justify-center text-sm text-gray-500">
                                                                    No Preview Available
                                                                </div>
                                                            );
                                                        }
                                                    })()}
                                                </div>
                                            )
                                            }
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

                                            {msg.text && <div className="whitespace-pre-line">{msg.text}</div>}
                                            {/* {msg.attachments && msg.attachments.length > 0 && (
                                                <div className="flex flex-wrap gap-2 mt-2">
                                                    {msg.attachments.map((attachment: any, idx: number) => {
                                                        return (
                                                            attachment.type === 'image/jpeg' || attachment.type === 'image/png' || attachment.type === 'image/jpg' ?
                                                                (<div key={idx} className="flex items-center">
                                                                    <img
                                                                        src={attachment.url}
                                                                        alt={`Attachment ${idx}`}
                                                                        className="w-40 h-40 object-cover rounded-md"
                                                                    />
                                                                </div>)
                                                                : (
                                                                    <div key={idx} className="flex items-center gap-3">
                                                                        <p>{attachment.file_name}</p>
                                                                        <Download className="w-4 h-4 text-[var(--crm-btn-color)] hover:text-[var(--crm-btn-color)] cursor-pointer hover:scale-110" onClick={() => downloadFileFromChat(attachment.url, attachment.file_name)} />
                                                                    </div>
                                                                )
                                                        )
                                                    })}
                                                </div>
                                            )} */}
                                            {msg.attachments && msg.attachments.length > 0 && <MessageAttachments msg={msg} downloadFileFromChat={downloadFileFromChat} />}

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
    const navigate = useNavigate()
    const { identifier } = useParams({ strict: false })
    const [messages, setMessages] = useState<any[]>([]);
    const [input, setInput] = useState('');
    const [fromPopOverOpen, setFromPopOverOpen] = useState(false)
    const [toPopOverOpen, setToPopOverOpen] = useState(false)
    const [showEmojiPicker, setShowEmojiPicker] = useState(false)
    const [loading, setIsLoading] = useState(false);
    const [attachmentFileTrigger, setAttachmentFileTrigger] = useState(false)
    const fileInputFromDeviceRef = useRef<HTMLInputElement | null>(null)
    const [attachments, setAttachments] = useState<File[]>([])

    const sanitizedPhone = contactData?.phone_no?.replace(/\D/g, "") ?? "";
    const plusPhone = sanitizedPhone ? `+${sanitizedPhone}` : "";

    // const [twilioStatus, setTwilioStatus] = useState(false);
    // const [twilioConfig, setTwilioConfig] = useState<any>({});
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
    // const [whatsAppStatus, setWhatsAppStatus] = useState(false);
    const whatsAppStatus = useConnectionStatusStore((state) => state.whatsAppConnectionStatus)
    const twilioStatus = useConnectionStatusStore((state) => state.twilioConnectionStatus)
    const twilioConfig = useConnectionStatusStore((state) => state.twilioConfig)
    const whatsAppConfig = useConnectionStatusStore((state) => state.whatsAppConfig)

    // Phone numbers
    const SMSfromNumbersArray = twilioConfig ? [twilioConfig['TWILIO_FROM']] : ["Please configure Twilio"]
    // const SMStoNumbersArray = ["+919019095749"]
    const WHATSAPPfromNumbersArray = whatsAppConfig ? [whatsAppConfig['whatsapp_from_number']] : ["Please configure WhatsApp"]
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
            (payload.message?.trim() !== "" || payload.template_data || payload.attachments.length > 0)
        )
    }

    // Prepare WhatsApp template message payload
    const prepareTemplatePayload = (templateData: any) => {
        const payload: any = {
            type: "WHATSAPP",
            contact_id: contactId,
            phone_no: contactData?.phone_no?.replace(/\D/g, ""),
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

        } catch (error: any) {
            console.error('Error sending template:', error);
            updateMessageStatus(messageId, 'failed');
            let errorMsg = 'Failed to send template message!';
            if (error?.response?.data?.message) {
                errorMsg = error.response.data.message;
            } else if (error?.message) {
                errorMsg = error.message;
            }
            toast.error(errorMsg, { duration: 3000 });
        } finally {
            setIsLoading(false);
        }
    };


    const handleSend = async (number: string, inputValue?: any) => {
        const text = inputValue || input;
        if (!text.trim() && attachments.length === 0) return toast.error('Please enter message', { duration: 3000 });

        const messageId = Date.now();
        const type = isWhatsApp ? "WHATSAPP" : "SMS";

        // ✅ Use FormData instead of JSON
        const formData = new FormData();
        formData.append("type", type);
        formData.append("contact_id", contactId.toString());
        formData.append("phone_no", number);
        formData.append("message", text.trim());

        if (attachments.length > 0 && type === "WHATSAPP") {
            for (let i = 0; i < attachments.length; i++) {
                formData.append("attachments[]", attachments[i]);
            }
        }

        // Validation (your existing check)
        if (isPayloadValid({ type, contact_id: contactId, phone_no: number, message: text.trim(), attachments })) {
            const newMessage: Message = {
                id: messageId,
                sender: "me",
                name: "You",
                text: text.trim(),
                time: new Date().toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                }),
                status: "sending",
            };

            addMessageToChat(newMessage);
            setIsLoading(true);

            try {
                // ✅ sendMessage now called with FormData
                await sendMessage(formData);
                updateMessageStatus(messageId, "sent");

                // Simulate delivery status
                setTimeout(() => updateMessageStatus(messageId, "delivered"), 2000);

                setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails);
                toast.success("Message sent successfully!", { duration: 3000 });
            } catch (error: any) {
                console.error("Error sending message:", error);
                updateMessageStatus(messageId, "failed");

                let errorMsg = "Failed to send message!";
                if (error?.response?.data?.message) {
                    errorMsg = error.response.data.message;
                } else if (error?.message) {
                    errorMsg = error.message;
                }

                toast.error(errorMsg, { duration: 3000 });
            } finally {
                setIsLoading(false);
            }

            setInput("");
        } else {
            toast.error("Please check your message details!", { duration: 3000 });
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


    const handleDeviceUploadClick = () => {
        // Trigger hidden file input click
        fileInputFromDeviceRef.current?.click();
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = event.target.files;
        if (files && files.length > 0) {
            setAttachmentFileTrigger(true);
            const newFiles = Array.from(files)
            setAttachments((prev) => [...prev, ...newFiles])
        }
    }

    useEffect(() => {
        setMessages(
            [...initialMessages]
                .reverse()
                .map((group: any) => ({
                    ...group,
                    messages: [...group.messages].reverse(),
                }))
        );
    }, [initialMessages])

    // Listen for template selection and auto-send
    useEffect(() => {
        if (selectedWhatsAppTemplate && openStartWithTemplate === false && templateSend) {
            // Template was prepared, now send it
            handleTemplateSend();
        }
    }, [selectedWhatsAppTemplate]);


    const containerRef = useRef<HTMLDivElement>(null);

    // Scroll to bottom whenever items change
    useEffect(() => {
        if (containerRef.current) {
            containerRef.current.scrollTop = containerRef.current.scrollHeight;
        }
    }, [messages]);

    return (
        <>
            <div className="sticky top-0 bg-white p-3 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <Avatar className="w-8 h-8">
                        <AvatarImage src={contactData?.profile} />
                        <AvatarFallback>{contactData?.first_name?.charAt(0) ?? '?'}</AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium">{contactData?.first_name}</span>
                </div>

                <div className="flex items-center gap-6 text-sm text-gray-500 flex-wrap lg:justify-end">
                    {/* From */}
                    <Popover open={fromPopOverOpen} onOpenChange={setFromPopOverOpen}>
                        <PopoverTrigger asChild>
                            <button className="flex items-center gap-2 hover:text-gray-700 min-w-30 justify-between">
                                <div className="flex items-center gap-1">
                                    <span>From: </span>
                                    <span className="font-medium text-gray-800">{isWhatsApp ? whatsAppConfig?.['whatsapp_from_number'] : (twilioConfig?.TWILIO_FROM ? twilioConfig.TWILIO_FROM.replace(/\D/g, "") : "")}</span>
                                </div>
                            </button>
                        </PopoverTrigger>
                        <PopoverContent className="w-40 flex flex-col gap-1">
                            {(isWhatsApp ? WHATSAPPfromNumbersArray : SMSfromNumbersArray).map((num) => (
                                <span
                                    key={String(num)}
                                    onClick={() => { setFromPopOverOpen(false) }}
                                    className="text-sm cursor-pointer hover:text-muted-foreground border-b p-2"
                                >
                                    {String(num || "").replace(/\D/g, "")}
                                </span>
                            ))}
                        </PopoverContent>
                    </Popover>

                    {/* To */}
                    <Popover open={toPopOverOpen} onOpenChange={setToPopOverOpen}>
                        <PopoverTrigger asChild>
                            <button className="flex items-center gap-1 hover:text-gray-700 min-w-30 justify-between flex-wrap">
                                <div className="flex items-center gap-1">
                                    <span>To: </span>
                                    <span className="font-medium text-gray-800">{isWhatsApp ? sanitizedPhone : (plusPhone || contactData?.phone_no || "")}</span>
                                </div>
                            </button>
                        </PopoverTrigger>
                        <PopoverContent className="w-40 flex flex-col gap-1">
                            {([sanitizedPhone]).map((num) => (
                                <span
                                    key={num || "no-number"}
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

            <div className={`flex-1 overflow-y-auto p-3 space-y-4 bg-white ${attachmentFileTrigger ? 'hidden' : ''}`} ref={containerRef}>
                {messages.length === 0 ?
                    (
                        <EmptyCardState
                            imageSrc={EmptyNoText}
                            title="No messages yet."
                            description="Start a new chat to stay connected."
                        />
                    ) :
                    (
                        <MessagesList
                            messages={messages}
                            isWhatsApp={isWhatsApp}
                            MessageStatusIcon={MessageStatusIcon}
                        />
                    )}
            </div>

            {attachmentFileTrigger ? (
                <MediaPreview setOpen={setAttachmentFileTrigger} setAttachments={setAttachments} attachments={attachments} callBack={handleSend} contactData={contactData} />
            ) :
                <>
                    {!isWhatsApp || (canSendCustomMessage && isWhatsApp && contactData?.dnd_whatsapp !== 1) ? (
                        contactData?.dnd_sms === 1 ? (<div className="text-center text-gray-500 text-sm">You are on Do Not Disturb mode. You can't send messages.</div>) :
                            twilioStatus ? (
                                <div className="sticky bottom-0 bg-white border-t p-3 flex flex-wrap sm:flex-nowrap items-center gap-2">
                                    <Popover open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
                                        <PopoverTrigger asChild>
                                            <div data-popover-trigger>
                                                <Button variant="ghost" size="icon">
                                                    <Smile className="w-5 h-5" />
                                                </Button>
                                            </div>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-full max-h-[345px] overflow-y-scroll">
                                            <div className="grid grid-cols-5 gap-2 p-2">
                                                {emojis.map(emoji => (
                                                    <Button
                                                        key={emoji}
                                                        className="p-2 hover:bg-gray-100 rounded text-lg transition-colors"
                                                        variant="ghost"
                                                        onClick={() => {
                                                            handleEmojiClick(emoji);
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
                                        onKeyDown={(e) => e.key === 'Enter' && handleSend(isWhatsApp ? sanitizedPhone : plusPhone)}
                                        className="flex-1 text-sm px-4 py-2 border border-gray-200 rounded-md focus:outline-none w-auto sm:w-auto"
                                        placeholder="Start typing..."
                                    />

                                    {isWhatsApp && <Popover>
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
                                                    className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] hover:rounded-lg h-full py-4 px-4"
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
                                                    accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.mp4"
                                                />
                                            </div>
                                        </PopoverContent>
                                    </Popover>}

                                    <button onClick={() => handleSend(plusPhone)} disabled={input === ''}>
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
                                <div className="sticky bottom-0 bg-white border-t p-3 flex flex-wrap sm:flex-nowrap items-center gap-2 justify-center">
                                    <Button variant='default' className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white rounded-md w-[155px] h-[48px]"
                                        onClick={() => navigate({ to: `/${identifier}/integrations` })}
                                    >
                                        Connect Twillio
                                    </Button>
                                </div>
                            )
                    ) : (
                        contactData?.dnd_whatsapp === 1 ? (
                            <div className="text-center text-gray-500 text-sm">You are on Do Not Disturb mode. You can't send messages.</div>)
                            : contactData?.dnd_whatsapp === 0 && whatsAppStatus ? (
                                <div className="sticky bottom-0 bg-white border-t p-3 flex flex-wrap sm:flex-nowrap items-center gap-2">
                                    <div className="flex items-center justify-between w-full" onClick={() => setOpenStartWithTemplate(true)}>
                                        <p className="font-semibold text-xs">Please make sure to use the template before starting a chat.</p>
                                        <p className="text-xs text-[var(--crm-btn-color)] cursor-pointer font-semibold">Use Template</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="sticky bottom-0 bg-white border-t p-3 flex flex-wrap sm:flex-nowrap items-center gap-2 justify-center">
                                    <Button variant='default' className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white rounded-md w-[155px] h-[48px]"
                                        onClick={() => navigate({ to: `/${identifier}/integrations` })}
                                    >
                                        Connect WhatsApp
                                    </Button>
                                </div>
                            ))
                    }
                </>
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
                setTemplateList={setTemplateList}
                templateList={templateList}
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

// type EmailHistoryProps = {
//     groupedEmails: any;
//     onDelete?: (id: string) => void;
//     activeTab?: string
//     showCreationModel?: boolean;
//     setOpenConfirmDelete: any
//     searchValues: any
//     emails: any
//     setShowCreationModel: any
// }
// export const downloadFile = async (fileUrl: string, fileName?: string) => {
//     try {
//         const finalUrl = normalizeFileUrl(fileUrl);

//         const response = await fetch(finalUrl, { method: "GET" });
//         if (!response.ok) {
//             throw new Error(`Failed to fetch file: ${response.statusText}`);
//         }

//         const blob = await response.blob();
//         const url = window.URL.createObjectURL(blob);

//         const link = document.createElement("a");
//         link.href = url;
//         link.download = fileName || finalUrl.split("/").pop() || "download";
//         document.body.appendChild(link);
//         link.click();

//         link.remove();
//         window.URL.revokeObjectURL(url);
//     } catch (error) {
//         console.error("Download failed:", error);
//     }
// };
export const downloadFile = (fileUrl: string, fileName?: string) => {
    try {
        const finalUrl = normalizeFileUrl(fileUrl);

        const link = document.createElement('a');
        link.href = finalUrl;

        // If filename is provided, set download attribute
        if (fileName) {
            link.setAttribute('download', fileName);
        } else {
            // fallback to original filename
            const name = finalUrl.split('/').pop() || 'download';
            link.setAttribute('download', name);
        }

        // link.setAttribute('target', '_blank');
        document.body.appendChild(link);
        link.click();
        link.remove();
    } catch (error) {
        console.error('Download failed:', error);
    }
};

const normalizeFileUrl = (url: string) => {
    if (import.meta.env.DEV) {
        // Strip local backend prefix and keep only the /storage part
        return url.replace(/^http:\/\/localhost\/crm\/backend\/public\/+/, "/");
    }
    // In production, use the server-provided URL directly
    return url;
};

function formatEmail(email: any) {
    return {
        id: String(email.id),
        // author: `${email.contact?.first_name || ""} ${email.contact?.last_name || ""}`.trim(),
        author: `${email.to_email.split('@')[0]}`.trim(),
        avatar: email.contact?.profile || "",
        subject: email.subject,
        content: email.body,
        date: email.formatted_sent_at,
        tagCount: email.attachments?.length || undefined,
        isStarred: email.is_favorite || false,
        isImportant: email.is_important || false,
        emails: {
            to: email.to_email,
            cc: Array.isArray(email.cc) ? email.cc.join(", ") : email.cc,
            bcc: Array.isArray(email.bcc) ? email.bcc.join(", ") : email.bcc
        },
        email: email?.contact?.email,
        contactId: email?.contact?.id,
        attachments: email.attachments || [],
        replies: email.replies.map((reply: any) => formatEmail(reply)),
    };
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
        const formattedEmail = formatEmail(email);

        // Add into the correct month-year group
        if (!acc[monthYear]) {
            acc[monthYear] = [];
        }
        acc[monthYear].push(formattedEmail);

        return acc;
    }, {});
}

export const handlePrint = (email: any) => {
    const printWindow = window.open("", "_blank", "width=800,height=600");
    if (!printWindow) return;

    const getAllEmails = (emailData: any): any[] => {
        let emails = [emailData];
        if (emailData.replies && emailData.replies.length > 0) {
            emailData.replies.forEach((reply: any) => {
                emails = [...emails, ...getAllEmails(reply)];
            });
        }
        return emails;
    };

    const allEmails = getAllEmails(email);
    const currentDate = new Date().toLocaleString('en-US', {
        month: '2-digit',
        day: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });

    const printContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>CRM - ${email.subject}</title>
                <style>
                    * {
                        margin: 0;
                        padding: 0;
                        box-sizing: border-box;
                    }
                    body {
                        font-family: Arial, sans-serif;
                        padding: 40px;
                        background: white;
                        color: #000;
                        font-size: 13px;
                        line-height: 1.5;
                    }
                    .print-header {
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        margin-bottom: 30px;
                        padding-bottom: 10px;
                    }
                    .gmail-logo {
                        display: flex;
                        align-items: center;
                        gap: 8px;
                        font-size: 20px;
                        color: #5f6368;
                    }
                    .print-info {
                        text-align: right;
                        color: #5f6368;
                        font-size: 11px;
                    }
                    .email-subject {
                        font-size: 18px;
                        font-weight: normal;
                        margin-bottom: 5px;
                        color: #000;
                    }
                    .message-count {
                        color: #5f6368;
                        font-size: 12px;
                        margin-bottom: 30px;
                    }
                    .email-container {
                        margin-bottom: 30px;
                        page-break-inside: avoid;
                    }
                    .email-header {
                        margin-bottom: 15px;
                        padding-bottom: 10px;
                        border-bottom: 1px solid #e0e0e0;
                    }
                    .sender-info {
                        font-weight: bold;
                        margin-bottom: 3px;
                    }
                    .email-meta {
                        color: #5f6368;
                        font-size: 12px;
                        line-height: 1.6;
                    }
                    .email-meta-row {
                        margin: 2px 0;
                    }
                    .email-meta-label {
                        display: inline-block;
                        font-weight: bold;
                        min-width: 60px;
                    }
                    .email-body {
                        margin: 15px 0;
                        line-height: 1.6;
                        color: #000;
                    }
                    .email-body * {
                        max-width: 100%;
                    }
                    .email-body img {
                        max-width: 100%;
                        height: auto;
                    }
                    .quoted-text {
                        color: #888;
                        padding-left: 10px;
                        border-left: 2px solid #ccc;
                        margin-top: 15px;
                    }
                    .separator {
                        border-bottom: 1px solid #e0e0e0;
                        margin: 25px 0;
                    }
                    @media print {
                        body {
                            padding: 20px;
                        }
                        .email-container {
                            page-break-inside: avoid;
                        }
                    }
                </style>
            </head>
            <body>
                <div class="print-header">
                    <div class="gmail-logo">
                        <svg width="24" height="24" viewBox="0 0 24 24">
                            <path fill="#EA4335" d="M5 5v14h14V5H5zm12 12H7V7h10v10z"/>
                        </svg>
                        <span>CRM</span>
                    </div>
                    <div class="print-info">
                        ${currentDate}<br>
                        1 sheet of paper
                    </div>
                </div>

                <div class="email-subject">${email.subject || 'No Subject'}</div>
                <div class="message-count">${allEmails.length} message${allEmails.length > 1 ? 's' : ''}</div>

                ${allEmails.map((emailItem, index) => {
        const cleanBody = emailItem.content
            ? emailItem.content.replace(/<span[^>]*style=['"]color:\s*gray[^>]*>[\s\S]*?<\/span>/gi, '')
            : '';

        return `
                        <div class="email-container">
                            <div class="email-header">
                                <div class="sender-info">
                                    ${emailItem.author || 'Unknown Sender'} &lt;${emailItem.emails?.to || emailItem.email || ''}&gt;
                                </div>
                                <div class="email-meta">
                                    <div class="email-meta-row">
                                        <span class="email-meta-label">Reply-To:</span> ${emailItem.emails?.to || ''}
                                    </div>
                                    <div class="email-meta-row">
                                        <span class="email-meta-label">To:</span> ${emailItem.emails?.to || ''}
                                    </div>
                                    ${emailItem.emails?.cc ? `
                                    <div class="email-meta-row">
                                        <span class="email-meta-label">Cc:</span> ${emailItem.emails.cc}
                                    </div>
                                    ` : ''}
                                </div>
                            </div>
                            <div class="email-body">
                                ${cleanBody}
                            </div>
                            ${index < allEmails.length - 1 ? '<div class="separator"></div>' : ''}
                        </div>
                    `;
    }).join('')}

                <script>
                    window.onload = function() {
                        setTimeout(function() {
                            window.print();
                        }, 250);
                    };
                </script>
            </body>
            </html>
        `;

    printWindow.document.write(printContent);
    printWindow.document.close();
};

interface EmailThreadProps {
    email: any;
    handlePrint: (email: any) => void;
    downloadFile: (file: any) => void;
    onDelete?: (id: string) => void;
    level?: number;
    isLast?: boolean;
}



// Individual Email Message Component (Gmail-like)
const EmailMessage: React.FC<{
    email: any;
    handlePrint: any;
    downloadFile: any;
    onDelete?: any;
    level: number;
    isExpanded: boolean;
    onToggleExpand: () => void;
    onReply: () => void;
    onStar: (isStarred: boolean) => void;
}> = ({ email, handlePrint, downloadFile, onDelete, level, isExpanded, onToggleExpand, onReply, onStar }) => {
    // const [showActions, setShowActions] = useState(false);

    return (
        <div
            className={`group relative bg-white border-b hover:shadow-sm transition-all ${level > 0 ? 'ml-12' : ''}`}
        // onMouseEnter={() => setShowActions(true)}
        // onMouseLeave={() => setShowActions(false)}
        >
            {/* Collapsed View */}
            {!isExpanded && (
                <div
                    className="flex items-center gap-3 px-4 py-3 cursor-pointer"
                    onClick={onToggleExpand}
                >
                    <Avatar className="w-10 h-10">
                        <AvatarImage src={email.avatar} />
                        <AvatarFallback className={`${fallBackColorClasses[email.id % fallBackColorClasses.length]} text-white text-sm font-semibold`}>
                            {email.author?.charAt(0)?.toUpperCase()}
                        </AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-gray-900">
                                {email.author}
                            </span>
                            {email.tagCount > 0 && (
                                <span className="flex items-center gap-1 bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full">
                                    📎 {email.tagCount}
                                </span>
                            )}
                        </div>
                        <p className="text-sm text-gray-600 truncate">
                            {email.subject}
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-500">{email.date}</span>
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onStar(!email.isStarred);
                            }}
                            className="opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                            {email.isStarred ? (
                                <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                            ) : (
                                <Star className="w-4 h-4 text-gray-400 hover:text-gray-600" />
                            )}
                        </button>
                    </div>
                </div>
            )}

            {/* Expanded View */}
            {isExpanded && (
                <div className="px-4 py-4">
                    {/* Header */}
                    <div className="flex items-start gap-3 mb-4">
                        <Avatar className="w-10 h-10">
                            <AvatarImage src={email.avatar} />
                            <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white text-sm font-semibold">
                                {email.author?.charAt(0)?.toUpperCase()}
                            </AvatarFallback>
                        </Avatar>

                        <div className="flex-1">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="font-semibold text-sm text-gray-900">
                                            {email.author}
                                        </span>
                                        <span className="text-xs text-gray-500">
                                            {email.date}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1 text-xs text-gray-600 mt-1">
                                        <span>to</span>
                                        <span className="font-medium">{email.emails?.to}</span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-1">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onStar(!email.isStarred);
                                        }}
                                        className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                                    >
                                        {email.isStarred ? (
                                            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                                        ) : (
                                            <Star className="w-4 h-4 text-gray-400" />
                                        )}
                                    </button>
                                    <button
                                        onClick={onReply}
                                        className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                                    >
                                        <Reply className="w-4 h-4 text-gray-600" />
                                    </button>
                                    <button
                                        onClick={() => handlePrint(email)}
                                        className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                                    >
                                        <Printer className="w-4 h-4 text-gray-600" />
                                    </button>
                                    {onDelete && (
                                        <button
                                            onClick={() => onDelete(email.id)}
                                            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                                        >
                                            <Trash2 className="w-4 h-4 text-gray-600" />
                                        </button>
                                    )}
                                    <button
                                        onClick={onToggleExpand}
                                        className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                                    >
                                        <ChevronUp className="w-4 h-4 text-gray-600" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Email Content */}
                    <div className="ml-13 mb-4">
                        <div
                            className="text-sm text-gray-800 leading-relaxed prose prose-sm max-w-none"
                            dangerouslySetInnerHTML={{ __html: email.content }}
                        />
                    </div>

                    {/* Attachments */}
                    {email.attachments && email.attachments.length > 0 && (
                        <div className="ml-13 mb-4">
                            <div className="flex flex-wrap gap-2">
                                {email.attachments.map((attachment: any, idx: number) => (
                                    <div
                                        key={idx}
                                        className="flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm hover:bg-gray-100 cursor-pointer"
                                        onClick={() => downloadFile(attachment)}
                                    >
                                        <span>📎</span>
                                        <span className="text-gray-700">{attachment.name}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Quick Actions */}
                    <div className="ml-13 flex gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={onReply}
                            className="text-sm"
                        >
                            <Reply className="w-3 h-3 mr-1" />
                            Reply
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={onReply}
                            className="text-sm"
                        >
                            Forward
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
};

// Recursive Email Thread Component
export const EmailThread: React.FC<EmailThreadProps> = ({
    email,
    handlePrint,
    downloadFile,
    onDelete,
    level = 0,
}) => {
    const [expandedEmails, setExpandedEmails] = useState<Set<string>>(new Set([email.id]));
    const [replyingTo, setReplyingTo] = useState<string | null>(null);
    const setIsAnyThingChangedInContactDetails = useContactStore((state) => state.setIsAnyThingChangedInContactDetails)
    const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)

    const toggleExpand = (emailId: string) => {
        setExpandedEmails(prev => {
            const newSet = new Set(prev);
            if (newSet.has(emailId)) {
                newSet.delete(emailId);
            } else {
                newSet.add(emailId);
            }
            return newSet;
        });
    };

    const handleStar = async (id: any, isStarred: number) => {
        try {
            await updateEmailLog(id, { is_favorite: isStarred, is_read: 1 })
            setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
            toast.success(`Email marked as ${isStarred === 1 ? 'favorite' : 'normal'}.`, { duration: 3000 })
        } catch (error) {
            toast.error('Failed to star email!', { duration: 3000 })
        }
    }

    const renderEmail = (emailData: any, currentLevel: number) => {
        const isExpanded = expandedEmails.has(emailData.id);
        const isReplying = replyingTo === emailData.id;

        return (
            <div key={emailData.id}>
                <EmailMessage
                    email={emailData}
                    handlePrint={handlePrint}
                    downloadFile={downloadFile}
                    onDelete={onDelete}
                    level={currentLevel}
                    isExpanded={isExpanded}
                    onToggleExpand={() => toggleExpand(emailData.id)}
                    onReply={() => setReplyingTo(isReplying ? null : emailData.id)}
                    onStar={(starred) => handleStar(emailData.id, starred ? 1 : 0)}
                />

                {/* Reply Editor */}
                {isReplying && (
                    <div className={`px-4 py-4 bg-gray-50 ${currentLevel > 0 ? 'ml-12' : ''}`}>
                        <ReplyEditor
                            open={isReplying}
                            setOpen={(open) => !open && setReplyingTo(null)}
                            mailId={emailData.id}
                            email={emailData}
                        />
                    </div>
                )}

                {/* Nested Replies */}
                {emailData.replies && emailData.replies.length > 0 && (
                    <div className="relative">
                        {/* Connection Line for nested emails */}
                        {currentLevel > 0 && (
                            <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gray-200" />
                        )}
                        {emailData.replies.map((reply: any, index: number) => (
                            <React.Fragment key={reply.id || index}>
                                {renderEmail(reply, currentLevel + 1)}
                            </React.Fragment>
                        ))}
                    </div>
                )}
            </div>
        );
    };

    return <div className="bg-white">{renderEmail(email, level)}</div>;
};

// Updated EmailCard Component (Gmail-like container)
export const EmailCard: React.FC<{
    email: any;
    onDelete?: (id: string) => void;
    handlePrint: any;
    downloadFile: any;
}> = ({ email, onDelete, handlePrint, downloadFile }) => {
    const emailCardRef = useRef<HTMLDivElement | null>(null);

    return (
        <div
            ref={emailCardRef}
            className="bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden"
        >
            {/* Email Subject Header */}
            <div className="px-6 py-4 border-b bg-gray-50">
                <h2 className="text-xl font-semibold text-gray-900">{email.subject}</h2>
                <div className="flex items-center gap-2 mt-1">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                        Inbox
                    </span>
                </div>
            </div>

            {/* Thread Container */}
            <EmailThread
                email={email}
                handlePrint={() => handlePrint(email)}
                downloadFile={downloadFile}
                onDelete={onDelete}
            />
        </div>
    );
};

// Updated EmailHistory Component
export const EmailHistory: React.FC<{
    groupedEmails: any;
    onDelete: any;
    activeTab: string;
    showCreationModel: boolean;
    setOpenConfirmDelete: any;
    searchValues: any;
    emails: any;
    setShowCreationModel: any;
}> = ({
    groupedEmails,
    onDelete,
    activeTab,
    showCreationModel,
    setOpenConfirmDelete,
    searchValues,
    emails,
    setShowCreationModel
}) => {
        const isEmpty =
            Object.keys(groupedEmails).length === 0 ||
            Object.values(groupedEmails).every((emails: any) => emails.length === 0);

        if (isEmpty) {
            return (
                <div className="flex flex-col items-center justify-center py-12">
                    <div className="text-center">
                        <div className="text-6xl mb-4">📭</div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                            Inbox is clear
                        </h3>
                        <p className="text-sm text-gray-500 mb-4">
                            No new mail right now—check back later.
                        </p>
                        <Button onClick={() => setShowCreationModel(!showCreationModel)}>
                            Compose
                        </Button>
                    </div>
                </div>
            );
        }

        return (
            <div className="flex flex-col gap-6">
                {showCreationModel && <CreationModel mode={activeTab} profileData={emails} />}

                {Object.entries(groupedEmails).map(([month, emails]: [any, any]) => {
                    const filteredEmails = emails.filter((email: any) =>
                        email.subject?.toLowerCase().includes(searchValues.email.toLowerCase()) ||
                        email.body?.toLowerCase().includes(searchValues.email.toLowerCase())
                    );

                    if (filteredEmails.length === 0) {
                        return (
                            <div key={month} className="text-center py-8">
                                <p className="text-sm text-gray-500">No emails found</p>
                            </div>
                        );
                    }

                    return (
                        <div key={month} className="space-y-4">
                            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-2">
                                {month}
                            </h4>
                            {filteredEmails.map((email: any) => (
                                <EmailCard
                                    key={email.id}
                                    email={email}
                                    onDelete={() => {
                                        setOpenConfirmDelete(true);
                                        onDelete?.(email.id);
                                    }}
                                    handlePrint={handlePrint}
                                    downloadFile={downloadFile}
                                />
                            ))}
                        </div>
                    );
                })}
            </div>
        );
    };

type Note = {
    id: string;
    author: string;
    avatar: string;
    content: string;
    date: string;
    attachments: any[];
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
            attachments: item.attachments,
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

function NoteCard({ author, avatar, content, date, onDelete, attachments }: NoteCardProps) {
    const [expanded, setExpanded] = useState(false);
    const contentElement = useRef<HTMLParagraphElement>(null);

    const toggleExpanded = () => setExpanded((prev) => !prev);

    useEffect(() => {
        if (contentElement.current) {
            contentElement.current.innerHTML = content
        }
    }, [content]);

    return (
        <div className="border rounded-xl p-4 flex flex-col gap-2 shadow-sm bg-white">
            <div className="flex flex-col sm:flex-row justify-between gap-4 w-full">
                <div className="flex flex-col gap-2 w-full">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap min-w-0">
                            {(content.length > 100 || attachments.length > 0) && (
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
                            <Avatar className='w-6 h-6'>
                                <AvatarImage src={avatar} />
                                <AvatarFallback className={`font-bold text-xs`}>
                                    {author?.charAt(0)}
                                </AvatarFallback>
                            </Avatar>
                            <p className="font-semibold text-sm text-black truncate">{author}</p>
                        </div>

                        <p className="text-xs text-[#535862] whitespace-nowrap">{date}</p>
                    </div>

                    <p className={`text-sm text-gray-700 ${!expanded ? "line-clamp-2" : ""}`} ref={contentElement}>
                        {content}
                    </p>
                    {(attachments.length > 0 && expanded) && (
                        <div className="px-6 py-3">
                            <hr className="border-gray-300 border-b-1 w-full mb-2" />
                            <div className="bg-[#F9F9FF] w-full min-h-32 p-4">
                                <p className="text-sm font-semibold text-black">Attachments</p>
                                <div className="flex gap-2 flex-wrap">
                                    {attachments.map((attachment, index) => (
                                        <div
                                            key={index}
                                            className="border border-gray-300 rounded-md p-2 bg-white flex flex-col justify-between"
                                        >
                                            <div className="flex items-center gap-2">
                                                <img
                                                    src={attachment.type === "image/jpeg" ? EmailAttachedFile1 : EmailAttachedFile}
                                                    alt={attachment.name}
                                                    className="w-4 h-4"
                                                />
                                                <span className="text-xs font-semibold">{attachment.file_name}</span>
                                            </div>
                                            <p
                                                className="text-xs text-[var(--crm-btn-color)] text-end cursor-pointer hover:underline hover:text-[var(--crm-btnHover-color)]"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    downloadFile(attachment.url, attachment.file_name);
                                                }}
                                            >
                                                Download
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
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
    date: { startDate: string, dueDate: string }
    status: "Overdue" | "Completed" | "Upcoming"
    onDelete?: () => void
    avatar: string
    description: string
    attachments: any[]
}

function transformTasks(rawTasks: any[]) {
    // Step 1: sort by start_date
    const sorted = [...rawTasks].sort(
        (a, b) =>
            new Date(a.start_date ?? a.created_at).getTime() - new Date(b.start_date ?? b.created_at).getTime()
    )

    // Step 2: reduce into grouped structure
    return sorted.reduce((acc, task) => {
        const dateObj = new Date(task.start_date ?? task.created_at)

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
            startDate: task.formatted_start_date, // already "dd/mm/yyyy"
            dueDate: task.formatted_due_date,
            status: task.status || "Upcoming", // fallback if null
            description: task.description,
            attachments: task.attachments
        };

        if (!acc[monthYear]) {
            acc[monthYear] = [];
        }
        acc[monthYear].push(formattedTask);

        return acc;
    }, {} as Record<string, { title: string; user: string; date: string; status: string }[]>);
}

function TaskCard({ title, user, date, status, onDelete, avatar, description, attachments }: TaskCardProps) {
    const [expanded, setExpanded] = useState(false)

    const statusColor = {
        Overdue: "bg-red-100 text-red-600",
        Completed: "bg-green-100 text-green-600",
        Upcoming: "bg-purple-100 text-purple-600",
    }[status]

    return (
        <div className="border rounded-xl p-3 flex flex-col gap-3 shadow-sm mb-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex flex-col gap-2 w-full">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
                        <div className="flex flex-col gap-2">
                            <h5 className="font-semibold text-sm text-black">{title}</h5>

                            <div className="flex items-center gap-2">
                                <Avatar className="w-6 h-6">
                                    <AvatarImage src={avatar} />
                                    <AvatarFallback className="font-bold text-xs">
                                        {user?.charAt(0)}
                                    </AvatarFallback>
                                </Avatar>
                                <p className="text-sm text-[#535862]">{user}</p>
                            </div>

                            {date?.startDate?.length > 0 && <div className="flex items-center gap-2 text-xs text-[#8E8E8E]">
                                <img
                                    src="/images/ClientInfoIcons/calender.svg"
                                    alt="calendar"
                                    className="w-4 h-4"
                                />
                                <span className="font-semibold mt-[2px]">Start Date:</span>
                                <span className="text-black font-medium mt-[2px]">{date.startDate}</span>
                            </div>}
                        </div>

                        <div className="flex flex-col sm:items-end items-start gap-2">
                            <span
                                className={`text-xs font-semibold px-2 py-0.5 rounded ${statusColor} h-1/2`}
                            >
                                {status}
                            </span>

                            <div className="items-center gap-2 hidden sm:invisible sm:flex">
                                <Avatar className="w-6 h-6">
                                    <AvatarImage src={avatar} />
                                    <AvatarFallback className="font-bold text-xs">
                                        {user?.charAt(0)}
                                    </AvatarFallback>
                                </Avatar>
                                <p className="text-xs text-[#535862]">{user}</p>
                            </div>

                            {date?.dueDate?.length > 0 && <div className="flex items-center gap-2 text-xs text-[#8E8E8E]">
                                <img
                                    src="/images/ClientInfoIcons/calender.svg"
                                    alt="due date"
                                    className="w-4 h-4"
                                />
                                <span className="font-semibold">Due Date:</span>
                                <span className="text-black font-medium">{date.dueDate}</span>
                            </div>}
                        </div>
                    </div>
                </div>

                <button
                    className="text-gray-400 hover:text-red-500 self-end sm:self-auto"
                    onClick={onDelete}
                >
                    <Trash2 className="w-4 h-4" />
                </button>
            </div>

            {/* Description */}
            {description && (
                <div
                    className="text-sm text-[#535862] cursor-pointer"
                    onClick={() => setExpanded(!expanded)}
                >
                    <p
                        className={`transition-all duration-300 ${expanded
                            ? "line-clamp-none"
                            : "overflow-hidden text-ellipsis whitespace-nowrap"
                            }`}
                        title={!expanded ? description : ""}
                    >
                        {/* <span className="font-semibold text-black">Description: </span> */}
                        {description}
                    </p>
                    {!expanded && description.length > 50 && (
                        <span className="text-blue-600 text-xs ml-1">Read more</span>
                    )}
                </div>
            )}
            {(attachments.length > 0 && expanded) && (
                <div className="px-6 py-3">
                    <hr className="border-gray-300 border-b-1 w-full mb-2" />
                    <div className="bg-[#F9F9FF] w-full min-h-32 p-4">
                        <p className="text-sm font-semibold text-black">Attachments</p>
                        <div className="flex gap-2 flex-wrap">
                            {attachments.map((attachment, index) => (
                                <div
                                    key={index}
                                    className="border border-gray-300 rounded-md p-2 bg-white flex flex-col justify-between"
                                >
                                    <div className="flex items-center gap-2">
                                        <img
                                            src={attachment.type === "image/jpeg" ? EmailAttachedFile1 : EmailAttachedFile}
                                            alt={attachment.name}
                                            className="w-4 h-4"
                                        />
                                        <span className="text-xs font-semibold">{attachment.file_name}</span>
                                    </div>
                                    <p
                                        className="text-xs text-[var(--crm-btn-color)] text-end cursor-pointer hover:underline hover:text-[var(--crm-btnHover-color)]"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            downloadFile(attachment.url, attachment.file_name);
                                        }}
                                    >
                                        Download
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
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
            size: item.size ? `${item.size} KB` : "", // fallback if size not provided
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
    } else if (file.endsWith('.zip')) {
        return zipIcon
    }
}

export function DocumentCard({ file, onDelete }: DocumentCardProps) {
    const [open, setOpen] = useState(false)

    return (
        <>
            {/* Card */}
            <div
                className="border rounded-xl p-4 flex flex-col gap-2 shadow-sm bg-white cursor-pointer hover:shadow-md transition"
                onClick={() => setOpen(true)}
            >
                <div className="flex flex-col sm:flex-row justify-between gap-4 w-full items-center">
                    <div className="flex flex-col gap-2 w-full">
                        <div className="text-sm flex items-center gap-2">
                            <img src={getFileIcons(file.name)} alt="" className="w-6 h-6" />
                            <div>
                                <p className="font-medium">{file.name}</p>
                                <p className="text-xs text-gray-500">
                                    {file.size.length > 0 && `- ${file.size} -`} {file.status}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex sm:items-start justify-end sm:justify-center mt-1 sm:mt-0 gap-2">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                                e.stopPropagation() // prevent opening dialog
                                onDelete?.()
                            }}
                        >
                            <Trash2 className="w-4 h-4 text-gray-400 hover:text-red-500" />
                        </Button>
                        <Eye
                            className="w-4 h-4 text-gray-400 sm:hidden"
                            onClick={(e) => {
                                e.stopPropagation()
                                setOpen(true)
                            }}
                        />
                    </div>
                </div>
            </div>

            {/* Preview Dialog */}
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="sm:max-w-4xl h-auto">
                    <DialogHeader>
                        <DialogTitle>Preview: {file.name}</DialogTitle>
                    </DialogHeader>
                    <div className="w-full min-h-[500px] flex items-center justify-center">
                        {file.url ? (
                            file.name.endsWith(".pdf") ? (
                                <iframe
                                    src={file.url}
                                    title="Document Preview"
                                    className="w-full h-full rounded-md border"
                                />
                            ) : file.name.match(/\.(jpg|jpeg|png|gif)$/i) ? (
                                <img
                                    src={file.url}
                                    alt={file.name}
                                    className="max-h-full max-w-full rounded-md object-contain"
                                />
                            ) : (
                                <div className="text-sm text-gray-500">
                                    Preview not available for this file type.
                                </div>
                            )
                        ) : (
                            <div className="text-sm text-gray-500">No preview available</div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </>
    )
}


type TabKey = "call" | "chat" | "email" | "notes" | "task" | "document";

type IconConfig = {
    text: string;
    icon: string | React.ReactNode;
    type: "image" | "component";
}

function ClientAdditionalInfoSkeleton() {
    return (
        <div className="rounded-xl border p-2 shadow-sm h-[calc(100vh-50px)] flex flex-col">
            <Tabs defaultValue="call" className="flex flex-col gap-4 h-full">

                {/* Tabs Header Skeleton */}
                <TabsList className="grid grid-cols-12 gap-2 w-full bg-white border">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <TabsTrigger
                            key={i}
                            value={`tab-${i}`}
                            className="col-span-2 rounded-md p-2"
                        >
                            <Skeleton className="h-4 w-12" />
                        </TabsTrigger>
                    ))}
                </TabsList>

                {/* Header Controls Skeleton */}
                <div className="flex flex-wrap items-center gap-3 justify-between">
                    <div className="flex gap-2">
                        <Skeleton className="h-6 w-24" />
                        <Skeleton className="h-6 w-16" />
                        <Skeleton className="h-6 w-20" />
                    </div>
                    <div className="flex gap-2">
                        <Skeleton className="h-8 w-20" />
                        <Skeleton className="h-8 w-20" />
                    </div>
                </div>

                {/* Content Area Skeleton */}
                <div className="overflow-y-auto flex-1 space-y-4">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <div
                            key={i}
                            className="border rounded-lg p-4 space-y-2 shadow-sm"
                        >
                            <Skeleton className="h-4 w-1/3" />
                            <Skeleton className="h-3 w-2/3" />
                            <Skeleton className="h-3 w-1/2" />
                        </div>
                    ))}
                </div>
            </Tabs>
        </div>
    );
}

function ClientAdditionalInfo({ contactId, activeTab, setActiveTab, profileData }: any) {
    const [loading, setLoading] = useState(true)
    const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)
    const setIsAnyThingChangedInContactDetails = useContactStore((state) => state.setIsAnyThingChangedInContactDetails)
    const setChatsLoading = useContactStore((state) => state.setChatsLoading)
    const showWhatsAppChat = useContactStore((state) => state.showWhatsAppChat)
    const setShowWhatsAppChat = useContactStore((state) => state.setShowWhatsAppChat)
    // const [activeTab, setActiveTab] = useState<TabKey>("call");
    // const [showWhatsAppChat, setShowWhatsAppChat] = useState(false);
    const [showCreationModel, setShowCreationModel] = useState(false);
    // const [showTextChat, setShowTextChat] = useState(true)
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
    const [openNumberListPopover, setOpenNumberListPopover] = useState(false);
    const [selectedCallingNumber, setSelectedCallingNumber] = useState("");
    const { identifier } = useParams({ strict: false })
    const [emails, setEmails] = useState<any[]>([]);
    // const [twilioStatus, setTwilioStatus] = useState(false);
    const twilioConfig = useConnectionStatusStore((state) => state.twilioConfig);
    const twilioStatus = useConnectionStatusStore((state) => state.twilioConnectionStatus);
    // const [initiatedCallId, setInitiatedCallId] = useState(0)
    const [searchValues, setSearchValues] = useState<any>({
        call: "",
        chat: "",
        email: "",
        notes: "",
        task: "",
        document: "",
    })
    const searchParams = useSearch({ strict: false }) as { type?: string; id?: string };
    useEffect(() => {
        if (searchParams?.type && searchParams?.id) {
            const messageType = searchParams.type.toLowerCase();

            // Set the active tab based on type
            if (messageType === 'sms' || messageType === 'whatsapp') {
                setActiveTab('chat');
                // Set WhatsApp chat mode
                if (messageType === 'whatsapp') {
                    setShowWhatsAppChat(true);
                } else {
                    setShowWhatsAppChat(false);
                }
            } else if (messageType === 'email') {
                setActiveTab('email');
            }
        }
    }, [searchParams]);
    // const [twilioConfig, setTwilioConfig] = useState({
    //     TWILIO_SID: "",
    //     TWILIO_TOKEN: "",
    //     TWILIO_FROM: "",
    //     TWILIO_API_KEY: "",
    //     TWILIO_API_SECRET: "",
    //     TWILIO_APP_SID: "",
    // })

    const { makeCall, hangUp, toggleMute } = useTwilioClient(setOpenDialPopover);
    const handleSearchChange = (value: string) => {
        setSearchValues((prev: any) => ({
            ...prev,
            [activeTab]: value,
        }))
    }

    const handleSelectText = () => {
        // setShowTextChat(true);
        setShowWhatsAppChat(false);
    };

    const handleSelectWhatsApp = () => {
        // setShowTextChat(false);
        setShowWhatsAppChat(true);
    };

    const rightButtonConfig: Record<any, IconConfig> = {
        call: {
            text: "Dial Now",
            icon: <Phone className="w-5 h-5" />,
            type: "component",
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
            console.log(error)
        } finally {
            setLoading(false)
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

    const fetchMessagesLogs = async (type?: any, setChatLoading?: any) => {
        try {
            const response = await getMessagesLogs(contactId, type)
            const data = formateMessageLog(response)
            setMessageLogsData(data)
        } catch (error) {
            console.log(error)
        } finally {
            setChatLoading(false)
        }
    }

    const verifyCanSendCustomMessage = async (contactId: number) => {
        try {
            const response = await checkCanSendCustomMessage(contactId)
            setCanSendCustomMessage(response.can_send_custom)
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
            if (response.email) {
                setEmails([response.email]);
            }
            if (response.business_email) {
                setEmails((emails) => [...emails, response.business_email]);
            }
        } catch (error) {
            console.error('Error fetching contact:', error);
        }
    }

    // const fetchTwilioDetails = async () => {
    //     try {
    //         const twilioDetails = await getTwilioDetails()
    //         if (twilioDetails !== null) {
    //             const data = JSON.parse(twilioDetails.value)
    //             setTwilioConfig(data)
    //             setTwilioStatus(false)
    //         } else {
    //             setTwilioStatus(true)
    //         }
    //     } catch (error) {
    //         console.error('Error fetching Twilio details:', error)
    //     }
    // }

    const refreshData = () => {
        setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
    }

    useEffect(() => {
        setLoading(true)
        try {
            fetchEmailLogs()
            // if (showTextChat) {
            if (!showWhatsAppChat) {
                setChatsLoading(true)
                fetchMessagesLogs("SMS", setChatsLoading)
            } else {
                setChatsLoading(true)
                fetchMessagesLogs("WHATSAPP", setChatsLoading)
                verifyCanSendCustomMessage(contactId)
            }
            fetchAllNotes()
            fetchAllTasks()
            fetchContactById()
            fetchCallLogs()
            // fetchTwilioDetails()
        } catch (error) {

        }
    }, [])
    useMemo(() => {
        try {
            fetchEmailLogs()
            if (!showWhatsAppChat) {
                fetchMessagesLogs("SMS", setChatsLoading)
                setChatsLoading(true)
            } else {
                fetchMessagesLogs("WHATSAPP", setChatsLoading)
                setChatsLoading(true)
                verifyCanSendCustomMessage(contactId)
            }
            fetchAllNotes()
            fetchAllTasks()
            fetchContactById()
            fetchCallLogs()
            setShowCreationModel(false)
        } catch (error) {

        }
    }, [isAnyThingChangedInContactDetails, showWhatsAppChat, showWhatsAppChat])

    useEffect(() => {
        let intervalId: NodeJS.Timeout | null = null;

        const startPolling = () => {
            intervalId = setInterval(() => {
                if (!showWhatsAppChat) {
                    setChatsLoading(true);
                    fetchMessagesLogs("SMS", setChatsLoading);
                } else {
                    setChatsLoading(true);
                    fetchMessagesLogs("WHATSAPP", setChatsLoading);
                    verifyCanSendCustomMessage(contactId);
                }
            }, 30000); // every 3 sec
        };

        startPolling();

        return () => {
            if (intervalId) clearInterval(intervalId); // cleanup when unmounted
        };
    }, [showWhatsAppChat, contactId]);

    if (loading) {
        return <ClientAdditionalInfoSkeleton />
    }

    return (
        <div className="rounded-xl border p-2 shadow-sm h-[calc(100vh-50px)] flex flex-col">
            <Tabs value={activeTab} onValueChange={(value) => {
                setShowCreationModel(false);
                setActiveTab(value.toLocaleLowerCase() as TabKey);
                if (value === "chat") {
                    handleSelectText();
                }
            }}
                className="flex flex-col gap-4 h-full"
            >
                <TabsList className="grid grid-cols-13 data-[state=active]:grid-cols-8 gap-2 w-full bg-white border-1 border-gray-100">
                    {tabs.map(({ value, label, /*icon, isImage*/ }) => (
                        <TabsTrigger
                            key={value}
                            value={value}
                            className={cn(
                                "group flex flex-row items-center justify-center gap-2 text-sm text-gray-600 bg-white",
                                "data-[state=active]:bg-[var(--crm-btn-color)] data-[state=active]:text-white",
                                "data-[state=active]:border-2 data-[state=active]:border-[#D3D6FB]",
                                "rounded-md p-2 transition-all border border-gray-300",
                                label === "Document" ? "col-span-3" : "col-span-2"
                            )}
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
                        <span className="text-black text-lg font-medium">{!showWhatsAppChat ? "Text" : "WhatsApp"}</span>
                    ) : (
                        <div className="flex items-center justify-between w-full mb-[-60px]">
                            <Button
                                variant="outline"
                                size="sm"
                                className="items-center gap-2 text-gray-600 px-3 py-1.5 text-sm hidden"
                            >
                                <img src="/images/ClientInfoIcons/filter.svg" alt="filter" className="w-4 h-4" />
                                <span className="hidden sm:inline">Filters</span>
                            </Button>
                            <div className="relative">
                                <Input
                                    type="text"
                                    className="w-full placeholder:p-0 pl-[30px] "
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
                                className={`flex items-center gap-2 ${!showWhatsAppChat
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
                            !showCreationModel ? <Button className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2 w-[145px]" onClick={() => {
                                if (rightButton.text === 'Dial Now') {
                                    setOpenDialPopover(true)
                                } else {
                                    setShowCreationModel(true)
                                }
                            }}
                                disabled={(activeTab === 'call' && contactDataById.dnd_call) || (activeTab === 'email' && contactDataById.dnd_mail) || contactDataById.dnd_all}
                            >
                                {rightButton.type === "image" ? (
                                    <img
                                        src={rightButton.icon as string}
                                        alt={rightButton.text}
                                        className="w-4 h-4 invert brightness-0 contrast-200"
                                    />
                                ) : (
                                    rightButton.icon
                                )}
                                {(activeTab === 'call' && contactDataById.dnd_call) || (activeTab === 'email' && contactDataById.dnd_mail) || contactDataById.dnd_all ? 'DND' : rightButton.text}
                            </Button> : (
                                <Button className="border-[1.5px] px-6 border-gray-400" variant="outline" onClick={() => setShowCreationModel(false)}>
                                    <img src={clearSvg} alt="" /> Discard
                                </Button>
                            )
                        ) : (
                            <>
                                <Popover open={openNumberListPopover} onOpenChange={setOpenNumberListPopover}>

                                    {/* <PopoverTrigger asChild disabled={contactDataById.dnd_call || contactDataById.dnd_all || !twilioStatus}> */}

                                    <PopoverTrigger asChild>
                                        <Button className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2 w-[145px]"
                                            onClick={() => {
                                                if (!twilioStatus) {
                                                    window.location.href = `/${identifier}/integrations`; // redirect
                                                    return;
                                                }
                                                setOpenNumberListPopover(true);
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
                                            {contactDataById.dnd_call || contactDataById.dnd_all ? 'DND' : !twilioStatus ? 'Connect Twillio' : rightButton.text}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0" side="bottom" align="end">
                                        <div className="flex flex-col gap-2">
                                            <div
                                                className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-4 px-4 justify-between"
                                                onClick={() => {
                                                    setOpenDialPopover(true);
                                                    setOpenNumberListPopover(false);
                                                    setSelectedCallingNumber(contactDataById.phone_no?.replace(/\D/g, ""));
                                                    // handleMakeCall("+" + contactDataById.phone_no?.replace(/\D/g, ""))
                                                    makeCall("+" + contactDataById.phone_no?.replace(/\D/g, ""), identifier, refreshData, contactDataById.id, twilioConfig?.TWILIO_FROM)
                                                }}
                                            >
                                                <span className="text-xs text-muted-foreground font-semibold">Personal No:</span>
                                                <span className="text-xs font-semibold">{contactDataById.phone_no}</span>
                                            </div>
                                            {contactDataById.office_no && <hr className="mx-4 my-0" />}
                                            {contactDataById.office_no && (<div
                                                className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 justify-between"
                                                onClick={() => {
                                                    setOpenDialPopover(true);
                                                    setOpenNumberListPopover(false);
                                                    setSelectedCallingNumber(contactDataById.office_no?.replace(/\D/g, ""));
                                                    makeCall("+" + contactDataById.office_no?.replace(/\D/g, ""), identifier, refreshData, contactDataById.id, twilioConfig?.TWILIO_FROM)
                                                }}
                                            >

                                                <span className="text-xs text-muted-foreground font-semibold">Work No:</span>
                                                <span className="text-xs font-semibold">{contactDataById.office_no}</span>
                                            </div>)}
                                        </div>
                                    </PopoverContent>
                                </Popover>
                                <PhoneCallPopup open={openDialPopover} setOpen={setOpenDialPopover} number={selectedCallingNumber} hangUp={hangUp} toggleMute={toggleMute} refreshData={refreshData} />
                            </>
                        )
                    )}
                </div>


                <div className="overflow-y-auto pr-1 space-y-4 max-h-full" style={{
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                }}>
                    <TabsContent value="call" className="flex flex-col gap-4 h-full w-full">
                        {/* <h4 className="text-sm font-medium text-gray-500">Jan, 2025</h4> */}


                        {/* {callLogsData.length === 0 ? ( */}

                        {Object.keys(callLogsData).length === 0 ? (
                            <div className="text-center text-sm text-gray-500 py-6">
                                {/* No call history found. */}
                                {!showCreationModel && <EmptyCardState
                                    imageSrc={EmptyNoCall}
                                    title="No calls found."
                                    description="Log or schedule a call to track your interactions."
                                // secondaryButton={{ label: "Refresh", onClick: () => { } }}
                                />}
                            </div>
                        ) : (Object.entries(callLogsData).map(([month, logs]: any) => {
                            // Filter call logs for this month
                            const filteredLogs = logs.filter((call: any) =>
                                call.number?.toLowerCase().includes(searchValues.call.toLowerCase()) ||
                                call.type?.toLowerCase().includes(searchValues.call.toLowerCase()) ||
                                call.date?.toLowerCase().includes(searchValues.call.toLowerCase())
                            );

                            if (filteredLogs.length === 0) {
                                return (
                                    <div className="text-center text-sm text-gray-500 font-semibold">
                                        No calls found.
                                    </div>
                                )
                            }

                            return (
                                <div key={month} className="space-y-3">
                                    <h4 className="text-sm font-medium text-gray-500">{month}</h4>
                                    {filteredLogs.length > 0 && (
                                        filteredLogs.map((call: any, idx: number) => {
                                            return (
                                                <CallCard
                                                    key={idx}
                                                    number={call.number}
                                                    type={call.type}
                                                    date={call.date}
                                                    time={call.time}
                                                    duration={call.duration}
                                                    recording_url={call.recording_url}
                                                    onDelete={() => {
                                                        setDeleteCallLogId(call.id);
                                                        setOpenConfirmDeleteCallLog(true);
                                                    }}
                                                />
                                            )
                                        })
                                    )}
                                </div>
                            );
                        })
                        )}
                        <ConfirmDeleteCallLog open={openConfirmDeleteCallLog} setOpen={setOpenConfirmDeleteCallLog} deleteCallLogId={deleteCallLogId} refreshData={() => { }} />
                    </TabsContent>
                </div>
                <TabsContent value="chat" className="flex-1 overflow-hidden">
                    <div className="relative rounded-xl px-1 overflow-y-auto space-y-4 max-h-full h-full w-full flex flex-col" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                        {/* {showTextChat && ( */}
                        <ChatSection
                            isWhatsApp={showWhatsAppChat}
                            initialMessages={messageLogsData}
                            contactId={contactId}
                            canSendCustomMessage={canSendCustomMessage}
                            contactData={contactDataById}
                        />
                        {/* )} */}
                        {/* {showWhatsAppChat && (
                            <ChatSection
                                isWhatsApp={true}
                                initialMessages={messageLogsData}
                                contactId={contactId}
                                canSendCustomMessage={canSendCustomMessage}
                                contactData={contactDataById}
                            />
                        )} */}
                    </div>
                </TabsContent>

                <TabsContent value="email" className="overflow-y-auto pr-1 space-y-4 max-h-full" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    <EmailHistory groupedEmails={emailLogsData} onDelete={(id: any) => setDeleteMailId(id)} activeTab={activeTab} showCreationModel={showCreationModel} setOpenConfirmDelete={setOpenConfirmDelete} searchValues={searchValues} emails={emails} setShowCreationModel={setShowCreationModel} />
                    <ConfirmDeleteMailLog open={openConfirmDelete} setOpen={setOpenConfirmDelete} deleteMailId={deleteMailId} refreshData={() => { }} />
                </TabsContent>

                <TabsContent value="notes" className="flex flex-col h-full overflow-y-auto pr-1" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    {showCreationModel && <CreationModel mode={activeTab} />}
                    <div className="rounded-xl px-1 space-y-6 max-h-full">
                        {Object.keys(notesData).length === 0 ? (
                            <div className="text-center text-sm text-gray-500 py-6">
                                {/* No notes available */}
                                {!showCreationModel && <EmptyCardState
                                    imageSrc={EmptyNoNote}
                                    title="No notes yet"
                                    description="Add a note to capture your thoughts or updates."
                                    primaryButton={{ label: "Add Note", onClick: () => { setShowCreationModel(!showCreationModel) } }}
                                // secondaryButton={{ label: "Refresh", onClick: () => { } }}
                                />}
                            </div>
                        ) : (
                            // Object.entries(notesData).map(([month, notes]) => (
                            //     <div key={month} className="space-y-3">
                            //         <h4 className="text-sm font-medium text-gray-500">{month}</h4>
                            //         {notes.length > 0 ? (
                            //             notes.map((note: any) => (
                            //                 <NoteCard
                            //                     key={note.id}
                            //                     {...note}
                            //                     onDelete={() => {
                            //                         setDeleteNotesId(note.id);
                            //                         setOpenConfirmDeleteNotes(true);
                            //                     }}
                            //                 />
                            //             ))
                            //         ) : (
                            //             <div className="text-center text-sm text-gray-500">
                            //                 No notes for this month
                            //             </div>
                            //         )}
                            //     </div>
                            // )
                            Object.entries(notesData).map(([month, notes]: [any, any]) => {
                                // Filter notes for this month
                                const filteredNotes = notes.filter((note: any) =>
                                    note.title?.toLowerCase().includes(searchValues.notes.toLowerCase()) ||
                                    note.content?.toLowerCase().includes(searchValues.notes.toLowerCase())
                                );
                                if (filteredNotes.length === 0) {
                                    return (
                                        <div className="text-center text-sm text-gray-500 font-semibold">
                                            No notes found
                                        </div>)
                                }
                                return (
                                    <div key={month} className="space-y-3">
                                        <h4 className="text-sm font-medium text-gray-500">{month}</h4>
                                        {filteredNotes.length > 0 && (
                                            filteredNotes.map((note: any) => (
                                                <NoteCard
                                                    key={note.id}
                                                    {...note}
                                                    onDelete={() => {
                                                        setDeleteNotesId(note.id);
                                                        setOpenConfirmDeleteNotes(true);
                                                    }}
                                                />
                                            ))
                                        )}
                                    </div>
                                );
                            })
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
                                        {/* No tasks available */}
                                        {!showCreationModel && <EmptyCardState
                                            imageSrc={EmptyNoTask}
                                            title="You’re all caught up. No tasks waiting for action."
                                            description="Stay on top add your next task to keep the flow going."
                                            primaryButton={{ label: "Add Task", onClick: () => setShowCreationModel(!showCreationModel) }}
                                        // secondaryButton={{ label: "Refresh", onClick: () => { } }}
                                        />}
                                    </div>
                                ) :
                                    // (Object.entries(taskData).map(([monthYear, tasks]) => (
                                    //     <div key={monthYear}>
                                    //         <h4 className="text-sm font-medium text-gray-500 mb-2">{monthYear}</h4>
                                    //         {tasks.map((task: any, idx: number) => (
                                    //             <TaskCard
                                    //                 key={idx}
                                    //                 title={task.title}
                                    //                 user={task.user}
                                    //                 date={task.date}
                                    //                 status={task.status}
                                    //                 onDelete={() => {
                                    //                     setDeleteTaskId(task.id);
                                    //                     setOpenConfirmDeleteTask(true);
                                    //                 }}
                                    //                 avatar={profileData?.profileUrl}
                                    //             />
                                    //         ))}
                                    //     </div>
                                    // )))
                                    Object.entries(taskData).map(([monthYear, tasks]: [any, any]) => {
                                        // Filter tasks for this month
                                        const filteredTasks = tasks.filter((task: any) =>
                                            task.title?.toLowerCase().includes(searchValues.task.toLowerCase()) ||
                                            task.status?.toLowerCase().includes(searchValues.task.toLowerCase()) ||
                                            task.user?.toLowerCase().includes(searchValues.task.toLowerCase())
                                        );

                                        if (filteredTasks.length === 0) {
                                            return (
                                                <div className="text-center text-sm text-gray-500 font-semibold">
                                                    No tasks found
                                                </div>)
                                        }

                                        return (
                                            <div key={monthYear}>
                                                <h4 className="text-sm font-medium text-gray-500 mb-2">{monthYear}</h4>
                                                {filteredTasks.length > 0 && (
                                                    filteredTasks.map((task: any, idx: number) => (
                                                        <TaskCard
                                                            key={idx}
                                                            title={task.title}
                                                            user={task.user}
                                                            date={{ startDate: task.startDate, dueDate: task.dueDate }}
                                                            status={task.status}
                                                            onDelete={() => {
                                                                setDeleteTaskId(task.id);
                                                                setOpenConfirmDeleteTask(true);
                                                            }}
                                                            avatar={profileData?.profileUrl}
                                                            description={task.description}
                                                            attachments={task.attachments}
                                                        />
                                                    ))
                                                )}
                                            </div>
                                        );
                                    })
                                }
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
                                        {/* No documents available */}
                                        {!showCreationModel && <EmptyCardState
                                            imageSrc={EmptyNoFile}
                                            title="No files found"
                                            description="Upload a file to get started"
                                            primaryButton={{ label: "Upload", onClick: () => setShowCreationModel(!showCreationModel) }}
                                        // secondaryButton={{ label: "Refresh", onClick: () => { } }}
                                        />}
                                    </div>
                                ) : (
                                    //     Object.entries(documentsData).map(([monthYear, documents]: [any, any]) => (
                                    //     <div key={monthYear} className="space-y-3">
                                    //         <h4 className="text-sm font-medium text-gray-500 mb-2">{monthYear}</h4>
                                    //         {documents.map((document: any, idx: number) => (
                                    //             <DocumentCard
                                    //                 key={idx}
                                    //                 file={document}
                                    //                 onDelete={() => {
                                    //                     setDeleteDocumentId(document.id);
                                    //                     setOpenConfirmDeleteDocument(true);
                                    //                 }}
                                    //             />
                                    //         ))}
                                    //     </div>
                                    // ))
                                    Object.entries(documentsData).map(([monthYear, documents]: [any, any]) => {
                                        // Filter documents for this month
                                        const filteredDocuments = documents.filter((document: any) =>
                                            document.name?.toLowerCase().includes(searchValues.document.toLowerCase()) ||
                                            document.type?.toLowerCase().includes(searchValues.document.toLowerCase())
                                        );

                                        if (filteredDocuments.length === 0) {
                                            return (
                                                <div className="text-center text-sm text-gray-500 font-semibold">
                                                    No documents found
                                                </div>)

                                        }
                                        return (
                                            <div key={monthYear} className="space-y-3">
                                                <h4 className="text-sm font-medium text-gray-500 mb-2">{monthYear}</h4>
                                                {filteredDocuments.length > 0 && (
                                                    filteredDocuments.map((document: any, idx: number) => (
                                                        <DocumentCard
                                                            key={idx}
                                                            file={document}
                                                            onDelete={() => {
                                                                setDeleteDocumentId(document.id);
                                                                setOpenConfirmDeleteDocument(true);
                                                            }}
                                                        />
                                                    ))
                                                )}
                                            </div>
                                        );
                                    })

                                )}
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
