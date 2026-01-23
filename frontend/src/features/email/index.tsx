import { FC, useState, useEffect, useMemo, useRef } from 'react'
import { Mail, MessageCircle, Search, RotateCw, ArrowLeft, MailPlus } from 'lucide-react'
import { useInfiniteEmails, emailKeys, useEmailThread, useSentEmails } from '@/hooks/queries/useEmailQueries'
import { useQueryClient, InfiniteData } from "@tanstack/react-query"
import {
  // getInboxEmail, // Removed
  // sentEmail,
  markAsReadEmail,
  // ThreadEmail, // Removed
  getListMessage,
  fetchContactEmails,
  getConnectedAccounts,
} from '@/api/emailApi'
import { PageHeader } from '@/components/ui/page-header'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Main } from '@/components/layout/main'
import ComposeEmail from './ComposeEmail'
import EmailSearch from './EmailSearch'
import EmailStatustab from './EmailStatustab'
import EmailViewer from './EmailTxtEditort'
import SentEmailViewer from './sentemailcard'
import { useNavigate, useParams } from '@tanstack/react-router' // 👈 Add this
import { fallBackColorClasses } from '@/components/common-table/columns/opportunitiesColumns'
import WhatsAppIcon from '@/assets/WhatsAppIcon.png'
import MessageIcon from '@/assets/messageicon.png'
import { updateEmailLog } from '@/api/contact'
import { EmptyCardState } from '../contacts/components/EmptyCard/EmptyState'
import EmptyNoEmail from "@/assets/Contact/1email.png"
import { useNotifications } from '@/hooks/use-notifications'
import { ChatListSkeleton, EmailListSkeleton, EmailViewerSkeleton } from './EmailSkeleton'
import { useTranslation } from "react-i18next"
import { Avatar, AvatarFallback, AvatarImage } from '@radix-ui/react-avatar'
import ConfirmDeleteMailLog from '../contacts/ClientDetail/dialogs/ConfirmDeleteMailLog'
import { useCanSendCustomMessage, useInfiniteMessageLogs } from '@/hooks/queries/useContactQueries'
import { ChatSection, formateMessageLog } from '../contacts/ClientDetail/ClientAdditionalInfo'
import { useContactStore } from '@/stores/contactStore'
import { useSidebar } from '@/components/ui/sidebar'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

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
  is_favorite: boolean
  connected_email: string
}

