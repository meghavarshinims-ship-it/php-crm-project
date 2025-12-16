import { FC, useState, useEffect, useRef } from 'react'
import { Loader2, Mail, MessageCircle, Search, Smile } from 'lucide-react'
import {
  getInboxEmail,
  sentEmail,
  markAsReadEmail,
  markAsUnReadEmail,
  ThreadEmail,
  getSmsType,
  getListMessage,
  fetchContactEmails,
  addAccountRedirect,
} from '@/api/emailApi'
import { usePermissionStore } from '@/stores/permissionStore'
import { PageHeader } from '@/components/ui/page-header'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Main } from '@/components/layout/main'
import ComposeEmail from './ComposeEmail'
import EmailSearch from './EmailSearch'
import EmailStatustab from './EmailStatustab'
import EmailViewer from './EmailTxtEditort'
import SentEmailViewer from './sentemailcard'
import { Avatar, AvatarFallback, AvatarImage } from '@radix-ui/react-avatar'
import { fallBackColorClasses } from '@/components/common-table/columns/opportunitiesColumns'
import WhatsAppIcon from '@/assets/WhatsAppIcon.png'
import MessageIcon from '@/assets/messageicon.png'
import { updateEmailLog } from '@/api/contact'
import { EmptyCardState } from '../contacts/components/EmptyCard/EmptyState'
import EmptyNoText from "@/assets/Contact/6notext.svg"
import EmptyNoEmail from "@/assets/Contact/1email.png"
import { useNotifications } from '@/hooks/use-notifications'
import { ChatListSkeleton, EmailListSkeleton, EmailViewerSkeleton } from './EmailSkeleton'
import { useTranslation } from "react-i18next"

import ConfirmDeleteMailLog from '../contacts/ClientDetail/dialogs/ConfirmDeleteMailLog'
import AccountSwitcherEnhanced from './AccountSwitcher'
import { toast } from '@/lib/toast-utils'
import { useCanSendCustomMessage, useInvalidateContactQueries, useSendMessage } from '@/hooks/queries/useContactQueries'
import MediaPreview from '../contacts/ClientDetail/dialogs/MediaPreview'
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from '@/components/ui/button'
import { useConnectionStatusStore } from '@/stores/connectionStatus'
import { useNavigate, useParams } from '@tanstack/react-router'
import { useContactStore } from '@/stores/contactStore'
import { Message } from '../contacts/ClientDetail/ClientAdditionalInfo'
import StartWithTemplateModal from '../contacts/ClientDetail/dialogs/StartWithTemplateModal'
import { WhatsAppTemplatePopup } from '../contacts/ClientDetail/dialogs/WhatsAppTemplatePopup'



type Email = {
  id: number
  sender: string
  senderEmail: string
  recipientName: string
  subject: string
  body: string
  time: string
  attachments?: { name: string; size: string }[]
  senderAvatar: string
  starred?: boolean
  is_read: boolean
}

function ChatMessages({ activeChat, smsData }: any) {
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [activeChat?.messages, smsData])

  const chatMsgs = Array.isArray(activeChat?.messages)
    ? activeChat!.messages
    : []
  const extra = smsData || []
  const all = [...chatMsgs, ...extra]

  return (
    <div
      ref={scrollRef}
      className="flex-1 space-y-4 overflow-y-auto px-6 py-4 max-h-[calc(100vh-281px)] scroll-smooth"
    >
      {all.length === 0 ? (
        <div className="py-8 text-center text-gray-500">
          No messages yet. Start a conversation!
        </div>
      ) : (
        all.map((msg: any, i: number) => {
          const isOutgoing = msg.direction === "outgoing"
          const baseClass = `max-w-[70%] rounded-2xl px-4 py-2 text-sm ${isOutgoing
            ? "bg-indigo-600 text-white"
            : "bg-white border border-gray-200"
            }`

          let content: React.ReactNode
          if (msg.is_template_message && msg.template_data?.components) {
            const parts = msg.template_data.components
              .filter((comp: any) =>
                ["HEADER", "BODY", "FOOTER", "BUTTON"].includes(comp.type)
              )
              .map((comp: any, idx: number) => {
                if (
                  comp.type === "HEADER" &&
                  comp.format === "IMAGE" &&
                  comp.example.header_handle
                ) {
                  return (
                    <img
                      key={idx}
                      src={comp.example.header_handle}
                      alt="Header"
                      className="w-full h-78 rounded-lg"
                    />
                  )
                } else if (comp.text) {
                  return (
                    <p
                      key={idx}
                      className="whitespace-pre-wrap text-sm"
                      dangerouslySetInnerHTML={{ __html: comp.text }}
                    ></p>
                  )
                }
                return null
              })
            content = <div className="space-y-1">{parts}</div>
          } else {
            content =
              msg.message ?? msg.text ?? msg.body ?? JSON.stringify(msg)
          }

          return (
            <div
              key={msg.id ?? i}
              className={`flex ${isOutgoing ? "justify-end" : "justify-start"}`}
            >
              <div className={baseClass}>{content}</div>
            </div>
          )
        })
      )}
    </div>
  )
}

