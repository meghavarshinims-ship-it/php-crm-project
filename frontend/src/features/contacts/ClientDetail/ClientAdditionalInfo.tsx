import React, { useCallback, useMemo, useRef, useState } from "react"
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
    Loader2,
    UploadIcon,
    Search,
    Check,
    Phone,
    Videotape,
    Download,
    Eye,
    PlayCircle,
    Edit,
    Pencil,
    Info,
} from "lucide-react"
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
    TooltipProvider,
} from "@/components/ui/tooltip"
import {
    EmailCard,
    createDownloadHandler
} from '@/components/EmailThreadComponent'
import CreationModel, { getFileIcons } from "./common/CreationModel";
import { useContactStore } from "@/stores/contactStore";
import ConfirmDeleteMailLog from "./dialogs/ConfirmDeleteMailLog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import ConfirmDeleteNotes from "./dialogs/ConfirmDeleteNotes";
import ConfirmDeleteTask from "./dialogs/ConfirmDeleteTask";
import uploadFromDeviceIcon from "@/assets/uploadFromDeviceIcon.svg"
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
import { Skeleton } from "@/components/ui/skeleton";
import { PhoneCallPopup } from "./dialogs/PhoneCallPopup";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import MediaPreview from "./dialogs/MediaPreview";
import { useTwilioClient } from "@/hooks/useTwilioClient";
import { useNavigate, useParams } from "@tanstack/react-router";
import AudioPlayerPopup from "./dialogs/AudioPlayerPopup";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ReplyEditor } from "./common/ReplyEditor";
import { useConnectionStatusStore } from "@/stores/connectionStatus";
import { EmptyCardState } from "../components/EmptyCard/EmptyState";
import { TwilioConnectPopup } from "@/components/TwilioConnectPopup";

import EmptyNoCall from "@/assets/Contact/4nocall.svg"
import EmptyNoText from "@/assets/Contact/6notext.svg"
import EmptyNoEmail from "@/assets/Contact/1email.png"
import EmptyNoNote from "@/assets/Contact/9nonotes.svg"
import EmptyNoTask from "@/assets/Contact/3notask.svg"
import EmptyNoFile from "@/assets/Contact/5nofile.svg"
import { useSearch } from "@tanstack/react-router";
import { GroupedListRenderer } from "@/features/opportunities/common/GroupedListRenderer"
import { useTranslation } from "react-i18next"
import axios from "axios"

// Import TanStack Query hooks
import {
    useContactDetail,
    useInfiniteCallLogs,
    useEmailLogs,
    useInfiniteMessageLogs,
    useInfiniteNotes,
    useInfiniteTasks,
    useInfiniteContactOpportunities,
    useCanSendCustomMessage,
    useSendMessage,
    useUpdateEmailLog,
    useInvalidateContactQueries,
} from "@/hooks/queries/useContactQueries";
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore"
import { getPipelines } from "@/api/Opportunity"
import { DocumentViewer } from "@/components/DocumentViewer"
import { t } from "i18next"
import { formatPhoneNumber } from "@/utils/numberFormat"

import MessageSquareMoreIcon from '@/assets/Opportunity/MessageSquareMoreIcon.svg'
import TaskIcon from '@/assets/Opportunity/TaskIcon.svg'
import NotesIcon from '@/assets/Opportunity/NotesIcon.svg'
import EmailIcon from '@/assets/Opportunity/EmailIcon.svg'
import BusinessName from '@/assets/Opportunity/businessName.svg'
import BusinessSource from '@/assets/Opportunity/businessSource.svg'
import OpportunityAmount from '@/assets/Opportunity/opportunityAmount.svg'
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { SearchableSelect } from "@/components/ui/searchable-dropdown"
import { AddOpportunityDialog } from "@/features/opportunities/components/OpportunitiesTable/AddOpportunityDialog"

function formatAmount(value: number) {
    if (isNaN(value)) return "0.00";
    return new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(value);
}

type CallRecord = {
    id: number;
    description: string | null;
    start_time: string;
    duration: string;
    contact_number: string;
    call_from: string;
    call_type: string;
    status: string;
    recording_url?: string | null;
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
    time: string;
    duration: string;
    recording_url?: string
};

