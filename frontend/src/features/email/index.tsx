import { FC, useState, useEffect } from "react";
import EmployeesProvider from "../employees/context/employees-context";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EmailSearch from "./EmailSearch";
import EmailStatustab from "./EmailStatustab";
import ComposeEmail from "./ComposeEmail";
import EmailViewer from "./EmailTxtEditort";
import SentEmailViewer from "./sentemailcard";
import { getInboxEmail, sentEmail, markAsReadEmail, markAsUnReadEmail } from "@/api/emailApi";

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

  // Fetch inbox and sent emails
  useEffect(() => {
    let isMounted = true;

    const fetchEmails = async () => {
      try {
        const [inboxData, sentData] = await Promise.all([getInboxEmail(), sentEmail()]);
        if (isMounted) {
          setInboxEmails(inboxData);
          setSentEmails(sentData);
        }
      } catch (err) {
        console.error("Error fetching emails:", err);
      }
    };

    // Initial fetch
    fetchEmails();

    // Poll every 3 seconds
    const intervalId = setInterval(fetchEmails, 3000);

    return () => {
      isMounted = false;
      clearInterval(intervalId); // cleanup
    };
  }, []);

  // Filter emails based on search term
  const filterEmails = (emails: Email[]) =>
    emails.filter(
      (e) =>
        e.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.body.toLowerCase().includes(searchTerm.toLowerCase())
    );

  const filteredInbox = filterEmails(inboxEmails);
  const filteredSent = filterEmails(sentEmails);

  // ✅ Toggle read/unread on email click
  const handleSelectEmail = async (email: any) => {
    setSelectedEmail(email);
    setIsComposing(false);

    try {
      if (!email.is_read) {
        // mark as read
        await markAsReadEmail(email.id);
        setInboxEmails((prev) =>
          prev.map((e) => (e.id === email.id ? { ...e, is_read: true } : e))
        );
      } else {
        // mark as unread
        await markAsUnReadEmail(email.id);
        setInboxEmails((prev) =>
          prev.map((e) => (e.id === email.id ? { ...e, is_read: false } : e))
        );
      }
    } catch (err) {
      console.error("Failed to update read/unread state:", err);
    }
  };

  return (
    <div>
      <EmployeesProvider>
        <div className="text-lg border-b px-3 py-3 bg-white border-l">
          <p className="font-semibold">Email</p>
        </div>
      </EmployeesProvider>

      <div className="flex h-screen bg-gray-100">
        {/* Sidebar */}
        <div className="w-[400px] bg-white flex flex-col">
          <Tabs
            defaultValue="inbox"
            value={activeTab}
            onValueChange={(val) => {
              setActiveTab(val as "inbox" | "sent");
              setSelectedEmail(null);
              setIsComposing(false);
            }}
            className="w-[400px]"
          >
            <TabsList className="w-full bg-white border border-gray-100 rounded-lg p-2 grid grid-cols-2 gap-2">
              <TabsTrigger
                className="w-full text-center px-4 py-2 font-medium text-gray-700 bg-white border-0 rounded-none
                data-[state=active]:text-white 
                data-[state=active]:border-b-[3px] 
                data-[state=active]:border-blue-600 
                data-[state=active]:bg-[var(--crm-btn-color)]"
                value="inbox"
              >
                Inbox
              </TabsTrigger>
              <TabsTrigger
                className="w-full text-center px-4 py-2 font-medium text-gray-700 bg-white border-0 rounded-none
                data-[state=active]:text-white 
                data-[state=active]:border-b-[3px] 
                data-[state=active]:border-blue-600 
                data-[state=active]:bg-[var(--crm-btn-color)]"
                value="sent"
              >
                Sent
              </TabsTrigger>
            </TabsList>

            {/* Inbox */}
            <TabsContent value="inbox">
              <EmailSearch searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
              <div className="p-4">
                <button
                  onClick={() => { setIsComposing(true); setSelectedEmail(null); }}
                  className="w-full bg-[var(--crm-btn-color)] text-white py-2 rounded-lg hover:bg-[var(--crm-btnHover-color)]"
                >
                  <img alt="AddIcon" src="/images/Employee/AddIcon.svg" className="inline-block mr-2" />
                  Compose
                </button>
              </div>
              <EmailStatustab
                emails={filteredInbox}
                selectedEmail={selectedEmail}
                setSelectedEmail={handleSelectEmail}  // 👈 pass click handler
              />
            </TabsContent>

            {/* Sent */}
            <TabsContent value="sent">
              <EmailSearch searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
              <SentEmailViewer
                sentEmails={filteredSent}
                setSentEmails={setSentEmails}
                setSelectedEmail={(email: Email) => { setSelectedEmail(email); setIsComposing(false); }}
                searchTerm={searchTerm}
              />
            </TabsContent>
          </Tabs>
        </div>

        {/* Right Content */}
        <div className="w-full m-[20px]">
          {isComposing ? (
            <ComposeEmail />
          ) : selectedEmail ? (
            <EmailViewer selectedEmail={selectedEmail} />
          ) : (
            <div className="max-w-3xl mx-auto text-gray-500 p-6">
              Select an email to view content
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Email;
