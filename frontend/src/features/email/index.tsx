import { FC, useState, useEffect } from 'react';
import EmployeesProvider from '../employees/context/employees-context';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EmailSearch from './EmailSearch';
import EmailStatustab from './EmailStatustab';
import ComposeEmail from './ComposeEmail';
import EmailViewer from './EmailTxtEditort';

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

const sampleEmails: Email[] = [
  {
    id: 3,
    sender: "Test new",
    senderEmail: "firstemployee121@gmail.com",
    recipientName: "vijay kumar",
    subject: "Re: Test email",
    body: `This is testing email...`,
    time: "September 19, 2025",
    attachments: [],
    senderAvatar: "https://randomuser.me/api/portraits/men/32.jpg",
    status: "unread",
  },
  {
    id: 4,
    sender: "Alice Smith",
    senderEmail: "alice@company.com",
    recipientName: "John Doe",
    subject: "Project Kickoff Meeting",
    body: `Hi John, ...`,
    time: "September 28, 2025",
    attachments: [],
    senderAvatar: "https://randomuser.me/api/portraits/women/45.jpg",
    status: "read",
    starred: true,
  },
  {
    id: 5,
    sender: "Bob Johnson",
    senderEmail: "bob@company.com",
    recipientName: "Emma Watson",
    subject: "Invoice for August",
    body: `Hello Emma, ...`,
    time: "September 29, 2025",
    attachments: [{ name: "Invoice_August.pdf", size: "2MB" }],
    senderAvatar: "https://randomuser.me/api/portraits/men/23.jpg",
    status: "read",
  },
  {
    id: 6,
    sender: "Carol Lee",
    senderEmail: "carol@company.com",
    recipientName: "Michael Scott",
    subject: "Performance Review",
    body: `Dear Michael, ...`,
    time: "September 30, 2025",
    attachments: [],
    senderAvatar: "https://randomuser.me/api/portraits/women/12.jpg",
    status: "unread",
  },
];

const Email: FC = () => {
  const [emails] = useState<Email[]>(sampleEmails);
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isComposing, setIsComposing] = useState(false);

  useEffect(() => {
    if (emails.length > 0 && !selectedEmail) {
      setSelectedEmail(emails[0]);
    }
  }, [emails, selectedEmail]);

  return (
    <div>
      <EmployeesProvider>
        <div className='text-lg border-b px-3 py-3 bg-white border-l'>
          <p className='font-semibold'>Email</p>
        </div>
      </EmployeesProvider>

      <div className="flex h-screen bg-gray-100">
        {/* Sidebar */}
        <div className="w-[400px] bg-white flex flex-col">
          <Tabs defaultValue="account" className="w-[400px]">
            <TabsList className="w-full bg-white border border-gray-100 rounded-lg p-2 grid grid-cols-2 gap-2">
              <TabsTrigger
                value="account"
                className="w-[full] px-4 py-[7px] text-sm font-medium rounded-md border flex items-center justify-center transition-all 
              data-[state=active]:bg-[var(--crm-btn-color)] 
              data-[state=active]:text-white 
              data-[state=active]:border-[#D3D6FB]"
              >
                Inbox
              </TabsTrigger>
              <TabsTrigger
                value="password"
                className="w-[full] px-4 py-[7px] text-sm font-medium rounded-md border flex items-center justify-center transition-all 
              data-[state=active]:bg-[var(--crm-btn-color)] 
              data-[state=active]:text-white 
              data-[state=active]:border-[#D3D6FB]"
              >
                Sent
              </TabsTrigger>
            </TabsList>

            <TabsContent value="account">
              <EmailSearch searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
              <div className="p-4">
                <button
                  onClick={() => {
                    setIsComposing(true);
                    setSelectedEmail(null); // hide email when composing
                  }}
                  className="w-full bg-[var(--crm-btn-color)] text-white py-2 rounded-lg hover:bg-[var(--crm-btnHover-color)]"
                >
                  <img alt="AddIcon" src="/images/Employee/AddIcon.svg" className="inline-block mr-2" />
                  Compose
                </button>
              </div>
              <EmailStatustab
                emails={emails}
                selectedEmail={selectedEmail}
                setSelectedEmail={(email) => {
                  setSelectedEmail(email);
                  setIsComposing(false); // close compose when selecting email
                }}
              />
            </TabsContent>

            <TabsContent value="password">
              <EmailSearch searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
              <EmailStatustab
                emails={emails}
                selectedEmail={selectedEmail}
                setSelectedEmail={(email) => {
                  setSelectedEmail(email);
                  setIsComposing(false);
                }}
              />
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
