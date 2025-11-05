import {  useState, useEffect} from "react";
import { AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Avatar } from "@radix-ui/react-avatar";
import React from "react";

export type Attachment = {
  name: string;
  size: string;
  url?: string;
};
import {
  Card,

} from '@/components/ui/card'

import {
  aiSummary,
} from "@/api/aiAssistance";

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
  gender: string;
  nick_name?: string | null;
  email: string;
  phone_no: string;
  home_phone_no?: string | null;
  address: string;
  office_no?: string | null;
  city_id?: number | null;
  country_id: number;
  state_id: number;
  timezone_id?: number | null;
  zip_code: string;
  price_range_id?: number | null;
  financial_fit: number;
  profile?: any;
  status?: string | null;
  sell_through: number;
  lease_through: number;
  description?: string | null;
  home_type?: string | null;
  social_reference_id?: string | null;
  project_deadline?: string | null;
  bedrooms?: number | null;
  job_title?: string | null;
  facebook_url?: string | null;
  instagram_url?: string | null;
  linkedin_url?: string | null;
  estimated_move_in?: string | null;
  additional_information?: string | null;
  no_of_people?: number | null;
  business_email?: string | null;
  is_email_subscribed: number;
  is_message_subscribed: number;
  business_name?: string | null;
  first_contact_date?: string | null;
  second_contact_date?: string | null;
  currently_renting?: string | null;
  no_of_children?: number | null;
  documents: any[];
  pipline_id?: number | null;
  dnd_whatsapp: number;
  dnd_sms: number;
  dnd_call: number;
  dnd_mail: number;
  priority: string;
  agent_id: number;
  agent_assign_date: string;
  home_budget?: string | null;
  intend_to_buy?: string | null;
  employer_name?: string | null;
  owner_id: number;
  special_instruction?: string | null;
  created_at: string;
  updated_at: string;
  formatted_agent_assign_date: string;
  formatted_created_at: string;
  formatted_updated_at: string;
  phone_number_country_code: string;
  home_phone_number_country_code?: string | null;
  is_email_verified: number;
  is_business_email_verified: number;
  source?: string | null;
  source_detail?: string | null;
}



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
  contact?: Contact; // can type more strictly if needed
  replies?: any[];
};

interface EmailViewerProps {
  selectedEmail: any; // 👈 single email, not array
}
const fallBackColorClasses = [
  'bg-[#F5F8FF] text-[var(--crm-btn-color)]',
  'bg-[#FAFAFF] text-[#5925DC]',
  'bg-[#FFFAF5] text-[#C4320A]',
]

