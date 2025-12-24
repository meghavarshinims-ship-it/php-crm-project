import React, { useEffect, useState } from "react";
import { unreadEmail } from "@/api/emailApi";
import { useTranslation } from "react-i18next";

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
  is_favorite: boolean;
  attachments?: Attachment[];
  agent: Agent;
  contact?: Contact;
  inbox_formatted_received_at?: string | null;
  inbox_formatted_sent_at?: string | null;
  profile?:any
};

// ---------------- COMPONENT ----------------
interface unreadReadEmailViewerProps {
  setSelectedEmail: (email: any) => void;
  searchTerm?: string;
}

const UnreadEmailViewer: React.FC<unreadReadEmailViewerProps> = ({
  setSelectedEmail,
  searchTerm = "",
}) => {
  const [unreadEmails, setunreadEmails] = useState<Email[]>([]);
  const [loading, setLoading] = useState(false);
  const { i18n } = useTranslation();

  // Fetch read emails from API
  useEffect(() => {
    let isMounted = true;
    const fetchunReadEmails = async () => {
      setLoading(true);
      try {
        const data = await unreadEmail(i18n.language); // API returns array of emails
        if (isMounted) {
          setunreadEmails(data);
        }
      } catch (err) {
        console.error("Failed to fetch read emails:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchunReadEmails();
    return () => {
      isMounted = false;
    };
  }, [i18n.language]);

  // Convert HTML to plain text
  const getTextFromHtml = (html: string) => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    return doc.body.textContent || "";
  };

  // Filter emails by searchTerm
  const filteredEmails = unreadEmails.filter(
    (unreadEmails) =>
      unreadEmails.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      unreadEmails.to_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      getTextFromHtml(unreadEmails.body).toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <p className="p-4 text-gray-500">Loading emails...</p>;

  return (
    <div className="divide-y rounded-lg overflow-y-auto mr-[10px] ml-10px " style={{ maxHeight: 'calc(100vh - 281px)' }}>
      {filteredEmails.length > 0 ? (
        filteredEmails.map((email) => (
          <div
            key={email.id}
            onClick={() => setSelectedEmail(email)}
            className="p-2 cursor-pointer border border-gray-200 rounded-lg flex flex-col gap-1 hover:bg-gray-50 mb-[8px] last:mb-0 bg-[#F9F9FF]"
          >
            <div className="flex items-center">
              {/* Avatar */}
               <span className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-gray-700 font-semibold overflow-hidden">
                {email.profile ? (
                  <img
                    src={email.profile}
                    alt={email.senderEmail || "avatar"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-sm">
                   {email.contact?.first_name ? email.contact.first_name.charAt(0).toUpperCase() : 'U'}
                  </span>
                )}
              </span>

              {/* Sender */}
              <span className="font-semibold ml-[5px]">{email.to_email || email.senderEmail}</span>
                 <span className={`ml-1 cursor-pointer text-yellow-500`}>{email.is_favorite ? "★" : "☆"}</span>

              {/* Date */}
              <div className="text-xs text-gray-400 ml-auto">
                {email.inbox_formatted_received_at
                  ? email.inbox_formatted_received_at?.split(" ")[1] || ""
                  : email.inbox_formatted_sent_at?.split(" ")[1] || ""}
              </div>
            </div>

            {/* Subject and body */}
            <div className="gap-2 items-center mt-1 px-[15px] overflow-hidden whitespace-nowrap">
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
        <p className="p-4 text-gray-500">No read emails found.</p>
      )}
    </div>
  );
};

export default UnreadEmailViewer;
