import { FC, useState, useEffect } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EmailSearch from "./EmailSearch";
import EmailStatustab from "./EmailStatustab";
import ComposeEmail from "./ComposeEmail";
import EmailViewer from "./EmailTxtEditort";
import SentEmailViewer from "./sentemailcard";
import {
  getInboxEmail,
  sentEmail,
  markAsReadEmail,
  markAsUnReadEmail,
} from "@/api/emailApi";
import { PageHeader } from "@/components/ui/page-header";
import { Main } from "@/components/layout/main";
import { usePermissionStore } from "@/stores/permissionStore";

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
};

const Email: FC = () => {
  const [inboxEmails, setInboxEmails] = useState<Email[]>([]);
  const [sentEmails, setSentEmails] = useState<Email[]>([]);
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isComposing, setIsComposing] = useState(false);
  const [activeTab, setActiveTab] = useState<"inbox" | "sent">("inbox");

  useEffect(() => {
    let isMounted = true;

    const fetchEmails = async () => {
      try {
        const [inboxData, sentData] = await Promise.all([
          getInboxEmail(),
          sentEmail(),
        ]);
        if (isMounted) {
          setInboxEmails(inboxData);
          setSentEmails(sentData);
        }
      } catch (err) {
        console.error("Error fetching emails:", err);
      }
    };

    fetchEmails();
    const intervalId = setInterval(fetchEmails, 3000);
    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, []);

  const filterEmails = (emails: Email[]) =>
    emails.filter(
      (e) =>
        e.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.body.toLowerCase().includes(searchTerm.toLowerCase())
    );

  const filteredInbox = filterEmails(inboxEmails);
  const filteredSent = filterEmails(sentEmails);

  const handleSelectEmail = async (email: any) => {
    setSelectedEmail(email);
    setIsComposing(false);
    try {
      if (!email.is_read) {
        await markAsReadEmail(email.id);
        setInboxEmails((prev) =>
          prev.map((e) => (e.id === email.id ? { ...e, is_read: true } : e))
        );
      } else {
        await markAsUnReadEmail(email.id);
        setInboxEmails((prev) =>
          prev.map((e) => (e.id === email.id ? { ...e, is_read: false } : e))
        );
      }
    } catch (err) {
      console.error("Failed to update read/unread state:", err);
    }
  };
const permission = usePermissionStore((state) => state.permissions);
  return (
    <>
      <PageHeader>Email</PageHeader>
      <Main className="bg-white">
        <div className="flex flex-col h-screen bg-gray-50">
          {/* Main Layout */}
          <div className="flex flex-1 overflow-hidden">
            {/* Sidebar */}
            <div className="w-[428px] bg-white border-r border-gray-200 flex flex-col">
              <Tabs
                defaultValue="inbox"
                value={activeTab}
                onValueChange={(val) => {
                  setActiveTab(val as "inbox" | "sent");
                  setSelectedEmail(null);
                  setIsComposing(false);
                }}
                className="flex flex-col h-full"
              >
                {/* Tabs Header */}
                <div className="sticky top-0 z-20 bg-white border-b border-gray-200 px-4 pt-4 pb-2">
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
                </div>

                {/* Search + Compose */}

              {permission.includes('email.add') && 
                <div className="px-4 pt-3">
                  <EmailSearch
                    searchTerm={searchTerm}
                    setSearchTerm={setSearchTerm}
                  />
                  <button
                    onClick={() => {
                      setIsComposing(true);
                      setSelectedEmail(null);
                    }}
                    className="w-full mt-4 bg-[var(--crm-btn-color)] text-white py-2 rounded-lg hover:bg-[var(--crm-btnHover-color)] flex items-center justify-center"
                  >
                    <img
                      alt="AddIcon"
                      src="/images/Employee/AddIcon.svg"
                      className="w-5 h-5 mr-2"
                    />
                    Compose
                  </button>
                </div>
}




                {/* Email List */}
                <div className="flex-1 mt-3">
                  {activeTab === "inbox" ? (
                    <EmailStatustab
                      emails={filteredInbox}
                      selectedEmail={selectedEmail}
                      setSelectedEmail={handleSelectEmail}
                    />
                  ) : (
                    <SentEmailViewer
                      sentEmails={filteredSent}
                      setSentEmails={setSentEmails}
                      setSelectedEmail={(email: Email) => {
                        setSelectedEmail(email);
                        setIsComposing(false);
                      }}
                      searchTerm={searchTerm}
                    />
                  )}
                </div>
              </Tabs>
            </div>

            {/* Right Section */}
            <div className="flex-1 bg-gray-50 p-6 overflow-y-auto">
              {isComposing ? (
                <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-md p-6">
                  <ComposeEmail onClose={() => setIsComposing(false)} />
                </div>
              ) : selectedEmail ? (
                <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-md p-6">
                  <EmailViewer selectedEmail={selectedEmail} />
                </div>
              ) : (
                <div className="flex items-center justify-center h-full text-gray-400 text-base">
                  Select an email to view its content
                </div>
              )}
            </div>
          </div>
        </div>
      </Main>
    </>
  );
};

export default Email;
