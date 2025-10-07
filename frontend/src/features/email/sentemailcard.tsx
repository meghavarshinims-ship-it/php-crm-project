import React from "react";

// ---------------- TYPES ----------------
export type Attachment = {
  name: string;
  size: string;
  url?: string;
};

export type Agent = {
  id: number;
  username: string;
  first_name: string;
  last_name?: string | null;
  work_email: string;
  personal_email?: string | null;
  mobile_no?: string | null;
  work_phone_no?: string | null;
  country_id?: number | null;
  state_id?: number | null;
  city_id?: number | null;
  address?: string | null;
  employee_id: string;
  profile_picture?: string | null;
  date_of_birth?: string | null;
  job_title?: string | null;
  role_id?: number | null;
  is_active: boolean;
  to_email: string | null;
};

export type Contact = {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  profile?: string | null;
};

export type Email = {
  id: number;
  subject: string;
  senderEmail: string;
  senderAvatar: string;
  to_email: string;
  time: string;
  body: string;
  status: "read" | "unread";
  is_favorite: boolean;
  attachments?: Attachment[];
  agent: Agent;
  contact?: Contact;
  inbox_formatted_sent_at?:any
};

// ---------------- COMPONENT ----------------
interface SentEmailViewerProps {
  sentEmails: any[];
  setSentEmails?: any;
  setSelectedEmail: (email: any) => void;
  searchTerm?: string;
}

const SentEmailViewer: React.FC<SentEmailViewerProps> = ({
  sentEmails,
  setSelectedEmail,
  searchTerm = "",
}) => {
  // Convert HTML to plain text
  const getTextFromHtml = (html: string) => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    return doc.body.textContent || "";
  };

  // Filter emails
  const filteredEmails = sentEmails.filter(
    (email) =>
      email.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      email.to_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      getTextFromHtml(email.body).toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="divide-y border border-gray-100 rounded-lg overflow-hidden">
      {filteredEmails.length > 0 ? (
        filteredEmails.map((email) => (
          <div
            key={email.id}
            onClick={() => setSelectedEmail(email)}
            className={`p-2 cursor-pointer border border-gray-200 rounded-lg
              flex flex-col gap-1
              hover:bg-gray-50
              mb-[2px] last:mb-0
            `}
          >
            <div className="flex items-center">
              {/* Avatar */}
              <span className="w-[22px] h-[22px] rounded-full border-[0.75px] border-gray-500 overflow-hidden mr-2 inline-block">
                <img
                  src={email.contact?.profile || email.senderAvatar}
                  alt={email.contact?.first_name || email.senderEmail}
                  className="w-full h-full object-cover"
                />
              </span>

              {/* Sender name and starred */}
               <span className="font-semibold">{email.to_email || email.senderEmail}</span>
                 <span className={`ml-1 cursor-pointer text-yellow-500`}>{email.is_favorite ? "★" : "☆"}</span>

              {/* Time */}
              <div className="text-xs text-gray-400 ml-auto">{email.inbox_formatted_sent_at.split(" ")[1]}</div>
            </div>

            {/* Subject and body snippet */}
            <div className="gap-2 items-center mt-1 px-[35px] overflow-hidden whitespace-nowrap">
              <h3 className="font-semibold text-gray-900 truncate">{email.subject}</h3>
              <ul className="list-none list-inside text-sm text-gray-600">
                {getTextFromHtml(email.body)
                  .split("\n")
                  .map((line) => line.trim())
                  .filter((line) => line.length > 0)
                  .map((line, idx) => (
                    <li key={idx}>{line}</li>
                  ))}
              </ul>
            </div>
          </div>
        ))
      ) : (
        <p className="p-4 text-gray-500">No sent emails found.</p>
      )}
    </div>
  );
};

export default SentEmailViewer;