const Email: FC = () => {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();

  // const [inboxEmails, setInboxEmails] = useState<Email[]>([]) // Replaced by hook
  // const [selectedEmail, setSelectedEmail] = useState<Email | null>(null) // Replaced by hook
  const [selectedEmailId, setSelectedEmailId] = useState<number | null>(null)
  const [selectedConnectedEmail, setSelectedConnectedEmail] = useState<string | null>(null)
  
  const { data: threadData, isLoading: isThreadLoading } = useEmailThread(
    selectedEmailId, 
    i18n.language, 
    selectedConnectedEmail ?? undefined,
    !!selectedEmailId
  );
  
  const selectedEmail = threadData || null;
  const isMobile = typeof window !== "undefined" && window.innerWidth <= 1023;
  const [mobileView, setMobileView] = useState<'list' | 'detail'>('list');
  const [chatMobileView, setChatMobileView] = useState<'list' | 'detail'>('list');
  // preserve scroll
  const leftPanelRef = useRef<HTMLDivElement | null>(null);
  const leftScrollTopRef = useRef(0);

  // preserve chat list scroll
  const leftChatPanelRef = useRef<HTMLDivElement | null>(null);
  const leftChatScrollTopRef = useRef(0);

  const [searchTerm, setSearchTerm] = useState('')
  const [activeTab, setActiveTab] = useState<'email' | 'chat'>('email')
  const [emailSubTab, setEmailSubTab] = useState<'inbox' | 'sent'>('inbox')
  const [showCompose, setShowCompose] = useState(false)
  const [showLeftCompose, setLeftShowCompose] = useState(false)
  const [chatDetails, setchatDetails] = useState([] as any)
  const [activeChat, setActiveChat] = useState<Chat | null>(null)
  const { chatUnreadCount, emailUnreadCount }: any = useNotifications()
  // const [imgError, setImgError] = useState(false)

  const [isLoadingChats, setIsLoadingChats] = useState(false)
  const [openConfirmDelete, setOpenConfirmDelete] = useState(false);
  const [deleteEmailId, setDeleteEmailId] = useState<number | null>(null);

  // const [isLoadingEmailDetails, setIsLoadingEmailDetails] = useState(false);
  const isLoadingEmailDetails = isThreadLoading;
  const [emailFilter, setEmailFilter] = useState<'all' | 'unread'>('all');
  const [activeEmailFromSwitcher, setActiveEmailFromSwitcher] = useState<string | null>(null);
  const [contactId, setContactId] = useState<number>(1);
  const [contactData, setContactData] = useState<any>(null);
  const setChatsLoading = useContactStore((state) => state.setChatsLoading)
  // const [inboxPage, setInboxPage] = useState(1);
  // const [hasMoreInbox, setHasMoreInbox] = useState(true);
  // const [isFetchingMore, setIsFetchingMore] = useState(false);
  // const [hasConnectedAccounts, setHasConnectedAccounts] = useState(true); // Replaced by derived state 
  const [readUpdatingIds, setReadUpdatingIds] = useState<Set<number>>(new Set());

  const navigate = useNavigate() // 👈 Add hooks
  const { identifier } = useParams({ strict: false }) as { identifier: string }

  const isWhatsApp = activeChat?.type === 'WHATSAPP'
  const { data: canSendCustomMessage } = useCanSendCustomMessage(contactId);
  // Use Infinite Query for SMS
  const { 
    data: smsData, 
    fetchNextPage: fetchNextSms, 
    hasNextPage: hasNextSms, 
    isFetchingNextPage: isFetchingNextSms, 
    isLoading: smsLoading 
  } = useInfiniteMessageLogs(contactId, 'SMS', !isWhatsApp, i18n.language);

  // Use Infinite Query for WhatsApp
  const { 
    data: whatsappData, 
    fetchNextPage: fetchNextWhatsapp, 
    hasNextPage: hasNextWhatsapp, 
    isFetchingNextPage: isFetchingNextWhatsapp, 
    isLoading: whatsappLoading 
  } = useInfiniteMessageLogs(contactId, 'WHATSAPP', isWhatsApp, i18n.language);

  const handleFetchMoreMessages = () => {
    if (isWhatsApp) {
      if (hasNextWhatsapp && !isFetchingNextWhatsapp) fetchNextWhatsapp();
    } else {
      if (hasNextSms && !isFetchingNextSms) fetchNextSms();
    }
  };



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

  const [connectedAccounts, setConnectedAccounts] = useState<any[]>([]);
  const [isLoadingConnections, setIsLoadingConnections] = useState(true); // 👈 New loading state
  const [isManualRefetching, setIsManualRefetching] = useState(false); // 👈 Manual refresh state
  const hasConnectedAccounts = connectedAccounts.length > 0;

  // 👇 Add this useEffect to fetch accounts
  useEffect(() => {
    const checkConnections = async () => {
      try {
        const accounts = await getConnectedAccounts();
        if (Array.isArray(accounts)) {
          setConnectedAccounts(accounts);
        } else {
            setConnectedAccounts([]);
        }
      } catch (error) {
        console.error("Failed to fetch connected accounts", error);
        setConnectedAccounts([]);
      } finally {
        setIsLoadingConnections(false); // 👈 Stop loading
      }
    };
    checkConnections();
  }, [i18n.language]); // Added language dependency if needed, or keep empty if global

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

    setActiveEmailFromSwitcher(null)
  }, [activeChat])

  const clearSelectedEmail = () => {
    setSelectedEmailId(null);
    setSelectedConnectedEmail(null);
  };
  const { data: sentEmailsData, isLoading: isSentLoading } = useSentEmails(
        activeEmailFromSwitcher ?? undefined,
        i18n.language,
        emailSubTab === 'sent'
  );
  
    // Fetch Emails using Infinite Query
  const {
    data: emailData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading: isInboxLoading,
    // isRefetching: isRefetchingEmails, // Removed unused variable
    refetch: refetchEmails
  } = useInfiniteEmails(
    activeEmailFromSwitcher ?? undefined,
    i18n.language,
    activeTab === 'email',
    emailFilter === 'unread' ? 0 : undefined, // Pass unread filter
    searchTerm // 👈 Pass search term
  );

  const inboxEmails = useMemo(() => {
    return emailData?.pages.flatMap((page) => page.data) || [];
  }, [emailData]);

  // If we have emails, we effectively have an account (or history), so show the UI
  // useEffect(() => {
  //   if (inboxEmails.length > 0 && !hasConnectedAccounts) {
  //     setHasConnectedAccounts(true);
  //   }
  // }, [inboxEmails.length, hasConnectedAccounts]);

  // No derived state for showing UI anymore; we rely strictly on hasConnectedAccounts
  
  // ...
  
  // ...

  // Scroll down to render logic


  useEffect(() => {
    if (activeTab === 'chat') {
      setIsLoadingChats(true)
      getListMessage({ lang: i18n.language})
        .then((res) => {
          setchatDetails(res)
        })
        .finally(() => {
          setIsLoadingChats(false)
        })
    }
  }, [activeTab])


  // Removed manual refreshEmails and loadMoreInboxEmails functions
  // They are replaced by refetchEmails and fetchNextPage

  useEffect(() => {
    if (activeTab === 'chat' && chatDetails.length > 0 && !activeChat) {
      setActiveChat(chatDetails[0]);
    }
  }, [chatDetails, activeTab]);

  const messageLogsData = useMemo(() => {
    const data = isWhatsApp ? whatsappData : smsData;
    if (!data) return [];
    return formateMessageLog(data.pages.flatMap((page: any) => page.data || page));
  }, [isWhatsApp, smsData, whatsappData]);

  // Removed explicit language refresh effect as hook handles it
  // useEffect(() => {
  //   refreshEmails()
  // }, [i18n.language])

  // Email type stage
  // const permission = usePermissionStore((state) => state.permissions)


  // Removed client-side filtering as it's handled by the server now
  // const filterEmails = ...
  // const filteredInbox = filterEmails(inboxEmails)

  const handleSelectEmail = async (email: Email | null) => {
    setShowCompose(false);
    if (isMobile && email) {
      // save scroll before switching
      if (leftPanelRef.current) {
        leftScrollTopRef.current = leftPanelRef.current.scrollTop;
      }
      setMobileView('detail');
    }

    if (!email) {
        setSelectedEmailId(null);
        setSelectedConnectedEmail(null);
        return;
    }

    // setIsLoadingEmailDetails(true); // Handled by hook
    // setSelectedEmail(null); // Handled by hook
    
    // Set IDs to trigger hook
    setSelectedEmailId(email.id);
    setSelectedConnectedEmail(email.connected_email);

    // Call API logic removed, using hook instead
    /*
    try {
      const threadResponse = await ThreadEmail(
        email.id,
        i18n.language,
        email.connected_email
      );

      setSelectedEmail(threadResponse);
    */

    try {
      // ✅ READ ONLY (no toggle here)

      // ✅ READ ONLY (no toggle here)
      if (!email.is_read) {
        console.log("📩 Marking email as READ (click)", {
          id: email.id,
          from: email.connected_email,
        });

        await markAsReadEmail(email.id, email.connected_email);

        await markAsReadEmail(email.id, email.connected_email);
        
        // Update Query Cache
        // Update BOTH 'All' (undefined) and 'Unread' (0) caches optimistically
        const filtersToUpdate = [undefined, 0];
        
        filtersToUpdate.forEach((filterIsRead) => {
          queryClient.setQueryData<InfiniteData<any>>(
            emailKeys.inbox(activeEmailFromSwitcher ?? undefined, i18n.language, filterIsRead, searchTerm),
            (oldData) => {
              if (!oldData) return oldData;
              return {
                ...oldData,
                pages: oldData.pages.map((page) => ({
                  ...page,
                  data: page.data.map((e: Email) =>
                    e.id === email.id ? { ...e, is_read: true } : e
                  ),
                })),
              };
            }
          );
        });
        
        // Still invalidate to ensure eventual consistency
        queryClient.invalidateQueries({ queryKey: emailKeys.all });
        
        // Invalidate other views (e.g. if we are on Unread, invalidate All, and vice versa)
        queryClient.invalidateQueries({ queryKey: emailKeys.all });
      }
    } catch (err) {
      console.error("Failed to open email:", err);
    } finally {
      // setIsLoadingEmailDetails(false); // Removed
    }
  };

  useEffect(() => {
    setChatsLoading(isWhatsApp ? whatsappLoading : smsLoading);
  }, [isWhatsApp, smsLoading, whatsappLoading, setChatsLoading]);

  const handleToggleRead = async (emailId: number, isRead: boolean) => {
    // ⏳ start loader
    setReadUpdatingIds((prev) => new Set(prev).add(emailId));

    try {
      // Update BOTH 'All' (undefined) and 'Unread' (0) caches optimistically
      const filtersToUpdate = [undefined, 0];

      filtersToUpdate.forEach((filterIsRead) => {
        queryClient.setQueryData<InfiniteData<any>>(
          emailKeys.inbox(activeEmailFromSwitcher ?? undefined, i18n.language, filterIsRead, searchTerm),
          (oldData) => {
            if (!oldData) return oldData;
            return {
              ...oldData,
              pages: oldData.pages.map((page) => ({
                ...page,
                data: page.data.map((e: Email) =>
                  e.id === emailId ? { ...e, is_read: isRead } : e
                ),
              })),
            };
          }
        );
      });
      
      // Invalidate everything to ensure consistency across tabs
      queryClient.invalidateQueries({ queryKey: emailKeys.all });
      
      // Invalidate everything to ensure consistency across tabs
      queryClient.invalidateQueries({ queryKey: emailKeys.all });

      // Optimistic update for Thread View
      if (selectedEmailId === emailId && selectedConnectedEmail) {
         queryClient.setQueryData(
             [...emailKeys.all, "thread", emailId, i18n.language, selectedConnectedEmail],
             (old: any) => old ? ({ ...old, is_read: isRead }) : old
         );
      }

      /* Replaced by Query Cache update
      setSelectedEmail((prev) =>
        prev?.id === emailId ? { ...prev, is_read: isRead } : prev
      );
      */
    } finally {
      // ✅ stop loader
      setReadUpdatingIds((prev) => {
        const next = new Set(prev);
        next.delete(emailId);
        return next;
      });
    }
  };

  const onToggleFavorite = (emailId: number) => {
    // Update Query Cache for favorite
    // Update BOTH 'All' (undefined) and 'Unread' (0) caches optimistically
    const filtersToUpdate = [undefined, 0];

    filtersToUpdate.forEach((filterIsRead) => {
      queryClient.setQueryData<InfiniteData<any>>(
        emailKeys.inbox(activeEmailFromSwitcher ?? undefined, i18n.language, filterIsRead, searchTerm),
        (oldData) => {
          if (!oldData) return oldData;
          return {
            ...oldData,
            pages: oldData.pages.map((page) => ({
              ...page,
              data: page.data.map((e: Email) =>
                e.id === emailId ? { ...e, is_favorite: !e.is_favorite } : e
              ),
            })),
          };
        }
      );
    });

    // also update selected email if open
    if (selectedEmailId === emailId && selectedConnectedEmail) {
         queryClient.setQueryData(
             [...emailKeys.all, "thread", emailId, i18n.language, selectedConnectedEmail],
             (old: any) => old ? ({ ...old, is_favorite: !old.is_favorite }) : old
         );
    }

    /* Replaced by Query Cache update
    setSelectedEmail((prev) =>
      prev?.id === emailId
        ? { ...prev, is_favorite: !prev.is_favorite }
        : prev
    );
    */
  };

  // Auto-refresh every 30 seconds
  useEffect(() => {
    if (activeTab !== 'email') return;

    const interval = setInterval(() => {
      refetchEmails();
    }, 60000);

    return () => clearInterval(interval);
  }, [activeTab, activeEmailFromSwitcher, i18n.language]);

  const { setOpen } = useSidebar()
  const hasAutoCollapsedRef = useRef(false);

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth

      // Open sidebar between 768px and 1200px
      if (width >= 768 && width <= 1200) {
        if (!hasAutoCollapsedRef.current) {
          setOpen(false);
          hasAutoCollapsedRef.current = true;
        }
        setMobileView('list');
        setChatMobileView('list');
      } else {
        // reset when leaving range
        hasAutoCollapsedRef.current = false;
      }
    }

    // Run once on mount
    handleResize()

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize)
  }, [setOpen])

  const handleMobileBack = () => {
    setMobileView('list');

    // restore scroll
    requestAnimationFrame(() => {
      if (leftPanelRef.current) {
        leftPanelRef.current.scrollTop = leftScrollTopRef.current;
      }
    });
  };

  const handleChatMobileBack = () => {
    setChatMobileView('list');

    requestAnimationFrame(() => {
      if (leftChatPanelRef.current) {
        leftChatPanelRef.current.scrollTop =
          leftChatScrollTopRef.current;
      }
    });
  };

  return (
    <>
      <PageHeader>
        <div className='flex items-center gap-3'>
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
              clearSelectedEmail()
            }}
            className='flex flex-1 flex-col h-full'
          >
            {/* Main Tabs Header */}
            <div className='sticky top-0 border-b border-t border-gray-200 bg-white min-h-[calc(100vh-80px)] h-full'>


              {/* Email Tab Content */}
              <TabsContent
                value='email'
                className='m-0 flex flex-1 overflow-hidden h-full w-full'
              >
                <div
                  id="left_side_panel"
                  ref={leftPanelRef}
                  className={`p-3 border-r border-gray-200 w-full lg:w-auto ${
                    isMobile && mobileView === 'detail' ? 'hidden' : 'block'
                  }`}
                >
                {/* <div className='p-3 border-r border-gray-200' id='left_side_panel'> */}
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

                  <div className='flex w-full lg:w-[428px] flex-col bg-white'>
                    {/* Sidebar Content */}
                    {isLoadingConnections ? (
                       <EmailListSkeleton />
                    ) : !hasConnectedAccounts ? (
                      <div className="mt-40">
                        <EmptyCardState
                          title={t("inbox.emails_not_configured") || "Mail Account not Configured"}
                          description={t("inbox.connect_account_desc") || "Please connect your email account to view and send emails."}
                          
                        />
                      </div>
                    ) : (
                      <Tabs
                        defaultValue='inbox'
                        value={emailSubTab}
                        onValueChange={(val) => {
                          setEmailSubTab(val as 'inbox' | 'sent')
                          clearSelectedEmail()
                        }}
                        className='flex h-full flex-col gap-0'
                      >
                        {/* Search + Compose */}
                        <div className='pt-3 flex gap-2'>
                          <div className='flex-1'>
                            <EmailSearch
                              searchTerm={searchTerm}
                              setSearchTerm={setSearchTerm}
                            />
                          </div>
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  onClick={async () => {
                                    setIsManualRefetching(true);
                                    await refetchEmails();
                                    setIsManualRefetching(false);
                                  }}
                                  className='h-[36px] w-[36px] p-2 rounded-md border border-gray-300 hover:bg-gray-100 text-gray-600'
                                >
                                  <RotateCw className={`h-5 w-5 ${isManualRefetching ? 'animate-spin' : ''}`} />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{t("contact.refresh") || "Refresh"}</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                          <div className='lg:hidden'>
                            <Button className='h-[36px] w-[36px]' onClick={() => setLeftShowCompose(prev => !prev)}>
                                <MailPlus className='w-8 h-8 ' />
                            </Button>
                          </div>
                        </div>

                        {/* Email List */}
                        <div className='flex-1 overflow-auto'>
                          {emailSubTab === 'inbox' ? (
                            isInboxLoading && !isFetchingNextPage && inboxEmails.length === 0 ? (
                              <EmailListSkeleton />
                            ) : showLeftCompose ? 
                            <div className='w-full h-full mt-2'>
                              <ComposeEmail onClose={() => setLeftShowCompose(false)} />
                            </div>
                            : (
                              <EmailStatustab
                                emails={inboxEmails} // 👈 Use server items directly
                                selectedEmail={selectedEmail}
                                setSelectedEmail={handleSelectEmail}
                                isFetchingMore={isFetchingNextPage}
                                hasNextPage={hasNextPage}
                                onLoadMore={() => {
                                  if (hasNextPage) fetchNextPage();
                                }}
                                setShowCompose={setShowCompose}
                                onToggleRead={handleToggleRead}
                                onToggleFavorite={onToggleFavorite}
                                
                                readUpdatingIds={readUpdatingIds}
                                hasConnectedAccounts={hasConnectedAccounts}
                                activeTab={emailFilter}
                                onTabChange={(val) => {
                                    setEmailFilter(val as 'all' | 'unread');
                                    clearSelectedEmail();
                                }}
                              />
                            )
                          ) : isSentLoading ? (
                             <EmailListSkeleton />
                          ) : (
                            <SentEmailViewer
                              sentEmails={sentEmailsData || []}
                              setSelectedEmail={(email: Email) =>
                                handleSelectEmail(email)
                              }
                              searchTerm={searchTerm}
                            />
                          )}
                        </div>
                      </Tabs>
                    )}
                  </div>
                </div>
                <div
                  id="right_side_panel"
                  className={`flex flex-1 overflow-hidden ${
                    isMobile && mobileView === 'list' ? 'hidden' : 'flex'
                  }`}
                >
                {/* <div className='flex flex-1 overflow-hidden' id='right_side_panel'> */}
                  {/* Sidebar */}

                  {/* Right Section - Email Content */}
                  <div className='relative flex-1 overflow-y-auto bg-gray-50'>
                    {isInboxLoading && !isFetchingNextPage || isLoadingConnections ? ( // 👈 Check connection loading
                      <EmailViewerSkeleton />
                    ) : showCompose ? (
                      <div className='w-full h-full'>
                        <ComposeEmail onClose={() => setShowCompose(false)} />
                      </div>

                    ) : isLoadingEmailDetails ? (
                      <EmailViewerSkeleton />
                    ) : selectedEmail ? (

                      (() => {
                        const isConnected = connectedAccounts.some(
                          (acc) => acc.connected_account === selectedEmail.connected_email
                        );

                        return (
                          <div className='w-full h-full'>
                            {isMobile && mobileView === 'detail' && (
                              <div className='px-3 py-2'>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={handleMobileBack}
                                  className="px-3 py-2 text-sm text-gray-600 border-b border-gray-200"
                                >
                                  <ArrowLeft className="w-3 h-3" />
                                  {t("calendar.back")}
                                </Button>
                              </div>
                            )}
                            <EmailViewer
                              selectedEmail={selectedEmail}
                              hasConnectedAccount={isConnected} // 👈 Pass connection status
                              onRefresh={() => {
                                fetchContactEmails({ limit: 50, search: "", page: 1 });
                                queryClient.invalidateQueries({ queryKey: emailKeys.all });
                              }}
                              onCompose={() => setShowCompose(true)}
                              onDelete={(id) => {
                                setDeleteEmailId(Number(id));
                                setOpenConfirmDelete(true);
                              }}
    
                              onStar={async (id: any, isStarred) => {
                                 // setIsLoadingEmails(true)
                                await updateEmailLog(id, { is_favorite: isStarred ? 1 : 0 })
                                await fetchContactEmails({ limit: 50, search: "", page: 1 })
                                 // setIsLoadingEmails(false)
                                 refetchEmails()
                              }}
                            />
                            {deleteEmailId !== null && (
                              <ConfirmDeleteMailLog
                                open={openConfirmDelete}
                                setOpen={setOpenConfirmDelete}
                                deleteMailId={deleteEmailId}
                                refreshData={async () => {
                                  await refetchEmails();
                                  setSelectedEmailId(null);
                                  setDeleteEmailId(null);
                                }}
                              />
                            )}
                          </div>
                        );
                      })()
                    ) : (
                      <div className='h-full text-base text-gray-400'>
                        {!hasConnectedAccounts ? (
                           <EmptyCardState
                            imageSrc={EmptyNoEmail}
                            title={t("inbox.emails_not_configured") || "Mail Account not Configured"}
                            description={t("inbox.connect_account_desc") || "Please connect your email account to view and send emails."}
                            primaryButton={{ 
                                label: t('inbox.go_to_integration') || "Go to Integration", 
                                onClick: () => navigate({ to: '/$identifier/integrations', params: { identifier } }) 
                            }}
                          />
                        ) : (
                          <EmptyCardState
                            imageSrc={EmptyNoEmail}
                            title={t("inbox.empty_card_title")}
                            description={t("inbox.empty_card_desc")}
                            primaryButton={{ label: t('common.compose'), onClick: () => setShowCompose(true) }}
                          />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>

              {/* Chat Tab Content */}
              <TabsContent value='chat' className='m-0  h-full flex-1 overflow-hidden'>
                <div className='flex flex-1 overflow-hidden h-full'>
                  {/* Sidebar - Left Content */}
                  {/* <div className='flex w-[482px] flex-col border-r border-gray-200 bg-white' id='left_side_chat_panel'> */}
                  <div
                    id="left_side_chat_panel"
                    ref={leftChatPanelRef}
                    className={`flex w-full lg:w-[482px] flex-col border-r border-gray-200 bg-white ${
                      isMobile && chatMobileView === 'detail' ? 'hidden' : 'flex'
                    }`}
                  >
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
                          className="w-full rounded-md border border-gray-300 px-3 py-2 pr-10 text-sm focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                        />
                        <Search className="absolute right-3 top-1/2 h-5 w-5 text-gray-400 -translate-y-1/2" />
                      </div>
                    </div>
                    <div className='max-h-[calc(100vh-230px)] w-full lg:w-[452px] flex-1 overflow-y-auto'>
                      <div className="sticky top-0 z-10 bg-white px-5 py-3 border-b border-gray-200">
                        <h4 className="text-sm font-funnel text-gray-600">{t("inbox.all_chats")}</h4>
                      </div>
                      {isLoadingChats ? (
                        <ChatListSkeleton />
                      ) : chatDetails.length === 0 ? (
                        <div className="mt-40">
                             <EmptyCardState
                                
                              title={t("inbox.chat_not_configured") || "Chat Account not Configured"}
                              description={t("inbox.connect_chat_desc") || "Please connect your chat account to view and send messages."}
                              
                            />
                        </div>
                      ) : (chatDetails.map((chat: any) => (
                        <div
                          key={chat.id}
                          // onClick={() => setActiveChat(chat)}
                          onClick={() => {
                            if (isMobile) {
                              if (leftChatPanelRef.current) {
                                leftChatScrollTopRef.current =
                                  leftChatPanelRef.current.scrollTop;
                              }
                              setChatMobileView('detail');
                            }
                            setActiveChat(chat);
                          }}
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
                  {/* <div className='flex-col w-full max-h-[calc(100vh-210px)]' id='right_side_chat_panel'> */}
                  <div
                    id="right_side_chat_panel"
                    className={`flex-col w-full max-h-[calc(100vh-100px)] lg:max-h-[calc(100vh-210px)] ${
                      isMobile && chatMobileView === 'list' ? 'hidden' : 'flex'
                    }`}
                  > 
                    {isMobile && chatMobileView === 'detail' && (
                      <div className="px-3 py-2 border-b border-gray-200 bg-white">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleChatMobileBack}
                          className="flex items-center gap-1 text-gray-600"
                        >
                          <ArrowLeft className="h-4 w-4" />
                          {t("calendar.back")}
                        </Button>
                      </div>
                    )}
                    <ChatSection
                      isWhatsApp={isWhatsApp}
                      initialMessages={messageLogsData || []}
                      contactId={contactId}
                      canSendCustomMessage={canSendCustomMessage}
                      contactData={contactData}
                      onFetchMore={handleFetchMoreMessages}
                      hasNextPage={isWhatsApp ? hasNextWhatsapp : hasNextSms}
                      isFetchingNextPage={isWhatsApp ? isFetchingNextWhatsapp : isFetchingNextSms}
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
