import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import EmailCard from "./EmailNotificationCard"
import ReadEmailViewer from "./readEmails"
import UnreadEmailViewer from "./UnreadEmails"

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
  is_read: boolean; // boolean from API
};

interface Props {
  emails: Email[]
  selectedEmail: Email | null
 setSelectedEmail: (email: Email | null) => void; 
}

export default function EmailStatustab({ emails, selectedEmail, setSelectedEmail }: Props) {
  return (
    <Tabs 
      defaultValue="all" 
      className="w-full"
      onValueChange={() => setSelectedEmail(null)}   // 🔹 clear selected email on tab change
    >
      <TabsList className="border-b border-gray-200 bg-[#F9F9FF] grid grid-cols-3 w-full">
        {["all", "read", "unread"].map((tab) => (
          <TabsTrigger
            key={tab}
            value={tab}
            className="w-full text-center px-4 py-2 font-medium text-gray-700 bg-white border-0 rounded-none
              data-[state=active]:text-blue-600 
              data-[state=active]:border-b-[3px] 
              data-[state=active]:border-blue-600 
              data-[state=active]:bg-[#F9F9FF]"
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </TabsTrigger>
        ))}
      </TabsList>

      <TabsContent value="all">
        <div className="overflow-y-auto" style={{ maxHeight: 'calc(100vh - 280px)' }}>
          {emails.map((email) => (
            <EmailCard
              key={email.id}
              email={email}
              selectedEmail={selectedEmail}
              setSelectedEmail={setSelectedEmail}
            />
          ))}
        </div>
      </TabsContent>

      <TabsContent value="read">
        <ReadEmailViewer setSelectedEmail={setSelectedEmail} />
      </TabsContent>

      <TabsContent value="unread">
        <UnreadEmailViewer setSelectedEmail={setSelectedEmail} />
      </TabsContent>
    </Tabs>
  )
}
