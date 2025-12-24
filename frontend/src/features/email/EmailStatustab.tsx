import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EmailCard from "./EmailNotificationCard";
import { Mail, MailOpen } from "lucide-react";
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
}
export default function EmailStatustab({
  emails,
  selectedEmail,
  setSelectedEmail,
  onLoadMore,
  isFetchingMore,
  onToggleRead,
  readUpdatingIds,
  onToggleFavorite
  // setShowCompose, // 👈 add this
}: Props) {
  const unreadEmails = emails.filter((email) => !email.is_read);
  const { t } = useTranslation();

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
        defaultValue="all"
        className="w-full"
        onValueChange={() => setSelectedEmail(null)} // clear selected email when switching tabs
      >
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
            {emails.length === 0 && (
              <div className="mt-40">   {/* 20px = 1.25rem (approx) */}
                <EmptyCardState
                  // imageSrc={EmptyNoEmail}
                  title={t("inbox.inbox_title")}
                  description={t("inbox.inbox_desc")}
                />
              </div>
            )}
          </div>
        </TabsContent>

        {/* Unread Emails */}

        <TabsContent value="unread">
          <div
            className="overflow-y-auto"
            style={{ maxHeight: "calc(100vh - 281px)" }}
          >
            {unreadEmails.length > 0 ? (
              unreadEmails.map((email) => (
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
              ))
            ) : (
              !isFetchingMore && (
                <div className="mt-40">
                  <EmptyCardState
                    title={t("inbox.inbox_title")}
                    description={t("inbox.inbox_desc")}
                  />
                </div>
              )
            )}

            {/* 🔄 Skeletons while fetching more inbox emails */}
            {isFetchingMore &&
              Array.from({ length: 1 }).map((_, idx) => (
                <EmailRowSkeleton key={`unread-skeleton-${idx}`} />
              ))}
          </div>
        </TabsContent>

      </Tabs>
    </div>
  );
}
