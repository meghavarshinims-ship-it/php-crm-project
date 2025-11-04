import { AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Avatar } from "@radix-ui/react-avatar";
import React from "react";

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
  return (
    <div className="bg-white p-6 rounded-lg shadow-md border h-fit border-gray-200">
      {/* Subject */}
      <h1 className="text-lg font-semibold mb-6">{selectedEmail.subject}</h1>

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