function transformCalls(rawData: CallRecord[], contactDataById: Record<string, any>) {
    //const { t } = useTranslation();
    return rawData.reduce((acc, item) => {
        const dateObj = new Date(item.formatted_created_at);
        const monthYear = dateObj.toLocaleString("en-US", {
            month: "short",
            year: "numeric",
        });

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

        const call: TransformedCall = {
            id: String(item.id),
            number: item.contact?.phone_no || "",
            type: item.contact?.phone_no && contactDataById.phone_no === item.contact?.phone_no ? t("contact.details.primary_no") : t("contact.details.secondary_no"),
            date: formattedDate,
            time: time,
            duration: item.formatted_duration,
        };

        if (item?.recording_url) {
            call.recording_url = item.recording_url
        }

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

export const formateMessageLog = (messages: any[]) => {
    const grouped: Record<string, any[]> = {}
    messages.forEach((message) => {
        const msgResponse = JSON.parse(message.response);
        let processedAt = msgResponse?.processed_at;
        !processedAt ? processedAt = message.formatted_created_at : processedAt
        const time = getIndianTime(processedAt)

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
            status: (msgResponse.hasOwnProperty("error") || message.status === 0) ? "failed" : "sent",
            failInfo: msgResponse?.error || (message.status === 0 ? t("contact.details.sms.message_send_failed") : null)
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
                                className="w-4 h-4 text-[var(--crm-btn-color)] hover:text-[var(--crm-btnHover-color)] cursor-pointer hover:scale-110"
                                onClick={() => downloadFileFromChat(url, file_name)}
                            />
                        </div>
                    );
                }

                return (
                    <div key={idx} className="flex items-center gap-3">
                        <p className="truncate max-w-[200px]">{file_name}</p>
                        <Download
                            className="w-4 h-4 text-[var(--crm-btn-color)] hover:text-[var(--crm-btnHover-color)] cursor-pointer hover:scale-110"
                            onClick={() => downloadFileFromChat(url, file_name)}
                        />
                    </div>
                );
            })}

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
    const { t } = useTranslation();
    const getDateLabel = (date: Date) => {
        if (isToday(date)) return t("common.today");
        if (isYesterday(date)) return t("common.yesterday");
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

                                            {msg.text && <div className="whitespace-pre-line" dangerouslySetInnerHTML={{ __html: msg.text }} />}
                                            {msg.attachments && msg.attachments.length > 0 && <MessageAttachments msg={msg} downloadFileFromChat={downloadFileFromChat} />}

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
                                                    <MessageStatusIcon status={msg.status} failInfo={msg.failInfo} />
                                                )}
                                                {isMe && !MessageStatusIcon && (
                                                    <>
                                                        {msg.status === 'failed' ? (
                                                            <Tooltip>
                                                                <TooltipTrigger asChild>
                                                                    <Info className="w-3 h-3 text-red-500 cursor-pointer" />
                                                                </TooltipTrigger>
                                                                <TooltipContent>
                                                                    <p>{msg.failInfo || t("contact.details.sms.message_send_failed")}</p>
                                                                </TooltipContent>
                                                            </Tooltip>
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

export interface Message {
    id: number;
    sender: 'me' | 'other';
    name: string;
    text: string;
    time: string;
    status?: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
    isTemplate?: boolean;
    templateData?: any;
    headerImage?: string;
    failInfo?: string | null;
}

interface ChatSectionProps {
    isWhatsApp: boolean;
    initialMessages: any[];
    contactId: number;
    canSendCustomMessage: { can_send_custom: boolean; whatsapp_from_number: string };
    contactData: any;
    onFetchMore: () => void;
    hasNextPage: boolean;
    isFetchingNextPage: boolean;
}

export function ChatSection({
    isWhatsApp,
    initialMessages,
    contactId,
    canSendCustomMessage,
    contactData,
    onFetchMore,
    hasNextPage,
    isFetchingNextPage
}: ChatSectionProps) {
    const navigate = useNavigate()
    const { identifier } = useParams({ strict: false })
    const [messages, setMessages] = useState<any[]>([]);
    const [openTwilioPopup, setOpenTwilioPopup] = useState(false);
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

    const whatsAppStatus = useConnectionStatusStore((state) => state.whatsAppConnectionStatus)
    const twilioStatus = useConnectionStatusStore((state) => state.twilioConnectionStatus)
    const twilioConfig = useConnectionStatusStore((state) => state.twilioConfig)
    const whatsAppConfig = useConnectionStatusStore((state) => state.whatsAppConfig)

    const SMSfromNumbersArray = twilioConfig ? [twilioConfig['TWILIO_FROM']] : ["Please configure Twilio"]
    const WHATSAPPfromNumbersArray = whatsAppConfig ? [whatsAppConfig['whatsapp_from_number']] : ["Please configure WhatsApp"]

    const emojis = [
        "😀", "😃", "😄", "😁", "😅", "😂", "🤣", "😊", "😍", "🥰",
        "😘", "😎", "🤩", "🤔", "😏", "🙄", "😢", "😭", "😡", "🤯",
        "👍", "👎", "👏", "🙌", "🤝", "🙏", "👌", "✌️", "🤞", "👊",
        "❤️", "💔", "💕", "💖", "💯", "🔥", "⭐", "🌟", "⚡", "🌈",
        "🎉", "🥳", "🍀", "☀️", "🌙", "🌍", "📞", "💬", "✅", "❌"
    ];

    // Use TanStack Query mutations
    const { mutate: sendMessageMutation } = useSendMessage();
    const invalidateContactQueries = useInvalidateContactQueries();

    const handleEmojiClick = (emoji: string) => {
        setInput(input + emoji);
    };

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

    const updateMessageStatus = (messageId: number, status: Message['status'], failInfo?: string | null) => {
        setMessages((prev) => {
            return prev.map((group) => ({
                ...group,
                messages: group.messages.map((msg: Message) =>
                    msg.id === messageId ? { ...msg, status, failInfo: failInfo || msg.failInfo } : msg
                )
            }));
        });
    };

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

    // Store states
    const selectedWhatsAppTemplate = useContactStore((state) => state.selectedWhatsAppTemplate)
    const setSelectedWhatsAppTemplate = useContactStore((state) => state.setSelectedWhatsAppTemplate)

    // Modal states
    const [openStartWithTemplateModal, setOpenStartWithTemplateModal] = useState(false)
    const [openStartWithTemplate, setOpenStartWithTemplate] = useState(false)
    const [templateList, setTemplateList] = useState([])
    const [templateSend, setTemplateSend] = useState(false)

    const handleTemplateSend = async () => {
        if (!selectedWhatsAppTemplate) {
            toast.error(t('contact.details.whatsapp_messanger.select_template_first'), { duration: 3000 });
            return;
        }

        const messageId = Date.now();
        const templateMessage = createMessageFromTemplate(selectedWhatsAppTemplate, messageId);
        const templatePayload = prepareTemplatePayload(selectedWhatsAppTemplate);

        addMessageToChat(templateMessage);

        // Force scroll to bottom for new message
        setTimeout(() => {
            if (containerRef.current) containerRef.current.scrollTop = containerRef.current.scrollHeight;
        }, 0);

        setIsLoading(true);

        try {
            if (!isPayloadValid(templatePayload)) {
                console.error('Invalid template payload:', templatePayload);
                throw new Error('Invalid template payload');
            }

            await sendMessageMutation(templatePayload);

            updateMessageStatus(messageId, 'sent');
            setTimeout(() => updateMessageStatus(messageId, 'delivered'), 2000);

            invalidateContactQueries(contactId);
            toast.success(t('contact.details.whatsapp_messanger.template_sent_success'), { duration: 3000 });

            setSelectedWhatsAppTemplate(null as any);
            setOpenStartWithTemplate(false);
            setOpenStartWithTemplateModal(false);

        } catch (error: any) {
            console.error('Error sending template:', error);
            let errorMsg = t('contact.details.whatsapp_messanger.template_send_failed');
            if (error?.response?.data?.message) {
                errorMsg = error.response.data.message;
            } else if (error?.message) {
                errorMsg = error.message;
            }
            updateMessageStatus(messageId, 'failed', errorMsg);
            toast.error(errorMsg, { duration: 3000 });
        } finally {
            setIsLoading(false);
        }
    };

    const handleSend = async (number: string, inputValue?: any) => {
        const text = inputValue || input;
        if (!text.trim() && attachments.length === 0) return toast.error(t('contact.details.sms.enter_message'), { duration: 3000 });

        const messageId = Date.now();
        const type = isWhatsApp ? "WHATSAPP" : "SMS";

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

            // Force scroll to bottom for new message
            setTimeout(() => {
                if (containerRef.current) containerRef.current.scrollTop = containerRef.current.scrollHeight;
            }, 0);

            setIsLoading(true);

            sendMessageMutation(formData, {
                onSuccess: () => {
                    updateMessageStatus(messageId, "sent");
                    setTimeout(() => updateMessageStatus(messageId, "delivered"), 2000);
                    invalidateContactQueries(contactId);
                    toast.success(t('contact.details.sms.message_sent_success'), { duration: 3000 });
                    setIsLoading(false);
                },
                onError: (error: any) => {
                    console.error("Error sending message:", error);

                    let errorMsg = t('contact.details.sms.message_send_failed');
                    if (error?.response?.data?.data?.response) {
                        try {
                            const rawResponse = error.response.data.data.response;
                            if (typeof rawResponse === 'string') {
                                const parsedResponse = JSON.parse(rawResponse);
                                if (parsedResponse.error) {
                                    errorMsg = parsedResponse.error;
                                }
                            }
                        } catch (e) {
                            if (typeof error.response.data.data.response === 'string') {
                                errorMsg = error.response.data.data.response;
                            }
                        }
                    } else if (error?.response?.data?.message) {
                        errorMsg = error.response.data.message;
                    } else if (error?.message) {
                        errorMsg = error.message;
                    }

                    toast.error(
                        typeof errorMsg === "string" && errorMsg.trim()
                            ? errorMsg
                            : t('contact.details.sms.message_send_failed'),
                        { duration: 3000 }
                    );
                    updateMessageStatus(messageId, "failed", errorMsg);
                    setIsLoading(false);
                }
            });

            setInput("");
        } else {
            toast.error(t('contact.details.sms.check_message_details'), { duration: 3000 });
        }
    };

    const MessageStatusIcon = ({ status, failInfo }: { status?: Message['status'], failInfo?: string | null }) => {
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
                return (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Info className="w-3 h-3 text-red-500 cursor-pointer" />
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>{failInfo || t("contact.details.sms.message_send_failed")}</p>
                        </TooltipContent>
                    </Tooltip>
                );
            default:
                return null;
        }
    };

    const handleDeviceUploadClick = () => {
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

    const containerRef = useRef<HTMLDivElement>(null);
    const scrollTriggerRef = useRef<HTMLDivElement>(null);
    const isInitialLoad = useRef(true);
    const prevScrollHeight = useRef(0);

    // Maintain scroll position when loading older messages
    React.useLayoutEffect(() => {
        if (isFetchingNextPage) {
            prevScrollHeight.current = containerRef.current?.scrollHeight || 0;
        } else if (prevScrollHeight.current > 0 && containerRef.current) {
            const newHeight = containerRef.current.scrollHeight;
            const diff = newHeight - prevScrollHeight.current;
            if (diff > 0) {
                containerRef.current.scrollTop = containerRef.current.scrollTop + diff;
            }
            prevScrollHeight.current = 0;
        }
    }, [messages, isFetchingNextPage]);

    // Initial scroll to bottom
    React.useEffect(() => {
        if (messages.length > 0 && isInitialLoad.current && containerRef.current) {
            containerRef.current.scrollTop = containerRef.current.scrollHeight;
            isInitialLoad.current = false;
        }
    }, [messages]);

    // Intersection Observer for older messages
    React.useEffect(() => {
        const trigger = scrollTriggerRef.current;
        if (!trigger || !hasNextPage || isFetchingNextPage) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    onFetchMore();
                }
            },
            { threshold: 0 }
        );

        observer.observe(trigger);
        return () => observer.disconnect();
    }, [hasNextPage, isFetchingNextPage, onFetchMore]);

    // Set initial messages
    React.useEffect(() => {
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
    React.useEffect(() => {
        if (selectedWhatsAppTemplate && openStartWithTemplate === false && templateSend) {
            handleTemplateSend();
        }
    }, [selectedWhatsAppTemplate]);

    const { t } = useTranslation();
    return (
        <>
            <TwilioConnectPopup open={openTwilioPopup} onOpenChange={setOpenTwilioPopup} />
            <div className="sticky top-0 bg-white p-3 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <Avatar className="w-8 h-8">
                        <AvatarImage src={contactData?.profile} />
                        <AvatarFallback>{contactData?.first_name?.charAt(0) ?? '?'}</AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium">{contactData?.first_name}</span>
                </div>

                <div className="flex items-center gap-6 text-sm text-gray-500 flex-wrap lg:justify-end">
                    <Popover open={fromPopOverOpen} onOpenChange={setFromPopOverOpen}>
                        <PopoverTrigger asChild>
                            <button className="flex items-center gap-2 hover:text-gray-700 min-w-30 justify-between">
                                <div className="flex items-center gap-1">
                                    <span>{t("contact.details.sms.from")}: </span>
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

                    <Popover open={toPopOverOpen} onOpenChange={setToPopOverOpen}>
                        <PopoverTrigger asChild>
                            <button className="flex items-center gap-1 hover:text-gray-700 min-w-30 justify-between flex-wrap">
                                <div className="flex items-center gap-1">
                                    <span>{t("contact.details.sms.to")}: </span>
                                    <span className="font-medium text-gray-800">{isWhatsApp ? formatPhoneNumber(sanitizedPhone) : formatPhoneNumber(plusPhone || contactData?.phone_no || "")}</span>
                                </div>
                            </button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto flex flex-col gap-1">
                            {([sanitizedPhone]).map((num) => (
                                <span
                                    key={num || "no-number"}
                                    onClick={() => { setToPopOverOpen(false) }}
                                    className="text-sm cursor-pointer hover:text-muted-foreground border-b p-2"
                                >
                                    {formatPhoneNumber(num)}
                                </span>
                            ))}
                        </PopoverContent>
                    </Popover>
                </div>
            </div>

            <div className={`flex-1 overflow-y-auto p-3 space-y-4 h-full bg-white ${attachmentFileTrigger ? 'hidden' : ''}`} ref={containerRef}>
                {/* Infinite scroll trigger at the top */}
                <div ref={scrollTriggerRef} className="h-10 w-full flex items-center justify-center">
                    {isFetchingNextPage && (
                        <Loader2 className="w-6 h-6 animate-spin text-[var(--crm-btn-color)]" />
                    )}
                </div>

                {messages.length === 0 && !isFetchingNextPage ?
                    (
                        <EmptyCardState
                            imageSrc={EmptyNoText}
                            title={t("inbox.no_message")}
                            description={t("contact.details.sms.empty_message")}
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
                    {!isWhatsApp || (canSendCustomMessage?.can_send_custom && isWhatsApp && contactData?.dnd_whatsapp !== 1) ? (
                        (!isWhatsApp && contactData?.dnd_sms === 1) ? (<div className="text-center text-gray-500 text-sm">{t("common.do_not_complete_api")}</div>) :
                            (isWhatsApp ? whatsAppStatus : twilioStatus) ?
                                (!contactData?.phone_no) ? (
                                    <div className='text-center text-sm text-gray-500'>
                                        {t("contact.details.sms.phone_no_miss")}
                                    </div>
                                ) :
                                    (
                                        <div className="sticky bottom-0 bg-white border-t p-2 sm:p-3 flex flex-wrap sm:flex-nowrap items-center gap-2">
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
                                                className="flex-1 text-xs sm:text-sm px-2 sm:px-4 py-2 border border-gray-200 rounded-md focus:outline-none w-[200px] sm:w-auto placeholder:text-xs sm:placeholder:text-sm"
                                                placeholder={t("common.start_typing")}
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
                                        <Button variant='default' className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white rounded-md w-[155px]"
                                            onClick={() => {
                                                if (!isWhatsApp) {
                                                    setOpenTwilioPopup(true);
                                                } else {
                                                    navigate({ to: `/${identifier}/integrations` });
                                                }
                                            }}
                                        >
                                            {isWhatsApp ? t("contact.details.whatsapp_messanger.connect_whatsapp") : t("inbox.connect_twillo")}
                                        </Button>
                                    </div>
                                )
                    ) : (
                        contactData?.dnd_whatsapp === 1 ? (
                            <div className="text-center text-gray-500 text-sm">{t("common.do_not_complete_api")}</div>)
                            : (contactData?.dnd_whatsapp === 0 || !contactData?.dnd_whatsapp) && whatsAppStatus ?
                                (!contactData?.phone_no) ? (
                                    <div className='text-center text-sm text-gray-500'>
                                        {t("contact.details.sms.phone_no_miss")}
                                    </div>
                                ) :
                                    (
                                        <div className="sticky bottom-0 bg-white border-t p-3 flex flex-wrap sm:flex-nowrap items-center gap-2">
                                            <div className="flex items-center justify-between w-full" onClick={() => setOpenStartWithTemplate(true)}>
                                                <p className="font-semibold text-xs">{t("contact.details.whatsapp_messanger.template_miss_msg")}</p>
                                                <p className="text-xs text-[var(--crm-btn-color)] cursor-pointer font-semibold w-[96px]">{t("contact.details.whatsapp_messanger.use_template")}</p>
                                            </div>
                                        </div>
                                    ) : (
                                    <div className="sticky bottom-0 bg-white border-t p-3 flex flex-wrap sm:flex-nowrap items-center gap-2 justify-center">
                                        <Button variant='default' className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white rounded-md "
                                            onClick={() => navigate({ to: `/${identifier}/integrations` })}
                                        >
                                            {t("contact.details.whatsapp_messanger.connect_whatsapp")}
                                        </Button>
                                    </div>
                                ))}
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
    id: string
    author: string
    avatar: string
    subject: string
    content: string
    date: string
    tagCount?: number
    isStarred?: boolean
    isImportant?: boolean
    connected_email?: string
}

type EmailHistoryProps = {
    groupedEmails: any
    onDelete: any
    activeTab: string
    showCreationModel: boolean
    setOpenConfirmDelete: any
    searchValues: any
    emails: any
    setShowCreationModel: any
    contactId: number
}

const normalizeFileUrl = (url: string) => {
    if (import.meta.env.DEV) {
        return url.replace(/^http:\/\/localhost\/crm\/backend\/public\/+/, "/")
    }
    return url
}

const downloadFile = createDownloadHandler(normalizeFileUrl)

function formatEmail(email: any) {
    return {
        id: String(email.id),
        author: email.status === "SENT" ? `${email.employee?.first_name} ${email.employee?.last_name || ''}` : `${email.contact?.first_name} ${email.contact?.last_name || ''}`.trim(),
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
        contactId: email?.contact_id ? Number(email?.contact_id) : null,
        attachments: email.attachments || [],
        replies: email.replies?.map((reply: any) => formatEmail(reply)),
        employee: email?.employee,
        status: email.status,
        connected_email: email.connected_email,
    }
}

function groupEmailsByMonth(data: any) {
    return data.reduce((acc: Record<string, Email[]>, email: any) => {
        const dateObj = new Date(email.sent_at)
        const monthYear = dateObj.toLocaleString("en-US", {
            month: "short",
            year: "numeric",
        })

        const formattedEmail = formatEmail(email)

        if (!acc[monthYear]) {
            acc[monthYear] = []
        }
        acc[monthYear].push(formattedEmail)

        return acc
    }, {})
}

export const EmailHistory: React.FC<EmailHistoryProps> = ({
    groupedEmails,
    onDelete,
    activeTab,
    showCreationModel,
    setOpenConfirmDelete,
    searchValues,
    emails,
    setShowCreationModel,
    contactId
}) => {
    // Use TanStack Query mutation for email updates
    const { mutateAsync: updateEmailLogMutation } = useUpdateEmailLog();
    const invalidateContactQueries = useInvalidateContactQueries();

    const resolveContactId = (emailContactId?: number) => {
        const normalizedPropId = Number(emailContactId ?? contactId);
        if (Number.isFinite(normalizedPropId) && normalizedPropId > 0) {
            return normalizedPropId;
        }

        const fallback = Number(emails?.[0]?.contactId);
        return Number.isFinite(fallback) && fallback > 0 ? fallback : null;
    };

    const handleStar = async (id: any, isStarred: boolean | number, emailContactId?: number) => {
        const normalizedContactId = resolveContactId(emailContactId);
        if (!normalizedContactId) {
            toast.error(t('contact.details.unable_identify_contact_email'), { duration: 3000 });
            return;
        }

        try {
            await updateEmailLogMutation({
                id,
                data: { is_favorite: isStarred ? 1 : 0, is_read: 1 },
                contactId: normalizedContactId
            });
            toast.success(`Email marked as ${isStarred ? 'favorite' : 'normal'}.`, { duration: 3000 })
        } catch (error) {
            toast.error('Failed to star email!', { duration: 3000 })
        }
    }

    const handleRefresh = () => {
        const normalizedContactId = resolveContactId();
        if (normalizedContactId) {
            invalidateContactQueries(normalizedContactId);
        }
    }

    const isEmpty =
        Object.keys(groupedEmails).length === 0 ||
        Object.values(groupedEmails).every((emails: any) => emails.length === 0)
    const { t } = useTranslation();
    if (isEmpty) {
        return (
            <div className="flex flex-col py-12">
                <div>
                    {showCreationModel && <CreationModel mode={activeTab} profileData={emails} onCloseEmail={() => setShowCreationModel(false)} />}
                    {!showCreationModel && (
                        <div className="text-center">
                            <EmptyCardState
                                imageSrc={EmptyNoEmail}
                                title={t("contact.details.email_tab.no_inbox")}
                                description={t("contact.details.email_tab.no_inbox_description")}
                                primaryButton={{ label: t("contact.details.email_tab.compose_button"), onClick: () => setShowCreationModel(!showCreationModel) }}
                            />
                        </div>
                    )}
                </div>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-6">
            {showCreationModel && <CreationModel mode={activeTab} profileData={emails} onCloseEmail={() => setShowCreationModel(false)} />}

            <GroupedListRenderer
                data={groupedEmails}
                search={searchValues.email}
                searchFields={["subject", "body", "author"]}
                emptyAllMessage={
                    !showCreationModel && (
                        <EmptyCardState
                            imageSrc={EmptyNoEmail}
                            description={t("contact.details.email_tab.no_inbox_desc")}
                        />
                    )
                }
                renderItem={(email: any) => (
                    <EmailCard
                        key={email.id}
                        email={email}
                        onDelete={() => {
                            setOpenConfirmDelete(true)
                            onDelete?.(email.id)
                        }}
                        onStar={handleStar}
                        onRefresh={handleRefresh}
                        downloadFile={downloadFile}
                        ReplyComponent={ReplyEditor}
                        showPrintButton={true}
                        showDeleteButton={true}
                        showStarButton={true}
                        showReplyButton={true}
                        autoExpandFirst={true}
                        collapsible={true}
                        showSubjectHeader={true}
                    />
                )}
            />
        </div>
    )
}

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
        const dateObj = new Date(item.date);
        const monthYear = dateObj.toLocaleString("en-US", {
            month: "short",
            year: "numeric",
        });

        const formattedDate = dateObj.toLocaleString("en-US", {
            month: "short",
            day: "2-digit",
            year: "numeric",
        });

        const note = {
            id: String(item.id),
            author: `${item.contact?.first_name || ""} ${item.contact?.last_name || ""}`.trim(),
            avatar: item.contact?.profile || "",
            content: item.note,
            date: formattedDate,
            attachments: item.attachments,
        };

        if (!acc[monthYear]) {
            acc[monthYear] = [];
        }
        acc[monthYear].push(note);

        return acc;
    }, {} as Record<string, any[]>);
}

type NoteCardProps = Note & {
    onDelete?: () => void;
    onEdit: () => void;
}

function NoteCard({ author, avatar, content, date, onDelete, onEdit, attachments }: NoteCardProps) {
    const [expanded, setExpanded] = useState(false);
    const contentElement = useRef<HTMLParagraphElement>(null);

    const toggleExpanded = () => setExpanded((prev) => !prev);

    React.useEffect(() => {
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
                                <p className="text-sm font-semibold text-black">{t("common.attachments")}</p>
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

                <div className="flex sm:items-start justify-end sm:justify-center mt-1 sm:mt-0 gap-3">
                    <button onClick={onEdit} className="text-gray-400 hover:text-blue-500">
                        <Pencil className="w-4 h-4" />
                    </button>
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
    status: "To Do" | "Done" | "In Progress"
    taskId?: string | number
    isHighlighted?: boolean
    onDelete?: () => void
    onEdit: () => void
    avatar: string
    description: string
    attachments: any[]
}

function transformTasks(rawTasks: any[]) {
    const sorted = [...rawTasks].sort(
        (a, b) =>
            new Date(a.start_date ?? a.created_at).getTime() - new Date(b.start_date ?? b.created_at).getTime()
    )

    return sorted.reduce((acc, task) => {
        const dateObj = new Date(task.start_date ?? task.created_at)
        const monthYear = dateObj.toLocaleString("en-US", {
            month: "short",
            year: "numeric",
        });

        const formattedTask = {
            id: task.id,
            title: task.title,
            user: `${task.contact?.first_name || ""} ${task.contact?.last_name || ""}`.trim(),
            startDate: task.formatted_start_date,
            dueDate: task.formatted_due_date,
            status: task.status || "Upcoming",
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

function TaskCard({ title, user, date, status, taskId, isHighlighted, onDelete, onEdit, avatar, description, attachments }: TaskCardProps) {
    const [expanded, setExpanded] = useState(false)
    const descriptionElement = useRef<HTMLParagraphElement>(null);

    React.useEffect(() => {
        if (descriptionElement.current) {
            descriptionElement.current.innerHTML = description;
        }
    }, [description]);

    const statusColorMap = {
        todo: 'bg-yellow-100 text-yellow-600',
        in_progress: 'bg-purple-100 text-purple-600',
        done: 'bg-green-100 text-green-600',
    } as const

    const statusColor = statusColorMap[status as keyof typeof statusColorMap] ?? 'bg-gray-100 text-gray-600'

    const statusLabelMap = {
        todo: t('common.to_do'),
        in_progress: t('common.inprogress'),
        done: t('common.done'),
    } as const

    const statusLabel = statusLabelMap[status as keyof typeof statusLabelMap] ?? status

    return (
        <div
            id={taskId ? `task-${taskId}` : undefined}
            className={cn(
                "border rounded-xl p-3 flex flex-col gap-3 shadow-sm mb-4",
                isHighlighted ? "border-[var(--crm-btn-color)] ring-2 ring-[var(--crm-btn-color)]/40 bg-[var(--crm-btn-color)]/5" : ""
            )}
            onClick={(e) => { setExpanded(!expanded); e.stopPropagation() }}
        >
            <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                <div className="flex flex-col gap-2 w-full">
                    <div className="flex flex-col sm:flex-row items-start justify-between gap-4 w-full">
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
                                <span className="font-semibold mt-[2px]">{t('common.start_date')}:</span>
                                <span className="text-black font-medium mt-[2px]">{date.startDate}</span>
                            </div>}
                        </div>

                        <div className="flex flex-col sm:items-end items-start gap-2">
                            <span className={`rounded px-2 py-0.5 text-xs font-semibold ${statusColor}`}>
                                {statusLabel}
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

                            {/* {date?.dueDate?.length > 0 && <div className="flex items-center gap-2 text-xs text-[#8E8E8E]">
                                <img
                                    src="/images/ClientInfoIcons/calender.svg"
                                    alt="due date"
                                    className="w-4 h-4"
                                />
                                <span className="font-semibold">Due Date:</span>
                                <span className="text-black font-medium">{date.dueDate}</span>
                            </div>} */}
                        </div>
                    </div>
                </div>

                <button className="text-gray-400 self-end sm:self-auto"
                    onClick={(e) => {
                        e.stopPropagation();
                        onEdit();
                    }}
                >
                    <Edit className="w-4 h-4" />
                </button>
                <button
                    className="text-gray-400 hover:text-red-500 self-end sm:self-auto"
                    onClick={onDelete}
                >
                    <Trash2 className="w-4 h-4" />
                </button>
            </div>

            {description && (
                <div
                    className="text-sm text-[#535862] cursor-pointer"
                >
                    <p
                        ref={descriptionElement}
                        className={`transition-all duration-300 ${expanded
                            ? "whitespace-normal break-words"
                            : "overflow-hidden text-ellipsis whitespace-nowrap line-clamp-2"
                            }`}
                        title={!expanded ? description : ""}
                    >
                        {description}
                    </p>
                    {!expanded && (description.length > 50 || attachments.length > 0) && (
                        <span className="text-blue-600 text-xs mt-3 block">Read more</span>
                    )}
                </div>
            )}
            {(attachments.length > 0 && expanded) && (
                <div className="px-6 py-3">
                    <hr className="border-gray-300 border-b-1 w-full mb-2" />
                    <div className="bg-[#F9F9FF] w-full min-h-32 p-4">
                        <p className="text-sm font-semibold text-black">{t("common.attachments")}</p>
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
    //const { t } = useTranslation();
    return rawData.reduce((acc, item) => {
        const dateObj = new Date(item.date);
        const monthYear = dateObj.toLocaleString("en-US", {
            month: "short",
            year: "numeric",
        });
        const properDate = monthYear.split(" ").join(", ");

        const formattedDate = dateObj.toLocaleString("en-US", {
            month: "short",
            day: "2-digit",
            year: "numeric",
        });

        const file = {
            id: String(item.id),
            name: item.file_name,
            type: item.type,
            url: item.url,
            date: formattedDate,
            size: item.size ? `${item.size} KB` : "",
            status: item.error ? t("contact.details.doc_error") : t("contact.details.doc_uploaded"),
        };

        if (!acc[properDate]) {
            acc[properDate] = [];
        }
        acc[properDate].push(file);

        return acc;
    }, {} as Record<string, any[]>);
}

export function DocumentCard({ file, onDelete }: DocumentCardProps) {
    const [open, setOpen] = useState(false)

    return (
        <>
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

                    <div className="flex sm:items-start justify-end sm:justify-center mt-1 sm:mt-0 gap-2 w-full md:w-auto">
                        <Eye
                            className="w-4 h-4 text-gray-400 sm:hidden"
                            onClick={(e) => {
                                e.stopPropagation()
                                setOpen(true)
                            }}
                        />
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                                e.stopPropagation()
                                onDelete?.()
                            }}
                        >
                            <Trash2 className="w-4 h-4 text-gray-400 hover:text-red-500" />
                        </Button>
                    </div>
                </div>
            </div>
            <DocumentViewer isOpen={open} onClose={() => setOpen(!open)} file={file} module={'contacts'} />
        </>
    )
}

function OpportunityCard({ deal, onClick, onIconClick }: { deal: any, onClick: () => void, onIconClick: (tab: string) => void }) {
    const { t } = useTranslation();
    const colorClasses = [
        'bg-[#027A48] text-white',
        'bg-[#175CD3] text-white',
        'bg-[#C11574] text-white',
    ];

    return (
        <div onClick={onClick} className="cursor-pointer">
            <Card className="shadow-none rounded-xl border-[1.5px] border-[#F4F3FF] hover:border-[#5D5BD4] w-full bg-white py-3 transition-colors">
                <div className="relative px-3 bg-white">
                    <Badge
                        className={cn(
                            "absolute top-2 right-2 rounded-md text-[10px] px-2 py-1",
                            deal.status === "Open" && "bg-blue-100 text-blue-700",
                            deal.status === "Lost" && "bg-red-100 text-red-700",
                            deal.status === "Abandon" && "bg-yellow-100 text-yellow-700",
                            deal.status === "Won" && "bg-green-100 text-green-700"
                        )}
                    >
                        {deal.status || "Open"}
                    </Badge>
                    <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-2">
                            <Badge variant="outline" className="border-gray-200 text-gray-500 rounded text-[10px] bg-gray-50 font-medium tracking-wide">
                                {deal.opportunityStage?.name || deal.pipeline?.name || "N/A"}
                            </Badge>
                        </div>
                        <div className="flex items-center gap-2 -mt-1">
                            <p className="font-medium text-lg capitalize w-[80%] truncate">
                                {deal.opportunity_name || deal.opp_name || "Untitled"}
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <img src={BusinessName} alt="" />
                            <p className="text-xs text-gray-500">
                                {deal.business_name || deal.business ? "Business Name: " : t("opportunity.list_opportunity.name")}:&nbsp;
                                <span className="text-black font-semibold truncate max-w-[150px] inline-block align-bottom">
                                    {deal.business_name || deal.business || deal.name || deal.contact?.first_name || t("common.na")}
                                </span>
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <img src={BusinessSource} alt="" />
                            <p className="text-xs text-gray-500">
                                {t("opportunity.list_opportunity.opportunity_source")}: <span className="text-black font-semibold truncate max-w-[150px] inline-block align-bottom">{deal.source || "N/A"}</span>
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <img src={OpportunityAmount} alt="amt" />
                            <p className="text-xs text-gray-500">
                                {t("opportunity.list_opportunity.opportunity_amount")}: <span className="font-semibold text-black">$ {formatAmount(Number(deal.opportunity_value || 0))}</span>
                            </p>
                        </div>

                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
                            <div className="flex items-center gap-3">
                                <Avatar className="h-6 w-6">
                                    <AvatarFallback className={colorClasses[Math.floor(Math.random() * colorClasses.length)]}>
                                        {((deal.owner?.first_name || deal.owner?.name || "U")[0] as string).toUpperCase()}
                                    </AvatarFallback>
                                </Avatar>
                            </div>
                            <TooltipProvider>
                                <div className="flex items-center gap-4">
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" className="h-6 w-6 p-0 hover:bg-transparent" onClick={(e) => { e.stopPropagation(); onIconClick("calls") }}>
                                                <Phone className="w-3.5 h-3.5 text-gray-400" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>{t("opportunity.list_opportunity.call", { defaultValue: "Call" })}</p>
                                        </TooltipContent>
                                    </Tooltip>

                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" className="h-6 w-6 p-0 hover:bg-transparent" onClick={(e) => { e.stopPropagation(); onIconClick("text") }}>
                                                <img src={MessageSquareMoreIcon} className="w-3 h-3" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>{t("opportunity.list_opportunity.message", { defaultValue: "Message" })}</p>
                                        </TooltipContent>
                                    </Tooltip>

                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" className="h-6 w-6 p-0 hover:bg-transparent" onClick={(e) => { e.stopPropagation(); onIconClick("email") }}>
                                                <img src={EmailIcon} alt="" className="text-black w-[15px] h-[15px]" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>{t("opportunity.list_opportunity.email", { defaultValue: "Email" })}</p>
                                        </TooltipContent>
                                    </Tooltip>

                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" className="h-6 w-6 p-0 hover:bg-transparent" onClick={(e) => { e.stopPropagation(); onIconClick("notes") }}>
                                                <img src={NotesIcon} alt="" className="text-black w-3.5 h-3.5" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>{t("opportunity.list_opportunity.notes", { defaultValue: "Notes" })}</p>
                                        </TooltipContent>
                                    </Tooltip>

                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" className="h-6 w-6 p-0 hover:bg-transparent" onClick={(e) => { e.stopPropagation(); onIconClick("task") }}>
                                                <img src={TaskIcon} alt="" className="text-black w-3.5 h-3.5" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>{t("opportunity.list_opportunity.task", { defaultValue: "Task" })}</p>
                                        </TooltipContent>
                                    </Tooltip>
                                </div>
                            </TooltipProvider>
                        </div>
                    </div>
                </div>
            </Card>
        </div>
    )
}

type TabKey = "call" | "chat" | "email" | "notes" | "task" | "document" | "opportunities";

type IconConfig = {
    text: string;
    icon: string | React.ReactNode;
    type: "image" | "component";
}

function ClientAdditionalInfoSkeleton() {
    return (
        <div className="rounded-xl border p-2 shadow-sm h-auto flex flex-col">
            <Tabs defaultValue="call" className="flex flex-col gap-4 h-full">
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
    const [openTwilioPopup, setOpenTwilioPopup] = useState(false);
    const [showCreationModel, setShowCreationModel] = useState(false);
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
    const [highlightedTaskId, setHighlightedTaskId] = useState<string | number | null>(null);
    const [searchValues, setSearchValues] = useState<any>({
        call: "",
        chat: "",
        email: "",
        notes: "",
        task: "",
        document: "",
        opportunities: "",
    })

    const [selectedOppPipeline, setSelectedOppPipeline] = useState<string>("all");
    const [isAddOpportunityDialogOpen, setIsAddOpportunityDialogOpen] = useState(false)

    const setEditOpportunityActiveTab = useOpportunitiesStore((state) => state.setEditOpportunityActiveTab)

    // Store states
    const setChatsLoading = useContactStore((state) => state.setChatsLoading)
    const showWhatsAppChat = useContactStore((state) => state.showWhatsAppChat)
    const setShowWhatsAppChat = useContactStore((state) => state.setShowWhatsAppChat)

    const twilioConfig = useConnectionStatusStore((state) => state.twilioConfig);
    const twilioStatus = useConnectionStatusStore((state) => state.twilioConnectionStatus);

    const { makeCall, hangUp, toggleMute } = useTwilioClient(setOpenDialPopover);

    const searchParams = useSearch({ strict: false }) as { type?: string; id?: string };

    const queryClient = useQueryClient();
    const normalizedContactId = Number(contactId);
    const { i18n } = useTranslation();
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const loadMoreRef = useRef<HTMLDivElement>(null);
    const loadMoreNotesRef = useRef<HTMLDivElement>(null);
    const loadMoreTasksRef = useRef<HTMLDivElement>(null);

    // Use TanStack Query hooks
    const { data: contactData, isLoading: contactLoading } = useContactDetail(contactId);
    const {
        data: callLogsPages,
        isLoading: callLogsLoading,
        fetchNextPage: fetchNextCallLogs,
        hasNextPage: hasNextCallLogs,
        isFetchingNextPage: isFetchingNextCallLogs
    } = useInfiniteCallLogs(contactId, i18n.language, activeTab === 'call');

    // Flatten pages
    const callLogs = useMemo(() => {
        return callLogsPages?.pages.flatMap(page => page.data) ?? [];
    }, [callLogsPages]);
    const { data: emailLogs, isLoading: emailLogsLoading } = useEmailLogs(contactId, i18n.language, activeTab === 'email');
    const {
        data: smsPages,
        isLoading: smsLoading,
        fetchNextPage: fetchNextSms,
        hasNextPage: hasNextSms,
        isFetchingNextPage: isFetchingNextSms
    } = useInfiniteMessageLogs(contactId, 'SMS', activeTab === 'chat' && !showWhatsAppChat, i18n.language);

    const {
        data: whatsappPages,
        isLoading: whatsappLoading,
        fetchNextPage: fetchNextWhatsapp,
        hasNextPage: hasNextWhatsapp,
        isFetchingNextPage: isFetchingNextWhatsapp
    } = useInfiniteMessageLogs(contactId, 'WHATSAPP', activeTab === 'chat' && showWhatsAppChat, i18n.language);

    const smsMessages = useMemo(() => smsPages?.pages.flatMap(page => page.data) ?? [], [smsPages]);
    const whatsappMessages = useMemo(() => whatsappPages?.pages.flatMap(page => page.data) ?? [], [whatsappPages]);
    const {
        data: notesPages,
        isLoading: notesLoading,
        fetchNextPage: fetchNextNotes,
        hasNextPage: hasNextNotes,
        isFetchingNextPage: isFetchingNextNotes
    } = useInfiniteNotes(contactId, i18n.language, activeTab === 'notes');

    const notes = useMemo(() => notesPages?.pages.flatMap(page => page.data) ?? [], [notesPages]);
    const {
        data: tasksPages,
        isLoading: tasksLoading,
        fetchNextPage: fetchNextTasks,
        hasNextPage: hasNextTasks,
        isFetchingNextPage: isFetchingNextTasks
    } = useInfiniteTasks(contactId, i18n.language, activeTab === 'task');

    const {
        data: oppPages,
        isLoading: _,
        fetchNextPage: fetchNextOpp,
        hasNextPage: hasNextOpp,
        isFetchingNextPage: isFetchingNextOpp
    } = useInfiniteContactOpportunities(contactId, i18n.language, activeTab === 'opportunities');
    const opportunityDataList = useMemo(() => oppPages?.pages.flatMap(page => page.data) ?? [], [oppPages]);

    const { data: pipelinesData } = useQuery({
        queryKey: ['pipelines', i18n.language],
        queryFn: () => getPipelines({}, i18n.language),
        enabled: activeTab === 'opportunities',
    });

    const tasks = useMemo(() => tasksPages?.pages.flatMap(page => page.data) ?? [], [tasksPages]);
    const { data: canSendCustomMessage } = useCanSendCustomMessage(contactId, activeTab === 'chat');
    const invalidateContactQueries = useInvalidateContactQueries();
    const navigate = useNavigate();

    // Transform data
    const callLogsData = useMemo(() => {
        if (!callLogs || !contactData) return {};
        return transformCalls(callLogs, contactData);
    }, [callLogs, contactData]);

    const emailLogsData = useMemo(() => {
        if (!emailLogs) return {};
        return groupEmailsByMonth(emailLogs);
    }, [emailLogs]);

    const messageLogsData = useMemo(() => {
        const messages = showWhatsAppChat ? whatsappMessages : smsMessages;
        if (!messages) return [];
        return formateMessageLog(messages);
    }, [showWhatsAppChat, smsMessages, whatsappMessages]);

    const notesData = useMemo(() => {
        if (!notes) return {};
        return transformNotes(notes);
    }, [notes]);

    const taskData = useMemo(() => {
        if (!tasks) return {};
        return transformTasks(tasks);
    }, [tasks]);

    const documentsData = useMemo(() => {
        if (!contactData?.documents) return {};
        return transformFiles(contactData.documents);
    }, [contactData?.documents]);

    // Update WhatsApp config when data is fetched
    React.useEffect(() => {
        if (canSendCustomMessage) {
            useConnectionStatusStore.getState().setWhatsAppConfig(canSendCustomMessage);
        }
    }, [canSendCustomMessage]);

    // Set emails from contact data
    React.useEffect(() => {
        if (contactData) {
            const emailList = [];
            if (contactData.email) emailList.push(contactData.email);
            if (contactData.business_email) emailList.push(contactData.business_email);
            setEmails(emailList);
        }
    }, [contactData]);

    // Handle search params for tab navigation
    React.useEffect(() => {
        if (searchParams?.type && searchParams?.id) {
            const messageType = searchParams.type.toLowerCase();
            if (messageType === 'sms' || messageType === 'whatsapp') {
                setActiveTab('chat');
                if (messageType === 'whatsapp') {
                    setShowWhatsAppChat(true);
                } else {
                    setShowWhatsAppChat(false);
                }
            } else if (messageType === 'email') {
                setActiveTab('email');
            } else if (messageType === 'task') {
                setActiveTab('task');
            }
        }
    }, [searchParams]);

    const handleSearchChange = (value: string) => {
        setSearchValues((prev: any) => ({
            ...prev,
            [activeTab]: value,
        }))
    }

    const handleSelectText = () => {
        setShowWhatsAppChat(false);
    };

    const handleSelectWhatsApp = () => {
        setShowWhatsAppChat(true);
    };
    React.useEffect(() => {
        const currentRef = loadMoreRef.current;
        const rootRef = scrollContainerRef.current;
        if (!currentRef || !hasNextCallLogs || activeTab !== 'call') return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && !isFetchingNextCallLogs) {
                    fetchNextCallLogs();
                }
            },
            {
                root: rootRef,
                threshold: 0,
                rootMargin: '100px'
            }
        );

        observer.observe(currentRef);

        return () => {
            observer.disconnect();
        };
    }, [hasNextCallLogs, isFetchingNextCallLogs, fetchNextCallLogs, activeTab]);

    React.useEffect(() => {
        const currentRef = loadMoreNotesRef.current;
        const rootRef = scrollContainerRef.current;
        if (!currentRef || !hasNextNotes || activeTab !== 'notes') return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && !isFetchingNextNotes) {
                    fetchNextNotes();
                }
            },
            {
                root: rootRef,
                threshold: 0,
                rootMargin: '100px'
            }
        );

        observer.observe(currentRef);

        return () => {
            observer.disconnect();
        };
    }, [hasNextNotes, isFetchingNextNotes, fetchNextNotes, activeTab]);

    React.useEffect(() => {
        const currentRef = loadMoreTasksRef.current;
        const rootRef = scrollContainerRef.current;
        if (!currentRef || !hasNextTasks || activeTab !== 'task') return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && !isFetchingNextTasks) {
                    fetchNextTasks();
                }
            },
            {
                root: rootRef,
                threshold: 0,
                rootMargin: '100px'
            }
        );

        observer.observe(currentRef);

        return () => {
            observer.disconnect();
        };
    }, [hasNextTasks, isFetchingNextTasks, fetchNextTasks, activeTab]);

    const loadMoreOppsRef = useRef<HTMLDivElement>(null);
    React.useEffect(() => {
        const currentRef = loadMoreOppsRef.current;
        const rootRef = scrollContainerRef.current;
        if (!currentRef || !hasNextOpp || activeTab !== 'opportunities') return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && !isFetchingNextOpp) {
                    fetchNextOpp();
                }
            },
            {
                root: rootRef,
                threshold: 0,
                rootMargin: '100px'
            }
        );

        observer.observe(currentRef);

        return () => {
            observer.disconnect();
        };
    }, [hasNextOpp, isFetchingNextOpp, fetchNextOpp, activeTab]);

    const { t } = useTranslation();

    const mergedPipelineOptions = useMemo(() => {
        const base = pipelinesData?.map((p: any) => ({ label: p.name, value: p.id.toString() })) || [];
        return [{ label: t("common.all_pipelines", { defaultValue: "All Pipelines" }), value: "all" }, ...base];
    }, [pipelinesData, t]);
    const rightButtonConfig: Record<any, IconConfig> = {
        call: {
            text: t('common.dial_now'),
            icon: <Phone className="w-5 h-5" />,
            type: "component",
        },
        chat: {
            text: t('common.start_chart'),
            icon: <MessageSquareMore className="w-5 h-5" />,
            type: "component",
        },
        email: {
            text: t('common.compose'),
            icon: <Mail className="w-5 h-5" />,
            type: "component",
        },
        notes: {
            text: t('common.add_note'),
            icon: "/images/ClientInfoIcons/notes.svg",
            type: "image",
        },
        task: {
            text: t('common.add_task'),
            icon: "/images/ClientInfoIcons/task.svg",
            type: "image",
        },
        opportunities: {
            text: "+ Add",
            icon: <MessageSquareMore className="w-5 h-5 hidden" />,
            type: "component",
        },
        document: {
            text: t('common.upload'),
            icon: <UploadIcon className="w-5 h-5" />,
            type: "component",
        },
    };
    const rightButton = rightButtonConfig[activeTab];

    const tabs: { value: TabKey; label: string; icon: React.ReactNode; isImage?: boolean }[] = [
        { value: "call", label: t("contact.details.tabs.call"), icon: <Phone className="w-5 h-5" /> },
        { value: "chat", label: t("contact.details.tabs.text"), icon: <MessageSquareMore className="w-5 h-5" /> },
        { value: "email", label: t("contact.details.tabs.email"), icon: <Mail className="w-5 h-5" /> },
        { value: "notes", label: t("contact.details.tabs.notes"), icon: "/images/ClientInfoIcons/notes.svg", isImage: true },
        { value: "task", label: t("contact.details.tabs.tasks"), icon: "/images/ClientInfoIcons/task.svg", isImage: true },
        { value: "document", label: t("contact.details.tabs.docs"), icon: "/images/clientdetail/folder.svg", isImage: true },
        { value: "opportunities", label: t("contact.details.tabs.opportunities", { defaultValue: "Opportunities" }), icon: "/images/ClientInfoIcons/notes.svg", isImage: true },
    ];

    const refreshData = useCallback(() => {
        if (!normalizedContactId) return;

        // Invalidate all contact-related queries at once
        invalidateContactQueries(normalizedContactId);
    }, [normalizedContactId, invalidateContactQueries]);

    const hasData = (tab: TabKey): boolean => {
        switch (tab) {
            case "call":
                return Object.keys(callLogsData).length > 0 &&
                    Object.values(callLogsData).some((calls: any) => calls.length > 0);
            case "chat":
                return messageLogsData.length > 0;
            case "email":
                return Object.keys(emailLogsData).length > 0 &&
                    Object.values(emailLogsData).some((emails: any) => emails.length > 0);
            case "notes":
                return Object.keys(notesData).length > 0 &&
                    Object.values(notesData).some((notes: any) => notes.length > 0);
            case "opportunities":
                return opportunityDataList.length > 0;
            case "task":
                return Object.keys(taskData).length > 0 &&
                    Object.values(taskData).some((tasks: any) => tasks.length > 0);
            case "document":
                return Object.keys(documentsData).length > 0 &&
                    Object.values(documentsData).some((docs: any) => docs.length > 0);
            default:
                return false;
        }
    };

    const [selectedTask, setSelectedTask] = useState<any>(null)
    const [editMode, setEditMode] = useState(false)
    const [selectedNoteId, setSelectedNoteId] = useState<number | null>(null);
    const setFetchingUpdatedTask = useOpportunitiesStore((state) => state.setFetchingUpdatedTask)
    const openedTaskIdRef = useRef<string | null>(null);

    const handleCloseNotesModal = () => {
        setShowCreationModel(false);
        setSelectedNoteId(null);
    };

    const handleEditTask = async (task: any) => {
        try {
            setFetchingUpdatedTask(true)
            setEditMode(true)
            setShowCreationModel(true)

            const res = await axios.get(`/tasks/${task.id}`)
            setSelectedTask(res.data.data)
        } catch (err) {
            toast.error("Failed to fetch task details")
            console.log(err)
        } finally {
            setFetchingUpdatedTask(false)
        }
    }

    React.useEffect(() => {
        if (searchParams?.type?.toLowerCase() !== 'task' || !searchParams.id) return;
        if (openedTaskIdRef.current === searchParams.id) return;
        openedTaskIdRef.current = searchParams.id;
        setActiveTab('task');
        setShowCreationModel(false);
        setEditMode(false);
        setSelectedTask(null);
        setHighlightedTaskId(searchParams.id);
    }, [searchParams]);

    React.useEffect(() => {
        if (!highlightedTaskId || activeTab !== 'task') return;
        const target = document.getElementById(`task-${highlightedTaskId}`);
        if (!target) return;
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, [highlightedTaskId, activeTab, tasks]);

    // Set loading state for chats
    React.useEffect(() => {
        setChatsLoading(showWhatsAppChat ? whatsappLoading : smsLoading);
    }, [showWhatsAppChat, smsLoading, whatsappLoading, setChatsLoading]);

    const isLoading = contactLoading || callLogsLoading || emailLogsLoading ||
        notesLoading || tasksLoading;

    if (isLoading) {
        return <ClientAdditionalInfoSkeleton />
    }

    const scrollActiveTabToTop = () => {
        const activeTabContent = document.querySelector('[data-state="active"][role="tabpanel"]');
        if (activeTabContent) {
            // Scroll the content to top
            activeTabContent.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        }
    };

    return (
        <div className="rounded-xl border p-3 h-[calc(100vh-99px)] flex flex-col">
            <Tabs value={activeTab} onValueChange={(value) => {
                setShowCreationModel(false);
                setActiveTab(value.toLocaleLowerCase() as TabKey);
                if (value === "chat") {
                    handleSelectText();
                }
            }}
                className="flex flex-col gap-4 h-full"
            >
                <TabsList className="grid grid-cols-6 md:grid-cols-9 lg:grid-cols-9 xl:grid-cols-9 2xl:grid-cols-13 data-[state=active]:grid-cols-8 gap-2 w-full bg-white border-1 border-gray-100">
                    {tabs.map(({ value, label }) => (
                        <TabsTrigger
                            key={value}
                            value={value}
                            className={cn(
                                "group flex flex-row items-center justify-center gap-2 text-sm text-gray-600 bg-white",
                                "data-[state=active]:bg-[var(--crm-btn-color)] data-[state=active]:text-white",
                                "data-[state=active]:border-2 data-[state=active]:border-[#D3D6FB]",
                                "rounded-md p-2 transition-all border border-gray-300",
                                label === "Document" ? "col-span-3" : "col-span-3 md:col-span-3 lg:col-span-3 xl:col-span-3 2xl:col-span-2"
                            )}
                        >
                            <span className="text-xs">{label}</span>
                        </TabsTrigger>
                    ))}
                </TabsList>

                <div className={cn("flex flex-wrap items-center gap-3", activeTab === "chat" ? "justify-between" : "justify-between")}>
                    {activeTab === "chat" ? (
                        <span className="text-black text-lg font-medium">{!showWhatsAppChat ? t("contact.details.sms.title") : t("contact.details.whatsapp_messanger.title")}</span>
                    ) : (
                        <div className="flex items-center justify-between">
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
                                    placeholder={activeTab === 'opportunities' ? "Search opportunities..." : (t("contact.details.calls.search") as string)}
                                    value={searchValues[activeTab] || ""}
                                    onChange={(e) => handleSearchChange(e.target.value)}
                                />
                                <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            </div>
                            {activeTab === 'opportunities' && (
                                <div className="ml-3 hidden sm:block">
                                    <SearchableSelect
                                        value={selectedOppPipeline}
                                        onValueChange={setSelectedOppPipeline}
                                        searchResults={mergedPipelineOptions}
                                        isLoading={false}
                                        placeholder={t("opportunity.switch_tab.select_a_pipeline")}
                                        searchPlaceholder={t("common.search_pipeline")}
                                        className="w-[180px]"
                                    />
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === "chat" ? (
                        <div className="flex items-center gap-2">
                            <Button
                                size="sm"
                                className={`flex items-center gap-2 hover:text-white ${!showWhatsAppChat
                                    ? "bg-[var(--crm-btn-color)] text-white"
                                    : "bg-[#D3D6FB] text-gray-700"
                                    }`}
                                onClick={handleSelectText}
                            >
                                <MessageSquareMore className="w-4 h-4" />
                            </Button>

                            <Button
                                size="sm"
                                className={`flex items-center gap-2 group hover:text-white ${showWhatsAppChat
                                    ? "bg-[var(--crm-btn-color)] text-white"
                                    : "bg-[#D3D6FB] text-gray-700"
                                    }`}
                                onClick={handleSelectWhatsApp}
                            >
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="16"
                                    height="16"
                                    fill="currentColor"
                                    className={`bi bi-whatsapp transition-colors duration-200 ${showWhatsAppChat ? "text-white" : "text-[#615fff]"} group-hover:text-white`}
                                    viewBox="0 0 16 16"
                                >
                                    <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
                                </svg>
                            </Button>
                        </div>
                    ) : (
                        (hasData(activeTab) || showCreationModel) && (
                            (!['Dial Now', "اتصل الآن", "Marcar Ahora", "Composer Maintenant", "अभी कॉल करें", "Ligar Agora"].includes(rightButton.text)) ? (
                                !showCreationModel ? (
                                    <Button
                                        className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2 w-[145px]"
                                        onClick={() => {
                                            if (['Dial Now', "اتصل الآن", "Marcar Ahora", "Composer Maintenant", "अभी कॉल करें", "Ligar Agora"].includes(rightButton.text)) {
                                                setOpenDialPopover(true)
                                            } else if (activeTab === "opportunities") {
                                                setIsAddOpportunityDialogOpen(true)
                                            } else {
                                                setShowCreationModel(true)
                                                setTimeout(() => scrollActiveTabToTop(), 50);
                                            }
                                        }}
                                        disabled={(activeTab === 'call' && contactData?.dnd_call) ||
                                            (activeTab === 'email' && contactData?.dnd_mail) ||
                                            contactData?.dnd_all}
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
                                        {(activeTab === 'call' && contactData?.dnd_call) ||
                                            (activeTab === 'email' && contactData?.dnd_mail) ||
                                            contactData?.dnd_all ? 'DND' : rightButton.text}
                                    </Button>
                                ) : (
                                    <Button
                                        className="border-[1.5px] px-6 border-gray-400"
                                        variant="outline"
                                        onClick={() => {
                                            setShowCreationModel(false);
                                            setEditMode(false);
                                            setSelectedTask(null);
                                            setSelectedNoteId(null);
                                        }}
                                    >
                                        <img src={clearSvg} alt="" /> {t("contact.details.email_box.discard")}
                                    </Button>
                                )
                            ) : (
                                <>
                                    <Popover open={openNumberListPopover} onOpenChange={setOpenNumberListPopover}>
                                        <PopoverTrigger asChild>
                                            <Button
                                                className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2 w-[145px]"
                                                onClick={() => {
                                                    if (!twilioStatus) {
                                                        setOpenTwilioPopup(true);
                                                        return;
                                                    }
                                                    setOpenNumberListPopover(true);
                                                }}
                                                disabled={contactData?.dnd_call || contactData?.dnd_all || !contactData?.phone_no}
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
                                                {contactData?.dnd_call || contactData?.dnd_all ? 'DND' :
                                                    !twilioStatus ? t("contact.details.calls.connect_twilio") : (!contactData?.phone_no) ? t("contact.details.calls.no_number") : rightButton.text}
                                            </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0" side="bottom" align="end">
                                            <div className="flex flex-col gap-2">
                                                <div
                                                    className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-4 px-4 justify-between"
                                                    onClick={() => {
                                                        setOpenDialPopover(true);
                                                        setOpenNumberListPopover(false);
                                                        setSelectedCallingNumber(contactData?.phone_no?.replace(/\D/g, ""));
                                                        makeCall("+" + contactData?.phone_no?.replace(/\D/g, ""), identifier, refreshData, contactData?.id, twilioConfig?.TWILIO_FROM)
                                                    }}
                                                >
                                                    <span className="text-xs text-muted-foreground font-semibold">Primary No:</span>
                                                    <span className="text-xs font-semibold">{formatPhoneNumber(contactData?.phone_no)}</span>
                                                </div>
                                                {contactData?.office_no && <hr className="mx-4 my-0" />}
                                                {contactData?.office_no && (
                                                    <div
                                                        className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 justify-between"
                                                        onClick={() => {
                                                            setOpenDialPopover(true);
                                                            setOpenNumberListPopover(false);
                                                            setSelectedCallingNumber(contactData?.office_no?.replace(/\D/g, ""));
                                                            makeCall("+" + contactData?.office_no?.replace(/\D/g, ""), identifier, refreshData, contactData?.id, twilioConfig?.TWILIO_FROM)
                                                        }}
                                                    >
                                                        <span className="text-xs text-muted-foreground font-semibold">Secondary No:</span>
                                                        <span className="text-xs font-semibold">{formatPhoneNumber(contactData?.office_no)}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </PopoverContent>
                                    </Popover>
                                    <PhoneCallPopup
                                        open={openDialPopover}
                                        setOpen={setOpenDialPopover}
                                        number={selectedCallingNumber}
                                        hangUp={hangUp}
                                        toggleMute={toggleMute}
                                        refreshData={() => {
                                            queryClient.invalidateQueries({
                                                predicate: (query) =>
                                                    query.queryKey[0] === 'contacts' &&
                                                    query.queryKey[1] === 'callLogs' &&
                                                    query.queryKey[2] === contactId
                                            });
                                        }}
                                    />
                                </>
                            )
                        )
                    )}
                </div>

                <div ref={scrollContainerRef} className="overflow-y-auto pr-1 space-y-4" style={{
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                }}>
                    <TabsContent value="call" className="flex flex-col gap-4 w-full h-auto">
                        <GroupedListRenderer
                            data={callLogsData}
                            search={searchValues.call}
                            searchFields={["number", "type", "date"]}
                            emptyAllMessage={
                                !showCreationModel && (
                                    <EmptyCardState
                                        imageSrc={EmptyNoCall}
                                        title={t("contact.details.calls.no_call_found")}
                                        description={t("contact.details.calls.message")}
                                        primaryButton={{
                                            label: t("contact.details.calls.dial_button"),
                                            onClick: () => {
                                                setSelectedNoteId(null);
                                                setShowCreationModel(!showCreationModel);
                                            }
                                        }}
                                    />
                                )
                            }
                            renderItem={(call: any, idx: number) => (
                                <CallCard
                                    key={idx}
                                    number={call.number}
                                    type={call.type}
                                    date={call.date}
                                    time={call.time}
                                    duration={call.duration}
                                    recording_url={call.recording_url}
                                    onDelete={() => {
                                        setDeleteCallLogId(call.id)
                                        setOpenConfirmDeleteCallLog(true)
                                    }}
                                />
                            )}
                        />
                        {/* Trigger for infinite scroll */}
                        <div ref={loadMoreRef} className="h-10 w-full flex items-center justify-center">
                            {isFetchingNextCallLogs && (
                                <Loader2 className="w-6 h-6 animate-spin text-[var(--crm-btn-color)]" />
                            )}
                        </div>
                        <ConfirmDeleteCallLog open={openConfirmDeleteCallLog} setOpen={setOpenConfirmDeleteCallLog} deleteCallLogId={deleteCallLogId}
                            refreshData={() => {
                                queryClient.invalidateQueries({
                                    predicate: (query) =>
                                        query.queryKey[0] === 'contacts' &&
                                        query.queryKey[1] === 'callLogs' &&
                                        query.queryKey[2] === contactId
                                });
                            }} contactId={contactId} />
                    </TabsContent>
                </div>
                <TabsContent value="chat" className="flex-1 overflow-hidden">
                    <div className="relative rounded-xl px-1 overflow-y-auto space-y-4 max-h-full h-full w-full flex flex-col" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                        <ChatSection
                            isWhatsApp={showWhatsAppChat}
                            initialMessages={messageLogsData}
                            contactId={contactId}
                            canSendCustomMessage={canSendCustomMessage}
                            contactData={contactData}
                            onFetchMore={() => showWhatsAppChat ? fetchNextWhatsapp() : fetchNextSms()}
                            hasNextPage={showWhatsAppChat ? (hasNextWhatsapp ?? false) : (hasNextSms ?? false)}
                            isFetchingNextPage={showWhatsAppChat ? isFetchingNextWhatsapp : isFetchingNextSms}
                        />
                    </div>
                </TabsContent>

                <TabsContent value="email" className="overflow-y-auto pr-1 space-y-4 max-h-full" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    <EmailHistory
                        groupedEmails={emailLogsData}
                        onDelete={(id: any) => setDeleteMailId(id)}
                        activeTab={activeTab}
                        showCreationModel={showCreationModel}
                        setOpenConfirmDelete={setOpenConfirmDelete}
                        searchValues={searchValues}
                        emails={emails}
                        setShowCreationModel={setShowCreationModel}
                        contactId={contactId}
                    />
                    <ConfirmDeleteMailLog open={openConfirmDelete} setOpen={setOpenConfirmDelete} deleteMailId={deleteMailId} refreshData={() => {
                        queryClient.invalidateQueries({
                            predicate: (query) =>
                                query.queryKey[0] === 'contacts' &&
                                query.queryKey[1] === 'emailLogs' &&
                                query.queryKey[2] === contactId
                        });
                    }} />
                </TabsContent>

                <TabsContent value="notes" className="flex flex-col flex-1 min-h-0 overflow-y-auto pr-1" ref={activeTab === 'notes' ? scrollContainerRef : null} style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    {showCreationModel && (
                        <CreationModel
                            mode={activeTab}
                            selectedNoteId={selectedNoteId}
                            setShowCreationModel={setShowCreationModel}
                            onClose={handleCloseNotesModal}
                        />
                    )}
                    <div className="rounded-xl px-1 space-y-6 max-h-full">
                        <GroupedListRenderer
                            data={notesData as any}
                            search={searchValues.notes}
                            searchFields={["title", "content"]}
                            emptyAllMessage={
                                !showCreationModel && (
                                    <EmptyCardState
                                        imageSrc={EmptyNoNote}

                                        title={t("contact.details.client_notes_tab.no_notes_title")}
                                        description={t("contact.details.client_notes_tab.no_notes_description")}
                                        primaryButton={{
                                            label: t("contact.details.client_notes_tab.add_notes_title"),
                                            onClick: () => {
                                                setSelectedNoteId(null);
                                                setShowCreationModel(!showCreationModel);
                                            }
                                        }}
                                    />
                                )
                            }
                            renderItem={(note: any) => (
                                <NoteCard
                                    key={note.id}
                                    {...note}
                                    onDelete={() => {
                                        setDeleteNotesId(note.id)
                                        setOpenConfirmDeleteNotes(true)
                                    }}
                                    onEdit={() => {
                                        setSelectedNoteId(note.id);
                                        setShowCreationModel(true);
                                    }}
                                />
                            )}
                        />
                        {/* Trigger for infinite scroll */}
                        <div ref={loadMoreNotesRef} className="h-10 w-full flex items-center justify-center">
                            {isFetchingNextNotes && (
                                <Loader2 className="w-6 h-6 animate-spin text-[var(--crm-btn-color)]" />
                            )}
                        </div>
                    </div>
                    <ConfirmDeleteNotes open={openConfirmDeleteNotes} setOpen={setOpenConfirmDeleteNotes} deleteNotesId={deleteNotesId} refreshData={() => {
                        queryClient.invalidateQueries({
                            predicate: (query) =>
                                query.queryKey[0] === 'contacts' &&
                                query.queryKey[1] === 'notes' &&
                                query.queryKey[2] === normalizedContactId
                        });
                        queryClient.invalidateQueries({
                            predicate: (query) =>
                                query.queryKey[0] === 'contacts' &&
                                query.queryKey[1] === 'activities' &&
                                query.queryKey[2] === normalizedContactId
                        });
                    }} />
                </TabsContent>

                <TabsContent value="task" className="flex flex-col flex-1 min-h-0 overflow-y-auto pr-1" ref={activeTab === 'task' ? scrollContainerRef : null} style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    <div className="flex-1">
                        {showCreationModel ? (
                            <CreationModel
                                mode="task"
                                profileData={profileData}
                                taskData={selectedTask}
                                editMode={editMode}
                                setEditMode={setEditMode}
                                setSelectedTask={setSelectedTask}
                                setShowCreationModel={setShowCreationModel}
                            />
                        ) : (
                            <GroupedListRenderer
                                data={taskData as any}
                                search={searchValues.task}
                                searchFields={["title", "status", "user"]}
                                emptyAllMessage={!showCreationModel && (
                                    <EmptyCardState
                                        imageSrc={EmptyNoTask}
                                        title={t("contact.details.task_tab.no_task_title")}
                                        description={t("contact.details.task_tab.no_task_description")}
                                        primaryButton={{
                                            label: t("contact.details.task_tab.add_task_button"),
                                            onClick: () => setShowCreationModel(true)
                                        }}
                                    />
                                )}
                                renderItem={(task: any, idx: number) => (
                                    <TaskCard
                                        key={idx}
                                        taskId={task.id}
                                        isHighlighted={highlightedTaskId !== null && String(task.id) === String(highlightedTaskId)}
                                        title={task.title}
                                        user={task.user}
                                        date={{ startDate: task.startDate, dueDate: task.dueDate }}
                                        status={task.status}
                                        onDelete={() => {
                                            setDeleteTaskId(task.id)
                                            setOpenConfirmDeleteTask(true)
                                        }}
                                        onEdit={() => handleEditTask(task)}
                                        avatar={profileData?.profileUrl}
                                        description={task.description}
                                        attachments={task.attachments}
                                    />
                                )}
                            />
                        )}
                        {/* Trigger for infinite scroll */}
                        <div ref={loadMoreTasksRef} className="h-10 w-full flex items-center justify-center">
                            {isFetchingNextTasks && (
                                <Loader2 className="w-6 h-6 animate-spin text-[var(--crm-btn-color)]" />
                            )}
                        </div>
                    </div>
                    <ConfirmDeleteTask open={openConfirmDeleteTask} setOpen={setOpenConfirmDeleteTask} deleteTaskId={deleteTaskId} refreshData={() => {
                        queryClient.invalidateQueries({
                            predicate: (query) =>
                                query.queryKey[0] === 'contacts' &&
                                query.queryKey[1] === 'tasks' &&
                                query.queryKey[2] === normalizedContactId
                        });

                        queryClient.invalidateQueries({
                            predicate: (query) =>
                                query.queryKey[0] === 'contacts' &&
                                query.queryKey[1] === 'activities' &&
                                query.queryKey[2] === normalizedContactId
                        });
                    }} />
                </TabsContent>

                <TabsContent value="document" className="flex flex-col h-full overflow-y-auto pr-1" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    <div className="flex-1">
                        {showCreationModel && <CreationModel mode={activeTab} profileData={profileData} onCloseDocument={() => setShowCreationModel(false)} />}

                        <GroupedListRenderer
                            data={documentsData as any}
                            search={searchValues.document}
                            searchFields={["name", "type"]}
                            emptyAllMessage={
                                !showCreationModel && (
                                    <EmptyCardState
                                        imageSrc={EmptyNoFile}
                                        title={t("contact.details.docs_tab.no_file_title")}
                                        description={t("contact.details.docs_tab.no_file_description")}
                                        primaryButton={{
                                            label: t("contact.details.docs_tab.upload"),
                                            onClick: () => setShowCreationModel(!showCreationModel)
                                        }}
                                    />
                                )
                            }
                            renderItem={(document: any, idx: number) => (
                                <DocumentCard
                                    key={idx}
                                    file={document}
                                    onDelete={() => {
                                        setDeleteDocumentId(document.id)
                                        setOpenConfirmDeleteDocument(true)
                                    }}
                                />
                            )}
                        />
                    </div>
                    <ConfirmDeleteDocument open={openConfirmDeleteDocument} setOpen={setOpenConfirmDeleteDocument} deleteDocumentId={deleteDocumentId} contactId={contactId} />
                </TabsContent>

                <TabsContent value="opportunities" className="flex flex-col flex-1 min-h-0 overflow-y-auto pr-1" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    <div className="flex-1">
                        <div className="grid grid-flow-row grid-cols-1 md:grid-cols-1 2xl:grid-cols-2 gap-4 pb-4">
                            {opportunityDataList.map((opp: any) => {
                                if (selectedOppPipeline !== "all" && opp.pipeline_id?.toString() !== selectedOppPipeline) {
                                    return null;
                                }
                                if (searchValues.opportunities && !opp.opportunity_name?.toLowerCase().includes(searchValues.opportunities.toLowerCase())) {
                                    return null;
                                }
                                return (
                                    <OpportunityCard
                                        key={opp.id}
                                        deal={opp}
                                        onClick={() => {
                                            navigate({ to: `/${identifier}/opportunities/edit/opportunity?id=${opp.id}&contact_id=${contactId}` })
                                        }}
                                        onIconClick={(tab) => {
                                            setEditOpportunityActiveTab(tab);
                                            navigate({ to: `/${identifier}/opportunities/edit/opportunity?id=${opp.id}&contact_id=${contactId}&tab=${tab}` });
                                        }}
                                    />
                                );
                            })}
                        </div>
                        {opportunityDataList.length === 0 && !isFetchingNextOpp && (
                            <EmptyCardState
                                imageSrc={EmptyNoTask}
                                title={t("opportunity.list_opportunity.no_opportunity_found", { defaultValue: "No opportunities found" })}
                                description={t("opportunity.list_opportunity.no_opportunity_message", { defaultValue: "Add a new opportunity to track your pipeline." })}
                                primaryButton={{
                                    label: t("opportunity.list_opportunity.add_opportunity", { defaultValue: "+ Add Opportunity" }),
                                    onClick: () => setIsAddOpportunityDialogOpen(true)
                                }}
                            />
                        )}
                        <div ref={loadMoreOppsRef} className="h-10 w-full flex items-center justify-center mt-2">
                            {isFetchingNextOpp && (
                                <Loader2 className="w-6 h-6 animate-spin text-[var(--crm-btn-color)]" />
                            )}
                        </div>
                    </div>
                </TabsContent>
            </Tabs>
            <TwilioConnectPopup open={openTwilioPopup} onOpenChange={setOpenTwilioPopup} />
            <AddOpportunityDialog open={isAddOpportunityDialogOpen} onOpenChange={setIsAddOpportunityDialogOpen} isFromContact={true} contactId={contactId} pipeline={pipelinesData?.find((p: any) => p.id?.toString() === selectedOppPipeline)} />
        </div >
    )
}

export default ClientAdditionalInfo