// const handleDeleteEmail = async (id: number | string) => {
//   try {
//     await deleteMailLog(Number(id))
//   } catch (error) {
//     console.error(error)
//   }
// }

const Email: FC = () => {
  const { t } = useTranslation();

  const [inboxEmails, setInboxEmails] = useState<Email[]>([])
  const [sentEmails, setSentEmails] = useState<Email[]>([])
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [activeTab, setActiveTab] = useState<'email' | 'chat'>('email')
  const [emailSubTab, setEmailSubTab] = useState<'inbox' | 'sent'>('inbox')
  const [showCompose, setShowCompose] = useState(false)
  const [chatDetails, setchatDetails] = useState([] as any)
  const [activeChat, setActiveChat] = useState<Chat | null>(null)
  const [message, setMessage] = useState('')
  const [smsId, setSmsId] = useState<number | null>(null)
  const [smsData, setSmsData] = useState<any[]>([])
  const { chatUnreadCount, emailUnreadCount }: any = useNotifications()
  // const [imgError, setImgError] = useState(false)
  const [isLoadingEmails, setIsLoadingEmails] = useState(false)
  const [isLoadingChats, setIsLoadingChats] = useState(false)
  const [openConfirmDelete, setOpenConfirmDelete] = useState(false);
  const [deleteEmailId, setDeleteEmailId] = useState<number | null>(null);
  const [isLoadingEmailDetails, setIsLoadingEmailDetails] = useState(false);
  const [activeEmailFromSwitcher, setActiveEmailFromSwitcher] = useState<string | null>(null);
  const [contactId, setContactId] = useState<number>(1);
  const [contactData, setContactData] = useState<any>(null);  
  const navigate = useNavigate()
  const { identifier } = useParams({ strict: false })
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  // const [fromPopOverOpen, setFromPopOverOpen] = useState(false)
  // const [toPopOverOpen, setToPopOverOpen] = useState(false)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [loading, setIsLoading] = useState(false);
  const [attachmentFileTrigger, setAttachmentFileTrigger] = useState(false)
  // const fileInputFromDeviceRef = useRef<HTMLInputElement | null>(null)
  const [attachments, setAttachments] = useState<File[]>([])

  const sanitizedPhone = contactData?.phone_no?.replace(/\D/g, "") ?? "";
  const plusPhone = sanitizedPhone ? `+${sanitizedPhone}` : "";

  const whatsAppStatus = useConnectionStatusStore((state) => state.whatsAppConnectionStatus)
  const twilioStatus = useConnectionStatusStore((state) => state.twilioConnectionStatus)
  // const twilioConfig = useConnectionStatusStore((state) => state.twilioConfig)
  // const whatsAppConfig = useConnectionStatusStore((state) => state.whatsAppConfig)

  // const SMSfromNumbersArray = twilioConfig ? [twilioConfig['TWILIO_FROM']] : ["Please configure Twilio"]
  // const WHATSAPPfromNumbersArray = whatsAppConfig ? [whatsAppConfig['whatsapp_from_number']] : ["Please configure WhatsApp"]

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
  const { data: canSendCustomMessage } = useCanSendCustomMessage(contactId);
  const selectedWhatsAppTemplate = useContactStore((state) => state.selectedWhatsAppTemplate)
  const setSelectedWhatsAppTemplate = useContactStore((state) => state.setSelectedWhatsAppTemplate)

  // Modal states
  const [openStartWithTemplateModal, setOpenStartWithTemplateModal] = useState(false)
  const [openStartWithTemplate, setOpenStartWithTemplate] = useState(false)
  const [templateList, setTemplateList] = useState([])
  const [templateSend, setTemplateSend] = useState(false)

  const createMessageFromTemplate = (templateData: any, messageId: number): any => {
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
  const handleTemplateSend = async () => {
    if (!selectedWhatsAppTemplate) {
      toast.error('Please select a template first!', { duration: 3000 });
      return;
    }

    const messageId = Date.now();
    const templateMessage = createMessageFromTemplate(selectedWhatsAppTemplate, messageId);
    const templatePayload = prepareTemplatePayload(selectedWhatsAppTemplate);

    addMessageToChat(templateMessage);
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
      toast.success('Template message sent successfully!', { duration: 3000 });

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

  // const handleSend = async (number: string, inputValue?: any) => {
  //   const text = inputValue || input;
  //   if (!text.trim() && attachments.length === 0) return toast.error('Please enter message', { duration: 3000 });

  //   const messageId = Date.now();
  //   const type = isWhatsApp ? "WHATSAPP" : "SMS";

  //   const formData = new FormData();
  //   formData.append("type", type);
  //   formData.append("contact_id", contactId.toString());
  //   formData.append("phone_no", number);
  //   formData.append("message", text.trim());

  //   if (attachments.length > 0 && type === "WHATSAPP") {
  //     for (let i = 0; i < attachments.length; i++) {
  //       formData.append("attachments[]", attachments[i]);
  //     }
  //   }

  //   if (isPayloadValid({ type, contact_id: contactId, phone_no: number, message: text.trim(), attachments })) {
  //     const newMessage: Message = {
  //       id: messageId,
  //       sender: "me",
  //       name: "You",
  //       text: text.trim(),
  //       time: new Date().toLocaleTimeString([], {
  //         hour: "2-digit",
  //         minute: "2-digit",
  //       }),
  //       status: "sending",
  //     };

  //     addMessageToChat(newMessage);
  //     setIsLoading(true);

  //     try {
  //       await sendMessageMutation(formData);
  //       updateMessageStatus(messageId, "sent");
  //       setTimeout(() => updateMessageStatus(messageId, "delivered"), 2000);

  //       invalidateContactQueries(contactId);
  //       toast.success("Message sent successfully!", { duration: 3000 });
  //     } catch (error: any) {
  //       console.error("Error sending message:", error);
  //       updateMessageStatus(messageId, "failed");

  //       let errorMsg = "Failed to send message!";
  //       if (error?.response?.data?.message) {
  //         errorMsg = error.response.data.message;
  //       } else if (error?.message) {
  //         errorMsg = error.message;
  //       }

  //       toast.error(errorMsg, { duration: 3000 });
  //     } finally {
  //       setIsLoading(false);
  //     }

  //     setInput("");
  //   } else {
  //     toast.error("Please check your message details!", { duration: 3000 });
  //   }
  // };


  type ChatMessage = { text: string; fromMe?: boolean }
  type Chat = {
    to: any
    id: any
    name: string
    avatar: string
    time: string
    lastMessage: string
    messages: ChatMessage[]
    loggable: any
    type: string
    loggable_id: number
  }
  const isWhatsApp = activeChat?.type === 'WHATSAPP'

  useEffect(() => {
    if (activeChat?.id != null) {
      const id =
        typeof activeChat.id === 'number'
          ? activeChat.id
          : Number(activeChat.id)
      setSmsId(Number.isNaN(id) ? null : id)
      setContactId(activeChat.loggable_id)
      setContactData(activeChat.loggable)
    } else {
      setSmsId(null)
    }
  }, [activeChat])

  useEffect(() => {
    if (activeTab === 'chat') {
      setIsLoadingChats(true)
      getListMessage()
        .then((res) => {
          setchatDetails(res)
        })
        .finally(() => {
          setIsLoadingChats(false)
        })
    } else if (activeTab === 'email') {
      const fetchEmails = async () => {
        setIsLoadingEmails(true)
        try {
          await refreshEmails()
        } catch (err) {
          console.error('Error fetching emails:', err)
        } finally {
          setIsLoadingEmails(false)
        }
      }

      fetchEmails()
    }
  }, [activeTab])


  const refreshEmails = async () => {
    setIsLoadingEmails(true)
    try {
      const [inboxData, sentData] = await Promise.all([
        getInboxEmail(activeEmailFromSwitcher ?? undefined),
        sentEmail(activeEmailFromSwitcher ?? undefined),
      ]);
      setInboxEmails(inboxData)
      setSentEmails(sentData)
    } catch (err) {
      console.error('Error fetching emails:', err)
    } finally {
      setIsLoadingEmails(false)
    }
  }

  useEffect(() => {
    if (activeTab === 'chat' && chatDetails.length > 0 && !activeChat) {
      setActiveChat(chatDetails[0]);
    }
  }, [chatDetails, activeTab]);

  useEffect(() => {
    if (smsId == null) return
    let mounted = true
    getSmsType(smsId, activeChat?.type)
      .then((emp) => {
        if (!mounted) return
        setSmsData(Array.isArray(emp) ? emp : [emp])
      })
      .catch((err) => {
        if (!mounted) return
        console.error('Failed to fetch SMS type:', err)
      })
    return () => {
      mounted = false
    }
  }, [smsId])

  const handleSend = (number?: any) => {
    if (!activeChat || !message.trim()) return
    const newMsg: ChatMessage = { text: message.trim(), fromMe: true }
    setchatDetails((prev: any) =>
      prev.map((c: any) =>
        c.id === activeChat.id
          ? {
            ...c,
            messages: [...c.messages, newMsg],
            lastMessage: newMsg.text,
            time: 'Now',
          }
          : c
      )
    )
    setActiveChat((prev) =>
      prev
        ? {
          ...prev,
          messages: [...prev.messages, newMsg],
          lastMessage: newMsg.text,
          time: 'Now',
        }
        : prev
    )
    setMessage('')
  }

  // Email type stage
  const permission = usePermissionStore((state) => state.permissions)

  // useEffect(() => {
  //   let isMounted = true;

  //   const fetchEmails = async () => {
  //     try {
  //       const [inboxData, sentData] = await Promise.all([
  //         getInboxEmail(),
  //         sentEmail(),
  //       ]);
  //       if (isMounted) {
  //         setInboxEmails(inboxData);
  //         setSentEmails(sentData);
  //       }
  //     } catch (err) {
  //       console.error("Error fetching emails:", err);
  //     }
  //   };

  //   fetchEmails();
  //   // const intervalId = setInterval(fetchEmails, 3000);
  //   return () => {
  //     isMounted = false;
  //     // clearInterval(intervalId);
  //   };
  // }, [activeTab === 'email']);

  const filterEmails = (emails: Email[]) =>
    emails.filter(
      (e) =>
        e.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.body.toLowerCase().includes(searchTerm.toLowerCase())
    )

  const filteredInbox = filterEmails(inboxEmails)
  const filteredSent = filterEmails(sentEmails)

  // useEffect(() => {
  //   if (activeTab === 'email' && emailSubTab === 'inbox' && filteredInbox.length > 0 && !selectedEmail && !showCompose) {
  //     handleSelectEmail(filteredInbox[0]);
  //   }
  // }, [filteredInbox, activeTab, emailSubTab]);

  const handleSelectEmail = async (email: Email | null) => {
    // 👇 Close compose when opening any email
    setShowCompose(false)

    if (!email) return

    setIsLoadingEmailDetails(true)      // START loader
    setSelectedEmail(null)

    try {
      const threadResponse = await ThreadEmail(email.id)
      // 🔹 Set the selected email with full thread data
      setSelectedEmail(threadResponse)
      if (!email.is_read) {
        await markAsReadEmail(email.id, activeEmailFromSwitcher ?? undefined);
        setInboxEmails((prev) =>
          prev.map((e) => (e.id === email.id ? { ...e, is_read: true } : e))
        )
      } else {
        await markAsUnReadEmail(email.id, activeEmailFromSwitcher ?? undefined);
        setInboxEmails((prev) =>
          prev.map((e) => (e.id === email.id ? { ...e, is_read: false } : e))
        )
      }
    } catch (err) {
      console.error('Failed to update read/unread state:', err)
    } finally {
      setIsLoadingEmailDetails(false)   // STOP loader
    }
  }

  const handleAccountSwitched = async (acc: any) => {
    try {
      setIsLoadingEmails(true);
      setSelectedEmail(null);

      // Update global selected email
      setActiveEmailFromSwitcher(acc.email);

      toast.loading("Switching account...", { id: "switch" });
      toast.dismiss("switch");

      // Refresh inbox & sent using selected email
      const [inboxData, sentData] = await Promise.all([
        getInboxEmail(acc.email),
        sentEmail(acc.email),
      ]);

      setInboxEmails(inboxData);
      setSentEmails(sentData);

      toast.success(`Switched to ${acc.email}`, { id: "switch", duration: 2000 });

    } catch (err) {
      console.error("Failed to refresh emails after switching account:", err);
      toast.error("Failed to switch account", { id: "switch", duration: 2000 });

    } finally {
      setIsLoadingEmails(false);
    }
  };

  const handleAddAccount = async (provider: "gmail" | "outlook") => {
    try {
      toast.loading(`Connecting to ${provider}...`, {
        id: "auth",
        duration: 3000,
      });

      const endpoint =
        provider === "gmail" ? "/gmail/auth-url" : "/outlook/auth-url";

      const response = await addAccountRedirect(endpoint);

      // Gmail response: { code, message, data: { url, ... } }
      const authUrl =
        provider === "gmail"
          ? response?.data?.url
          : response?.url; // keep outlook backward-compatible

      if (!authUrl) {
        throw new Error("Auth URL not found in response");
      }

      window.open(authUrl, "_blank");

      toast.success(`Redirecting to ${provider} authentication`, {
        id: "auth",
        duration: 2000,
      });
    } catch (err) {
      console.error(`Failed to initiate ${provider} auth:`, err);
      toast.error(`Failed to connect to ${provider}`, {
        id: "auth",
        duration: 3000,
      });
    }
  };

  return (
    <>
      <PageHeader>
        <div className='flex items-center gap-3'>
          <AccountSwitcherEnhanced
            onAddAccount={handleAddAccount}
            onAccountChange={(acc) => handleAccountSwitched(acc)}
            onSignOutAll={() => console.log("Logout all")}
          />
          {t("inbox.label_inbox")}
        </div>
      </PageHeader>
      <Main className='py-0'>
        <div className='flex flex-col h-full'>
          <Tabs
            defaultValue='email'
            value={activeTab}
            onValueChange={(val) => {
              setActiveTab(val as 'email' | 'chat')
              setSelectedEmail(null)
            }}
            className='flex flex-1 flex-col h-full'
          >
            {/* Main Tabs Header */}
            <div className='sticky top-0 border-b border-t border-gray-200 bg-white min-h-[calc(100vh-80px)] h-full'>


              {/* Email Tab Content */}
              <TabsContent
                value='email'
                className='m-0 flex flex-1 overflow-hidden h-full'
              >
                <div className='p-3 border-r border-gray-200'>
                  <TabsList className='flex w-full gap-2 justify-between rounded-md bg-[#F1F1F1] p-2'>
                    <TabsTrigger
                      value='email'
                      className={`flex-1 rounded-md border border-[#E2E2E2] !bg-white py-2 text-center font-medium text-gray-700 data-[state=active]:border-blue-500 data-[state=active]:text-blue-600`}
                    >
                      <div className='relative'>
                        <Mail className='h-4 w-4' />
                        {emailUnreadCount > 0 && (
                          <span className="absolute right-[-10px] top-[-10px] h-4 w-4 rounded-full bg-destructive text-destructive-foreground text-[9px] flex items-center justify-center font-medium text-white">
                            {emailUnreadCount > 9 ? '9+' : emailUnreadCount}
                          </span>
                        )}
                      </div>
                      {t("inbox.email")}
                    </TabsTrigger>
                    <TabsTrigger
                      value='chat'
                      className={`flex-1 rounded-md border border-[#E2E2E2] bg-white py-2 text-center font-medium text-gray-700 data-[state=active]:border-blue-500 data-[state=active]:text-blue-600`}
                    >
                      <div className='relative'>
                        <MessageCircle className='h-4 w-4' />
                        {chatUnreadCount > 0 && (
                          <span className="absolute right-[-10px] top-[-10px] h-4 w-4 rounded-full bg-destructive text-destructive-foreground text-[9px] flex items-center justify-center font-medium text-white">
                            {chatUnreadCount > 9 ? '9+' : chatUnreadCount}
                          </span>
                        )}
                      </div>
                      {t("inbox.chat")}
                    </TabsTrigger>
                  </TabsList>

                  <div className='flex w-[428px] flex-col bg-white'>
                    <Tabs
                      defaultValue='inbox'
                      value={emailSubTab}
                      onValueChange={(val) => {
                        setEmailSubTab(val as 'inbox' | 'sent')
                        setSelectedEmail(null)
                      }}
                      className='flex h-full flex-col gap-0'
                    >
                      {/* Email Sub Tabs Header */}
                      {/* <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 pt-4 pb-2">
                        <TabsList className="w-full flex justify-between bg-gray-100 rounded-lg p-1">
                          <TabsTrigger
                            value="inbox"
                            className="flex-1 text-center py-2 rounded-md text-gray-700 font-medium data-[state=active]:bg-[var(--crm-btn-color)] data-[state=active]:text-white"
                          >
                            Inbox
                          </TabsTrigger>
                          <TabsTrigger
                            value="sent"
                            className="flex-1 text-center py-2 rounded-md text-gray-700 font-medium data-[state=active]:bg-[var(--crm-btn-color)] data-[state=active]:text-white"
                          >
                            Sent
                          </TabsTrigger>
                        </TabsList>
                      </div> */}

                      {/* Search + Compose */}
                      {permission.includes('email.add') && (
                        <div className='pt-3'>
                          <EmailSearch
                            searchTerm={searchTerm}
                            setSearchTerm={setSearchTerm}
                          />
                        </div>
                      )}

                      {/* Email List */}
                      {/* Email List */}
                      <div className='mt-2 flex-1 overflow-auto'>
                        {isLoadingEmails ? (
                          <EmailListSkeleton />
                        ) : emailSubTab === 'inbox' ? (
                          <EmailStatustab
                            emails={filteredInbox}
                            selectedEmail={selectedEmail}
                            setSelectedEmail={handleSelectEmail}
                            setShowCompose={setShowCompose}
                          />
                        ) : (
                          <SentEmailViewer
                            sentEmails={filteredSent}
                            setSelectedEmail={(email: Email) =>
                              setSelectedEmail(email)
                            }
                            searchTerm={searchTerm}
                          />
                        )}
                      </div>
                    </Tabs>
                  </div>
                </div>
                <div className='flex flex-1 overflow-hidden'>
                  {/* Sidebar */}

                  {/* Right Section - Email Content */}
                  <div className='relative flex-1 overflow-y-auto bg-gray-50'>
                    {isLoadingEmails ? (
                      <EmailViewerSkeleton />
                    ) : showCompose ? (
                      <div className='w-full h-full'>
                        <ComposeEmail onClose={() => setShowCompose(false)} />
                      </div>

                    ) : isLoadingEmailDetails ? (
                      <EmailViewerSkeleton />
                    ) : selectedEmail ? (
                      <div className='w-full h-full'>
                        <EmailViewer
                          selectedEmail={selectedEmail}
                          onRefresh={() => fetchContactEmails({ limit: 50, search: "", page: 1 })}
                          onDelete={(id) => {
                            setDeleteEmailId(Number(id));
                            setOpenConfirmDelete(true);
                          }}

                          onStar={async (id: any, isStarred) => {
                            setIsLoadingEmails(true)
                            await updateEmailLog(id, { is_favorite: isStarred ? 1 : 0 })
                            await fetchContactEmails({ limit: 50, search: "", page: 1 })
                            setIsLoadingEmails(false)
                          }}
                        />
                        {deleteEmailId !== null && (
                          <ConfirmDeleteMailLog
                            open={openConfirmDelete}
                            setOpen={setOpenConfirmDelete}
                            deleteMailId={deleteEmailId}
                            refreshData={async () => {
                              await refreshEmails();
                              setSelectedEmail(null);
                              setDeleteEmailId(null);
                            }}
                          />
                        )}
                      </div>
                    ) : (
                      <div className='h-full text-base text-gray-400'>
                        <EmptyCardState
                          imageSrc={EmptyNoEmail}
                          title={t("inbox.empty_card_title")}
                          description={t("inbox.empty_card_desc")}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>

              {/* Chat Tab Content */}
              <TabsContent value='chat' className='m-0  h-full flex-1 overflow-hidden'>
                <div className='flex flex-1 overflow-hidden h-full'>
                  {/* Sidebar - Left Content */}
                  <div className='flex w-[451.5px] flex-col border-r border-gray-200 bg-white'>
                    <div className='p-3'>
                      <TabsList className='flex w-full gap-2 justify-between rounded-md bg-[#f1f1f1] p-2'>
                        <TabsTrigger
                          value='email'
                          className={`flex-1 rounded-md border border-[#E2E2E2] !bg-white py-2 text-center font-medium text-gray-700 data-[state=active]:border-blue-500 data-[state=active]:text-blue-600`}
                        >
                          <div className='relative'>
                            <Mail className='h-4 w-4' />
                            {emailUnreadCount > 0 && (
                              <span className="absolute right-[-10px] top-[-10px] h-4 w-4 rounded-full bg-destructive text-destructive-foreground text-[9px] flex items-center justify-center font-medium text-white">
                                {emailUnreadCount > 9 ? '9+' : emailUnreadCount}
                              </span>
                            )}
                          </div>
                          {t("inbox.email")}
                        </TabsTrigger>
                        <TabsTrigger
                          value='chat'
                          className={`flex-1 rounded-md border border-[#E2E2E2] !bg-white py-2 text-center font-medium text-gray-700 data-[state=active]:border-blue-500 data-[state=active]:text-blue-600`}
                        >
                          <div className='relative'>
                            <MessageCircle className='h-4 w-4' />
                            {chatUnreadCount > 0 && (
                              <span className="absolute right-[-10px] top-[-10px] h-4 w-4 rounded-full bg-destructive text-destructive-foreground text-[9px] flex items-center justify-center font-medium text-white">
                                {chatUnreadCount > 9 ? '9+' : chatUnreadCount}
                              </span>
                            )}
                          </div>
                          {t("inbox.chat")}
                        </TabsTrigger>
                      </TabsList>
                    </div>
                    {/* Header - Fixed */}
                    <div className="shrink-0 border-b border-gray-200 px-3 pb-4">
                      <div className="relative"> {/* <-- make parent relative */}
                        <input
                          type="text"
                          placeholder={t("inbox.placeholder_chat")}
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 pr-10 text-sm focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                        />
                        <Search className="absolute right-3 top-1/2 h-5 w-5 text-gray-400 -translate-y-1/2" />
                      </div>
                    </div>
                    <div className='max-h-[calc(100vh-230px)] flex-1 overflow-y-auto'>
                      <div className="sticky top-0 z-10 bg-white px-5 py-3 border-b border-gray-200">
                        <h4 className="text-sm font-funnel text-gray-600">{t("inbox.all_chats")}</h4>
                      </div>
                      {isLoadingChats ? (
                        <ChatListSkeleton />
                      ) : (chatDetails.map((chat: any) => (
                        <div
                          key={chat.id}
                          onClick={() => setActiveChat(chat)}
                          className={`flex cursor-pointer items-center gap-3 p-4 hover:bg-gray-100 ${activeChat?.id === chat.id ? 'bg-gray-100' : ''
                            }`}
                        >
                          <div className='relative h-10 w-10'>
                            <Avatar className="h-12 w-12">
                              {/* {!imgError ? ( */}
                              <AvatarImage
                                src={chat?.loggable?.profile}
                                alt={chat.loggable?.first_name || 'User'}
                                className='h-10 w-10 rounded-full flex items-center justify-center'
                              // onError={() => setImgError(true)} // Trigger fallback if image fails
                              />
                              {/* ) : ( */}
                              <AvatarFallback className={`${fallBackColorClasses[Math.floor(Math.random() * fallBackColorClasses.length)]} h-10 w-10 rounded-full flex items-center justify-center`}>
                                {chat.loggable?.first_name ? chat.loggable?.first_name.charAt(0).toUpperCase() : 'U'}
                              </AvatarFallback>
                              {/* )} */}
                            </Avatar>
                            {chat.type === 'SMS' && (
                              <img
                                src={MessageIcon}
                                alt='Message Icon'
                                className='absolute right-0 bottom-0 h-4 w-4'
                              />
                            )}
                            {chat.type === 'WHATSAPP' && (
                              <img
                                src={WhatsAppIcon}
                                alt='WhatsApp Icon'
                                className='absolute right-0 bottom-0 h-4 w-4'
                              />
                            )}
                          </div>

                          <div className='flex-1'>
                            <div className='flex items-center justify-between'>
                              <span className='text-sm font-medium text-gray-800'>
                                {chat?.loggable?.first_name}
                              </span>
                              <span className='text-xs text-gray-400'>
                                {chat?.formatted_created_at}
                              </span>
                            </div>
                            <p className='text-xs text-gray-500'>
                              {/* {chat.message} */}
                              {chat.message
                                ? chat.message.split(" ").length > 50
                                  ? chat.message.split(" ").slice(0, 50).join(" ") + "..."
                                  : chat.message
                                : ""
                              }
                            </p>
                          </div>
                        </div>
                      )))}
                    </div>
                  </div>

                  {/* Chat Area - Right Content */}
                  <div className='flex flex-1 flex-col bg-gray-50'>
                    {activeChat ? (
                      <div className='flex h-full flex-col'>
                        {/* Chat Header - Fixed */}
                        <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white p-4 shadow-sm">
                          {/* Left side — profile + name */}
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8 rounded-full">
                              <AvatarImage src={activeChat?.loggable?.profile} alt={activeChat?.loggable?.first_name || 'User'} />
                              <AvatarFallback>
                                {activeChat?.loggable?.first_name ? activeChat?.loggable?.first_name.charAt(0).toUpperCase() : 'U'}
                              </AvatarFallback>
                            </Avatar>
                            <div className='translate-y-[-4px] translate-x-[-10px]'>
                              <p className="font-medium text-gray-800">
                                {activeChat?.loggable?.first_name || 'Unknown User'}
                              </p>
                            </div>
                          </div>

                          {/* Right side — From / To details */}
                          <div className="flex items-center gap-4 text-sm text-gray-600">
                            <div className="flex flex-col items-start">
                              <span className="font-medium text-gray-500">{t("inbox.to")}:</span>
                              <span className="font-semibold text-gray-800">
                                {activeChat?.to}
                              </span>
                            </div>
                          </div>
                        </div>
                        {/* Messages - Scrollable */}
                        <div className='flex-1 space-y-4 overflow-y-auto px-6 py-4'>
                          <ChatMessages activeChat={activeChat} smsData={smsData} />
                        </div>

                        {/* Input Box - Fixed at bottom */}
                        {/* <div className='sticky bottom-0 z-10 flex shrink-0 items-center gap-2 border-t bg-white p-4'>
                          <input
                            type='text'
                            placeholder='Type a message...'
                            className='flex-1 rounded-full border bg-gray-100 border-gray-300 px-4 py-2 text-sm focus:ring-1 focus:ring-indigo-500 focus:outline-none'
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            onKeyPress={(e) =>
                              e.key === 'Enter' && handleSend()
                            }
                          />
                          <button
                            onClick={handleSend}
                            className='rounded-full bg-indigo-600 p-2 text-white hover:bg-indigo-700'
                          >
                            ➤
                          </button>
                        </div> */}
                        {attachmentFileTrigger ? (
                          <MediaPreview setOpen={setAttachmentFileTrigger} setAttachments={setAttachments} attachments={attachments} callBack={handleSend} contactData={contactData} />
                        ) :
                          <>
                            {!isWhatsApp || (canSendCustomMessage?.can_send_custom && isWhatsApp && contactData?.dnd_whatsapp !== 1) ? (
                              contactData?.dnd_sms === 1 ? (<div className="text-center text-gray-500 text-sm">You are on Do Not Disturb mode. You can't send messages.</div>) :
                                twilioStatus ?
                                  (!contactData?.phone_no) ? (
                                    <div className='text-center text-sm text-gray-500'>
                                      {t("contact.details.sms.phone_no_miss")}
                                    </div>
                                  ) :
                                    (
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
                                          type='text'
                                          placeholder='Type a message...'
                                          className='flex-1 rounded-full border bg-gray-100 border-gray-300 px-4 py-2 text-sm focus:ring-1 focus:ring-indigo-500 focus:outline-none'
                                          value={message}
                                          onChange={(e) => setMessage(e.target.value)}
                                          onKeyPress={(e) =>
                                            e.key === 'Enter' && handleSend()
                                          }
                                        />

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
                                        onClick={() => navigate({ to: `/${identifier}/integrations` })}
                                      >
                                        Connect Twillio
                                      </Button>
                                    </div>
                                  )
                            ) : (
                              contactData?.dnd_whatsapp === 1 ? (
                                <div className="text-center text-gray-500 text-sm">You are on Do Not Disturb mode. You can't send messages.</div>)
                                : contactData?.dnd_whatsapp === 0 && whatsAppStatus ?
                                  (!contactData?.phone_no) ? (
                                    <div className='text-center text-sm text-gray-500'>
                                      {t("contact.details.sms.phone_no_miss")}
                                    </div>
                                  ) :
                                    (
                                      <div className="sticky bottom-0 bg-white border-t p-3 flex flex-wrap sm:flex-nowrap items-center gap-2">
                                        <div className="flex items-center justify-between w-full" onClick={() => setOpenStartWithTemplate(true)}>
                                          <p className="font-semibold text-xs">{t("contact.details.whatsapp_messanger.template_miss_msg")}</p>
                                          <p className="text-xs text-[var(--crm-btn-color)] cursor-pointer font-semibold">{t("contact.details.whatsapp_messanger.use_template")}</p>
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
                      </div>
                    ) : (
                      <div className='h-full text-base text-gray-400'>
                        <EmptyCardState
                          imageSrc={EmptyNoText}
                          title={t("inbox.no_message")}
                          description={t("inbox.send_message_with_chat")}
                        />
                        {/* Select a chat to view its content */}
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </Main>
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
  )
}

export default Email