const EmailViewer: React.FC<EmailViewerProps> = ({ selectedEmail }) => {

const [AISummary, setAISummary] = useState("Analyzing conversation...")
const [showSummary, setShowSummary] = useState(true);
const [showDraft, setShowDraft] = useState(false);
// const [subject, setSubject] = useState("");
// const [body, setBody] = useState("");
// const [to_recipient, setTo_recipient] = useState("");
// const [score, setScore] = useState(0);
// const [color, setColor] = useState("#2563eb");

// const MailDraftText = ``;

const [AIDraftText, setAIDraftText] = useState("");
// const [email_count, setEmail_count] = useState(0);

// const getHealthColor = (scoreValue: number) => {
//   if (scoreValue >= 9 && scoreValue <= 10) return "#d8fde6ff";  
//   if (scoreValue >= 7 && scoreValue <= 8)  return "#fbffc0ff"; 
//   if (scoreValue >= 4 && scoreValue <= 6)  return "#ffeee5ff";  
//   return "#ffd7d7ff";                                 
// };
useEffect(() => {
  if (!selectedEmail?.id) return 

  // let intervalId: NodeJS.Timeout | null = null
  let isMounted = true 

  const fetchSummary = async () => {
    try {
      const summary = await aiSummary({
        email_log_id: selectedEmail.id,
        user_id: 0, 
      })

      if (!isMounted) return 

    if (summary.error) {
      setAISummary("Analyzing conversation...");
    } else {
      // AI summary text
      setAISummary(summary.executive_summary || "No summary available");

      // Health scoring
      // const s = summary.health_score || 0;
      // setScore(s);
      // setColor(getHealthColor(s));

      // Reply details
      // const recipient = summary.to_recipient || "Unknown recipient";
      // const subject = summary.subject || "No subject";
      const body = summary.body || "No reply body generated";

      // setSubject(subject);
      // setBody(body);

      // Draft email preview
      setAIDraftText(body);
    }


    } catch (err) {
      if (isMounted) {
        console.error("Error fetching summary:", err)
        setAISummary("Analyzing conversation...")
        // const s = 1;
        // setScore(s);
        // setColor(getHealthColor(s));
      }
    }
  }

 
  fetchSummary()


  // intervalId = setInterval(fetchSummary, 3000)

  // ✅ Cleanup
  return () => {
    // isMounted = false
    // setAISummary("Analyzing conversation...")
    // if (intervalId) clearInterval(intervalId)
  }
}, [selectedEmail])


const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(AIDraftText || "");
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md border h-full border-gray-200">
      {/* Subject */}
     

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "10px",
        }}
      >
        <h1
          style={{
            fontSize: "18px",
            fontWeight: "600",
            color: "#111827",
            margin: 0,
          }}
        >
          {selectedEmail.subject}
        </h1>

        {/* Toggle Button */}
        <button
          onClick={() => setShowSummary(!showSummary)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            backgroundColor: showSummary ? "#e5e7eb" : "#444ce7" ,
            color: showSummary ? "#374151" : "#ffffff" ,
            border: "none",
            borderRadius: "6px",
            padding: "6px 12px",
            fontSize: "13px",
            fontWeight: "500",
            cursor: "pointer",
            transition: "all 0.2s ease-in-out",
          }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
          >
            <path
              d="M12 2L13.5 8.5L20 10L13.5 11.5L12 18L10.5 11.5L4 10L10.5 8.5L12 2Z"
              fill={showSummary ? "#2563eb" : "#ffffff"  }
              opacity="0.9"
            />
            <path
              d="M6 14L6.75 17L10 18L6.75 19L6 22L5.25 19L2 18L5.25 17L6 14Z"
              fill={showSummary ?  "#3b82f6" : "#dbeafe"}
            />
          </svg>
          AI Assistant
        </button>
      </div>

      {showSummary && (
  <Card
    style={{
      backgroundColor: "#f9fafb",
      borderRadius: "10px",
      padding: "14px 16px",
      boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
      border: "1px solid #e5e7eb",
      marginBottom: "12px",
    }}
  >
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "6px",
        marginBottom: "8px",
      }}
    >
      {/* Blue Sparkle Icon */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="25"
        height="25"
        viewBox="0 0 24 24"
        fill="none"
      >
        <path
          d="M12 2L13.5 8.5L20 10L13.5 11.5L12 18L10.5 11.5L4 10L10.5 8.5L12 2Z"
          fill="#2563eb"
          opacity="0.9"
        />
        <path
          d="M6 14L6.75 17L10 18L6.75 19L6 22L5.25 19L2 18L5.25 17L6 14Z"
          fill="#3b82f6"
        />
      </svg>

      <span
        style={{
          fontWeight: 600,
          fontSize: "14px",
          color: "#1f2937",
        }}
      >
        AI Summary
      </span>
    </div>

    {/* Summary Content */}
    <div
      style={{
        fontSize: "14px",
        lineHeight: "1.6",
        color: "#374151",
        whiteSpace: "pre-wrap",
        marginBottom: "10px",
      }}
    >
      {AISummary ? (
        <p style={{ margin: 0 }}>
          {AISummary.replace(/^"(.+(?="$))"$/, "$1")}
        </p>
      ) : (
        <p style={{ color: "#6b7280", margin: 0 }}>Analyzing conversation...</p>
      )}
    </div>

    {/* Summary Footer */}

     <div
        style={{
          display: "flex",
          borderTop: "1px solid #e5e7eb",
          paddingTop: "8px",
          marginTop: "8px",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "10px",
        }}
      >
   
      <span
        style={{
          fontSize: "12px",
          color: "#6b7280",
          fontStyle: "italic",
        }}
      >
        This summary was created from last email conversation.
      </span>

      {/* AI Draft Toggle Button */}
      <button
        onClick={() => setShowDraft(!showDraft)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          alignSelf: "flex-start",
          backgroundColor: showDraft ? "#e5e7eb" : "#444ce7",
          color: showDraft ? "#374151" : "#ffffff",
          border: "none",
          borderRadius: "6px",
          padding: "6px 12px",
          fontSize: "13px",
          fontWeight: "500",
          cursor: "pointer",
          transition: "all 0.2s ease-in-out",
        }}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
        >
          <path
            d="M12 2L13.5 8.5L20 10L13.5 11.5L12 18L10.5 11.5L4 10L10.5 8.5L12 2Z"
            fill={showDraft ? "#2563eb" : "#ffffff"}
            opacity="0.9"
          />
          <path
            d="M6 14L6.75 17L10 18L6.75 19L6 22L5.25 19L2 18L5.25 17L6 14Z"
            fill={showDraft ? "#3b82f6" : "#dbeafe"}
          />
        </svg>
        AI Draft
      </button>
    </div>
    {showDraft && (
      <div
      style={{
        marginTop: "8px",
        backgroundColor: "#ffffff",
        borderRadius: "8px",
        border: "1px solid #e5e7eb",
        padding: "12px",
        boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
        position: "relative",
      }}
    >
      {/* Copy Icon Button */}
      <div
        style={{
          position: "absolute",
          top: "10px",
          right: "10px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {/* Tooltip */}
        {copied && (
          <span
            style={{
              position: "absolute",
              top: "-22px",
              right: "0",
              backgroundColor: "#374151",
              color: "#fff",
              fontSize: "11px",
              padding: "2px 6px",
              borderRadius: "4px",
              whiteSpace: "nowrap",
              boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
            }}
          >
            Copied!
          </span>
        )}

        <button
          onClick={handleCopy}
          style={{
            backgroundColor: copied ? "#444ce7" : "#e5e7eb",
            border: "none",
            borderRadius: "6px",
            padding: "6px",
            cursor: "pointer",
            transition: "all 0.2s ease-in-out",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke={copied ? "#ffffff" : "#6b7280"}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
          </svg>
        </button>
      </div>

      {/* Draft Text */}
      <p
        style={{
          fontSize: "14px",
          color: "#374151",
          marginBottom: "8px",
          whiteSpace: "pre-wrap",
        }}
      >
        {AIDraftText ||
          "Dear Customer,\n\nThank you for reaching out. We’ll get back to you shortly.\n\nBest regards,\nAI Assistant"}
      </p>
    </div>)}
 
  </Card>
)}


      <div className="">
        {/* Sender */}
        <div className="flex items-center mb-6 justify-between">
          <div className="flex items-center">
            {selectedEmail.contact?.profile ? (
              // <img
              //   src={selectedEmail.contact.profile}
              //   alt={selectedEmail.contact.first_name || "User"}
              //   className="w-12 h-12 rounded-full mr-4 object-cover"
              // />
              <Avatar className='w-12 h-12 rounded-full mr-4 object-cover'>
                <AvatarImage src={selectedEmail?.contact?.profile} className="w-full h-full object-cover" />
                {/* <AvatarFallback className={`font-bold ${fallBackColorClasses[Math.floor(Math.random() * fallBackColorClasses.length)]} text-xs`}>{opportunity.contact.first_name.split('')[0]}</AvatarFallback> */}
                <AvatarFallback className={`font-bold ${fallBackColorClasses[Math.floor(Math.random() * fallBackColorClasses.length)]} text-xs`}>
                  {selectedEmail.contact.first_name?.charAt(0)}
                </AvatarFallback>
              </Avatar>
            ) : (
              <div className="w-12 h-12 rounded-full bg-gray-300 flex items-center justify-center text-white font-semibold mr-4">
                {selectedEmail.contact?.first_name?.[0]?.toUpperCase() || "U"}
              </div>
            )}

            <div className="flex flex-col">
              <div className="text-sm font-semibold text-gray-900">
                {selectedEmail?.contact?.first_name} |{" "}
                <span className="text-sm text-gray-500">
                  {selectedEmail?.contact?.email}
                </span>
              </div>
              <div className="text-xs text-gray-400 mt-1">
                To:{" "}
                <span className="font-semibold text-gray-900">
                  {selectedEmail.to_email}
                </span>
              </div>
            </div>
          </div>

          <div className="ml-auto text-xs text-gray-400">
            {selectedEmail.inbox_formatted_received_at
              ? selectedEmail.inbox_formatted_received_at // "01/10/2025"
              : selectedEmail.inbox_formatted_sent_at
                ? selectedEmail.inbox_formatted_sent_at // fallback if received_at is null
                : ""}
          </div>
        </div>

        <div className="max-h-[calc(100vh-275px)] overflow-auto">
          <div
            className="text-gray-800"
            dangerouslySetInnerHTML={{ __html: selectedEmail.body }}
          />

          {/* Attachments */}
          {selectedEmail.attachments &&
            selectedEmail.attachments.length > 0 && (
              <div className="bg-gray-50 p-4 rounded border border-gray-100">
                <div className="font-semibold mb-3">Attachments</div>
                <div className="flex gap-4 flex-wrap">
                  {selectedEmail.attachments.map((att: any, idx: any) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 p-2 border border-gray-300 rounded-lg bg-white w-fit"
                    >
                      <svg width="12" height="14" viewBox="0 0 12 14" fill="none">
                        <path
                          d="M6.77745 1V4C6.77745 4.41421 7.12568 4.75 7.55523 4.75H10.6663M6.9109 1H2.88856C2.02945 1 1.33301 1.67157 1.33301 2.5V11.5C1.33301 12.3284 2.02945 13 2.88856 13H9.11079C9.9699 13 10.6663 12.3284 10.6663 11.5V4.62132C10.6663 4.2235 10.5025 3.84197 10.2107 3.56066L8.01084 1.43934C7.71912 1.15804 7.32346 1 6.9109 1Z"
                          stroke="#111322"
                          strokeWidth="1.3"
                        />
                      </svg>
                      <div>
                        <div className="text-gray-900 text-sm">{att.name}</div>
                        <div className="text-gray-400 text-xs">{att.size}</div>
                      </div>
                      <a
                        href={att.url || "#"}
                        className="ml-auto text-sm text-blue-600 hover:underline"
                        download
                      >
                        Download
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}
        </div>
        {/* Email body */}
      </div>
    </div>
  );
};

export default EmailViewer;
