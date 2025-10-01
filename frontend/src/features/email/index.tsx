import { FC, useState, useEffect } from "react";
import EmployeesProvider from "../employees/context/employees-context";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EmailSearch from "./EmailSearch";
import EmailStatustab from "./EmailStatustab";
import ComposeEmail from "./ComposeEmail";
import EmailViewer from "./EmailTxtEditort";
import { getInboxEmail, sentEmail } from "@/api/emailApi";

// Import API functions
// import { getInboxEmail, sentEmail } from ";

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
  status: "read" | "unread";
};

const Email: FC = () => {
  const [inboxEmails, setInboxEmails] = useState<Email[]>([]);
  const [sentEmails, setSentEmails] = useState<Email[]>([]);
  const [selectedEmail, setSelectedEmail] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isComposing, setIsComposing] = useState(false);
  const [loading, setLoading] = useState({ inbox: false, sent: false });
  const [error, setError] = useState<{ inbox?: string; sent?: string }>({});

  // Fetch inbox emails
  useEffect(() => {
    let isMounted = true; // ✅ prevent state update after unmount
    const fetchInbox = async () => {
      // setLoading((prev) => ({ ...prev, inbox: true }));
      try {
        const data = await getInboxEmail();
          console.log("dnhdskbfjds", data)

        if (isMounted) {
          setInboxEmails(data);
          if (data.length > 0 && !selectedEmail) {
            setSelectedEmail(data[0]);
          }
        }
      } catch (err) {
        setError((prev) => ({ ...prev, inbox: "Failed to load inbox" }));
        console.error("Inbox fetch error:", err);
      } finally {
        if (isMounted) {
          // setLoading((prev) => ({ ...prev, inbox: false }));
        }
      }
    };
    fetchInbox();

    return () => {
      isMounted = false; // ✅ cleanup
    };
  }, [selectedEmail]);

  // Fetch sent emails
  useEffect(() => {
    let isMounted = true;
    const fetchSent = async () => {
      setLoading((prev) => ({ ...prev, sent: true }));
      try {
        const data = await sentEmail();
        if (isMounted) setSentEmails(data);
      } catch (err) {
        setError((prev) => ({ ...prev, sent: "Failed to load sent emails" }));
        console.error("Sent fetch error:", err);
      } finally {
        if (isMounted) {
          setLoading((prev) => ({ ...prev, sent: false }));
        }
      }
    };
    fetchSent();

    return () => {
      isMounted = false;
    };
  }, []);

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
          <Tabs defaultValue="inbox" className="w-[400px]">
            <TabsList className="w-full bg-white border border-gray-100 rounded-lg p-2 grid grid-cols-2 gap-2">
              <TabsTrigger value="inbox">Inbox</TabsTrigger>
              <TabsTrigger value="sent">Sent</TabsTrigger>
            </TabsList>

            {/* Inbox */}
            <TabsContent value="inbox">
              <EmailSearch searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
              {loading.inbox ? (
                <p className="p-4 text-gray-500">Loading inbox...</p>
              ) : error.inbox ? (
                <p className="p-4 text-red-500">{error.inbox}</p>
              ) : (
                <>
                  <div className="p-4">
                    <button
                      onClick={() => {
                        setIsComposing(true);
                        setSelectedEmail(null);
                      }}
                      className="w-full bg-[var(--crm-btn-color)] text-white py-2 rounded-lg hover:bg-[var(--crm-btnHover-color)]"
                    >
                      <img
                        alt="AddIcon"
                        src="/images/Employee/AddIcon.svg"
                        className="inline-block mr-2"
                      />
                      Compose
                    </button>
                  </div>
                  <EmailStatustab
                    emails={inboxEmails}
                    selectedEmail={selectedEmail}
                    setSelectedEmail={(email) => {
                      setSelectedEmail(email);
                      setIsComposing(false);
                    }}
                  />
                </>
              )}
            </TabsContent>

            {/* Sent */}
            <TabsContent value="sent">
              <EmailSearch searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
              {loading.sent ? (
                <p className="p-4 text-gray-500">Loading sent emails...</p>
              ) : error.sent ? (
                <p className="p-4 text-red-500">{error.sent}</p>
              ) : (
                <EmailStatustab
                  emails={sentEmails}
                  selectedEmail={selectedEmail}
                  setSelectedEmail={(email) => {
                    setSelectedEmail(email);
                    setIsComposing(false);
                  }}
                />
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* Right side content */}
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
