import { FC, useState, useEffect, useMemo } from 'react'
import { Mail, MessageCircle, Search } from 'lucide-react'
import {
  getInboxEmail,
  sentEmail,
  markAsReadEmail,
  markAsUnReadEmail,
  ThreadEmail,
  // getSmsType,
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
import EmptyNoEmail from "@/assets/Contact/1email.png"
import { useNotifications } from '@/hooks/use-notifications'
import { ChatListSkeleton, EmailListSkeleton, EmailViewerSkeleton } from './EmailSkeleton'
import { useTranslation } from "react-i18next"

import ConfirmDeleteMailLog from '../contacts/ClientDetail/dialogs/ConfirmDeleteMailLog'
import AccountSwitcherEnhanced from './AccountSwitcher'
import { toast } from '@/lib/toast-utils'
import { useCanSendCustomMessage, useMessageLogs } from '@/hooks/queries/useContactQueries'
import { ChatSection, formateMessageLog } from '../contacts/ClientDetail/ClientAdditionalInfo'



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

  const isWhatsApp = activeChat?.type === 'WHATSAPP'
  const { data: canSendCustomMessage } = useCanSendCustomMessage(contactId);
  const { data: smsMessages, isLoading: smsLoading } = useMessageLogs(contactId, 'SMS', !isWhatsApp);
  const { data: whatsappMessages, isLoading: whatsappLoading } = useMessageLogs(contactId, 'WHATSAPP', isWhatsApp);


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

  useEffect(() => {
    if (activeChat?.id != null) {
      // const id =
      //   typeof activeChat.id === 'number'
      //     ? activeChat.id
      //     : Number(activeChat.id)
      // setSmsId(Number.isNaN(id) ? null : id)
      setContactId(activeChat.loggable_id)
      setContactData(activeChat.loggable)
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

  const messageLogsData = useMemo(() => {
    const messages = isWhatsApp ? whatsappMessages : smsMessages;
    if (!messages) return [];
    return formateMessageLog(messages);
  }, [isWhatsApp, smsMessages, whatsappMessages]);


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
                  <div className='flex w-[25vw] flex-col border-r border-gray-200 bg-white'>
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
                  <div className='flex-col w-full'>
                    <ChatSection
                      isWhatsApp={isWhatsApp}
                      initialMessages={messageLogsData || []}
                      contactId={contactId}
                      canSendCustomMessage={canSendCustomMessage}
                      contactData={contactData}
                    />
                  </div>
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </Main>
    </>
  )
}

export default Email
