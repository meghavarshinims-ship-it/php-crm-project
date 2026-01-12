import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EmailCard from "./EmailNotificationCard";
import { Mail, MailOpen } from "lucide-react";
import { useNavigate, useParams } from "@tanstack/react-router";
import { EmptyCardState } from "../contacts/components/EmptyCard/EmptyState";
import { useTranslation } from "react-i18next"
import { useRef } from "react";
import EmailRowSkeleton from "./EmailRowSkeleton";

// import EmptyNoEmail from "@/assets/Contact/1email.png"

type Email = {
  id: number;
  sender: string;
  senderEmail: string;
  recipientName: string;
  subject: string;
  body: string;
  time: string;
  attachments?: { name: string; size: string }[];
  senderAvatar: string;
  starred?: boolean;
  is_read: boolean;
  is_favorite: boolean;
  connected_email: string;
};

interface Props {
  emails: Email[];
  selectedEmail: Email | null;
  setSelectedEmail: (email: Email | null) => void;
  setShowCompose: (show: boolean) => void; // 👈 add this
  onLoadMore?: () => void;
  isFetchingMore?: boolean;
  onToggleRead: (emailId: number, isRead: boolean) => void;
  onToggleFavorite: (emailId: number) => void;
  readUpdatingIds: Set<number>;
  hasConnectedAccounts?: boolean;
  hasNextPage?: boolean;
  activeTab?: string;
  onTabChange?: (val: string) => void;
}
export default function EmailStatustab({
  emails,
  selectedEmail,
  setSelectedEmail,
  onLoadMore,
  isFetchingMore,
  onToggleRead,
  readUpdatingIds,
  onToggleFavorite,
  hasConnectedAccounts = true,
  hasNextPage,
  activeTab = 'all',
  onTabChange,
}: Props) {
  // const unreadEmails = emails.filter((email) => !email.is_read); // Removed client-side filter
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { identifier } = useParams({ strict: false }) as { identifier: string };


  const listRef = useRef<HTMLDivElement>(null);

  const handleScroll = () => {
    const el = listRef.current;
    if (!el) return;

    const nearBottom =
      el.scrollTop + el.clientHeight >= el.scrollHeight - 100;

    if (nearBottom) {
      onLoadMore?.();
    }
  };

  return (
    <div className="relative w-full">
      {/* 📌 Tabs Layout */}
      <Tabs
        value={activeTab} // Controlled
        className="w-full"
        onValueChange={(val) => {
            onTabChange?.(val);
            // setSelectedEmail(null); // Handled in parent
        }} 
      >
        {hasConnectedAccounts && (
        <TabsList className="border-b rounded-none border-[#E2E2E2] py-0 px-3 bg-white grid grid-cols-2 w-full">
          <TabsTrigger
            value="all"
            className="w-full text-center px-4 py-4 font-medium !shadow-none text-gray-700 bg-white border-0 rounded-none
              data-[state=active]:text-blue-600 
              data-[state=active]:border-b-[3px] 
              data-[state=active]:border-blue-600 
              data-[state=active]:bg-[#fff]"
          >
            <Mail className="w-4 h-4" />{t("inbox.all")}
          </TabsTrigger>

          <TabsTrigger
            value="unread"
            className="w-full text-center px-4 py-4 font-medium text-gray-700 bg-white border-0 rounded-none
              data-[state=active]:text-blue-600 
              data-[state=active]:border-b-[3px] 
              data-[state=active]:border-blue-600 
              data-[state=active]:bg-[#F9F9FF]"
          >
            <MailOpen className="w-4 h-4" />{t("inbox.unread")}
          </TabsTrigger>

          {/* 📝 Compose button (not a tab anymore) */}
          {/* <button
            type="button"
            onClick={() => setShowCompose(true)}
            className="ml-2 w-full mt-0 py-2 rounded-md font-medium flex items-center justify-center gap-2
                    border border-blue-500 text-blue-600 bg-transparent
                    hover:bg-blue-50 active:bg-blue-100
                    focus:ring-2 focus:ring-blue-300 focus:outline-none"
          >
            <div className="relative">
              <Mail className="w-5 h-5" />
              <Plus className="w-3 h-3 absolute -top-1 -right-1 bg-white rounded-full" />
            </div>
            <span>{t("inbox.compose")}</span>
          </button> */}
        </TabsList>
        )}

        {/* All Emails */}
        <TabsContent value="all">
          <div
            className="overflow-y-auto"
            ref={listRef}
            onScroll={handleScroll}
            style={{ maxHeight: "calc(100vh - 281px)" }}
          >
            {emails.length > 0 && emails.map((email) => (
              <EmailCard
                className="fade-in"
                key={email.id}
                email={email}
                selectedEmail={selectedEmail}
                setSelectedEmail={setSelectedEmail}
                onToggleRead={onToggleRead}
                onToggleFavorite={onToggleFavorite}
                isUpdating={readUpdatingIds.has(email.id)}
              />
            ))}
            {isFetchingMore &&
              Array.from({ length: 1 }).map((_, idx) => (
                <EmailRowSkeleton key={`skeleton-${idx}`} />
              ))}
            
            {/* Fallback Load More Button */}
            {!isFetchingMore && hasNextPage && (
             <div className="w-full text-center py-4">
               <button 
                 onClick={() => onLoadMore?.()}
                 className="text-sm text-blue-600 hover:underline cursor-pointer"
               >
                 {t("common.load_more") || "Load More"}
               </button>
             </div>
            )}

            {emails.length === 0 && (
              <div className="mt-40">   {/* 20px = 1.25rem (approx) */}
                {!hasConnectedAccounts ? (
                   <EmptyCardState
                    title={t("inbox.emails_not_configured") || "Mail Account not Configured"}
                    description={t("inbox.connect_account_desc") || "Please connect your email account to view and send emails."}
                    primaryButton={{ 
                        label: t('inbox.go_to_integration') || "Go to Integration", 
                        onClick: () => navigate({ to: '/$identifier/integrations', params: { identifier } }) 
                    }}
                  />
                ) : (
                  <EmptyCardState
                    // imageSrc={EmptyNoEmail}
                    title={t("inbox.inbox_title")}
                    description={t("inbox.inbox_desc")}
                  />
                )}
              </div>
            )}
          </div>
        </TabsContent>

        {/* Unread Emails */}

        <TabsContent value="unread">
          <div
            className="overflow-y-auto"
            ref={listRef}
            onScroll={handleScroll}
            style={{ maxHeight: "calc(100vh - 281px)" }}
          >
            {/* Render 'emails' because it IS the unread list when this tab is active */}
            {emails.length > 0 && emails.map((email) => (
                <EmailCard
                  className="fade-in"
                  key={email.id}
                  email={email}
                  selectedEmail={selectedEmail}
                  setSelectedEmail={setSelectedEmail}
                  onToggleRead={onToggleRead}
                  onToggleFavorite={onToggleFavorite}
                  isUpdating={readUpdatingIds.has(email.id)}
                />
              ))}
            
            {isFetchingMore &&
              Array.from({ length: 1 }).map((_, idx) => (
                <EmailRowSkeleton key={`unread-skeleton-${idx}`} />
              ))}
             
             {/* Fallback Load More Button */}
            {!isFetchingMore && hasNextPage && (
             <div className="w-full text-center py-4">
               <button 
                 onClick={() => onLoadMore?.()}
                 className="text-sm text-blue-600 hover:underline cursor-pointer"
               >
                 {t("common.load_more") || "Load More"}
               </button>
             </div>
            )}

             {emails.length === 0 && !isFetchingMore && (
                <div className="mt-40">
                  {!hasConnectedAccounts ? (
                     <EmptyCardState
                        title={t("inbox.emails_not_configured") || "Mail Account not Configured"}
                        description={t("inbox.connect_account_desc") || "Please connect your email account to view and send emails."}
                        primaryButton={{ 
                            label: t('inbox.go_to_integration') || "Go to Integration", 
                            onClick: () => navigate({ to: '/$identifier/integrations', params: { identifier } }) 
                        }}
                      />
                  ) : (
                    <EmptyCardState
                      title={t("contact.details.email_tab.no_unread")}
                      description={t("contact.details.email_tab.no_inbox_description")}
                    />
                  )}
                </div>
            )}
          </div>
        </TabsContent>

      </Tabs>
    </div>
  );
}
