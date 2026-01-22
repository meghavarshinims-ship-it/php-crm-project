import './EmailNotificationCard.css'
// import { fallBackColorClasses } from "@/components/common-table/columns/opportunitiesColumns";

import {
  aiSummary,
} from "@/api/aiAssistance";
import { useState, useEffect } from "react";
import GmailIcon from "@/assets/softwareIntegration/GmailIcon.svg";
import OutlookIcon from "@/assets/softwareIntegration/OutlookIcon.svg";
import SmtpIcon from "@/assets/softwareIntegration/SmtpIcon.svg";
import { useTranslation } from "react-i18next";
import { Mail, MailOpen } from 'lucide-react';
import { markAsReadEmail, markAsUnReadEmail } from '@/api/emailApi';
import { toggleFavorite } from '@/api/emailApi';

const EmailCard = ({ email, selectedEmail, setSelectedEmail, onToggleRead, isUpdating, onToggleFavorite }: any) => {
  // Initialize translation hook
  const { t } = useTranslation();

  // Determine background color based on read/unread and selection
  const bgColor =
    selectedEmail?.id === email.id
      ? "bg-gray-100" // selected
      : !email.is_read
        ? "bg-[#F9F9FF]" // unread
        : "bg-white"; // read

  const [AISummary, setAISummary] = useState("Analyzing conversation...");
  const [scenario, setScenario] = useState("");
  const [color, setColor] = useState("#e7edfaff");

  // Move PROVIDER_MAP inside component and use t() properly
  const PROVIDER_MAP: Record<string, { label: string; icon: string }> = {
    gmail: {
      label: "Gmail",
      icon: GmailIcon,
    },
    outlook: {
      label: t("inbox.outlook"), // ✅ Correct: Now t() can be used
      icon: OutlookIcon,
    },
    smtp: {
      label: "SMTP",
      icon: SmtpIcon,
    },
    imap_smtp: {
      label: "SMTP",
      icon: SmtpIcon,
    },
  };


  // Function to get color based on score
  // const getHealthColor = (scoreValue: number) => {
  //   if (scoreValue >= 9 && scoreValue <= 10) return "#16A34A";  
  //   if (scoreValue >= 7 && scoreValue <= 8)  return "#a0aa0eff"; 
  //   if (scoreValue >= 4 && scoreValue <= 6)  return "#EA580C";  
  //   return "#DC2626";                                 
  // };

  const getHealthColor = (scoreValue: number) => {
    if (scoreValue >= 9 && scoreValue <= 10) return "#d8fde6ff";
    if (scoreValue >= 7 && scoreValue <= 8) return "#fbffc0ff";
    if (scoreValue >= 4 && scoreValue <= 6) return "#ffeee5ff";
    return "#ffd7d7ff";
  };
  useEffect(() => {
    let isMounted = true;

    const fetchSummary = async () => {
      try {
        const summary = await aiSummary({
          email_log_id: email.id, // ✅ use this card’s email id
          user_id: 0,
        });

        if (!isMounted) return;

        if (summary?.error) {
          setAISummary("Analyzing conversation...");
        } else {
          // ✅ Properly display only the key summary text
          setAISummary(summary?.lead_health || "No summary");
          const s = summary?.health_score || 0;
          setColor(getHealthColor(s));
          setScenario(summary?.scenario_name || "")
        }
      } catch (err) {
        if (isMounted) {
          console.error("Error fetching summary:", err);
          setAISummary("Analyzing conversation...");
        }
      }
    };

    // ✅ Load summary immediately when component mounts
    fetchSummary();

    // Cleanup
    return () => {
      isMounted = false;
    };
  }, [email.id]); // ✅ Runs once per card when it mounts or email changes

  const toggleReadStatus = async (
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    if (isUpdating) return; // 🚫 prevent double click

    try {
      if (email.is_read) {
        await markAsUnReadEmail(email.id, email.connected_email);
      } else {
        await markAsReadEmail(email.id, email.connected_email);
      }

      onToggleRead(email.id, !email.is_read);
    } catch (err) {
      console.error("Toggle read/unread failed:", err);
    }
  };

  const handleToggleFavorite = async (
    e: React.MouseEvent
  ) => {
    e.stopPropagation(); // prevent opening email

    try {
      await toggleFavorite(email.id);
      onToggleFavorite(email.id); // 🔥 notify parent
    } catch (err) {
      console.error("Toggle favorite failed:", err);
    }
  };

  return (
    <div
      key={email.id}
      onClick={() => setSelectedEmail(email)}
      className={`p-2 cursor-pointer border rounded-lg flex flex-col gap-1 mb-[8px] last:mb-0 transition-colors
      ${bgColor === email.id
          ? "border-blue-500 bg-blue-50"
          : "border-gray-100 hover:border-blue-500"}
      ${!email.is_read ? "bg-[#f3f3ff]" : "bg-white"}
      `}
    >
      <div className="flex items-center">
        {/* Email header */}
        <div className="w-full">
          <div className={`flex justify-between items-center ${!email.is_read ? "font-semibold" : "font-normal"}`}>
            <div className="flex items-center gap-2">
              {/* <span className="rounded-full flex items-center justify-center text-gray-700 font-semibold overflow-hidden w-10 h-10 border-gray-300 border">
                {email?.contact?.profile ? (
                  // <img
                  //   src={email?.contact?.profile}
                  //   alt={email.senderEmail || "avatar"}
                  //   className="w-full h-full object-cover"
                  // />
                  <Avatar className='h-10 w-10'>
                    <AvatarImage src={email?.contact?.profile} className="w-full h-full object-cover" />

                    <AvatarFallback className={`font-bold ${fallBackColorClasses[email.id % fallBackColorClasses.length]} text-xs p-3`}>
                      {email.contact?.first_name?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                ) : (
                  <span className="text-sm">
                    {email.contact?.first_name ? email.contact.first_name.charAt(0).toUpperCase() : "?"}
                  </span>
                )}
              </span> */}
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

              <span className="ml-[5px]">
                {email.contact?.first_name || email.senderEmail}
              </span>

              {/* Email read/unread icon */}
              {/* <span className="ml-2">
                {email.is_read ? (
                  // Read (opened envelope icon)
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="#6B7280" viewBox="0 0 24 24">
                    <path d="M19.5,2H4.5C2.019,2,0,4.019,0,6.5v11c0,2.481,2.019,4.5,4.5,4.5h15c2.481,0,4.5-2.019,4.5-4.5V6.5c0-2.481-2.019-4.5-4.5-4.5ZM4.5,3h15c1.084,0,2.043,.506,2.686,1.283l-7.691,7.692c-.662,.661-1.557,1.025-2.497,1.025-.914-.017-1.826-.36-2.492-1.025L1.814,4.283c.643-.777,1.601-1.283,2.686-1.283Zm18.5,14.5c0,1.93-1.57,3.5-3.5,3.5H4.5c-1.93,0-3.5-1.57-3.5-3.5V6.5c0-.477,.097-.931,.271-1.346l7.528,7.528c.851,.851,1.98,1.318,3.177,1.318s2.375-.467,3.226-1.318l7.528-7.528c.174,.415,.271,.869,.271,1.346v11Z" />
                  </svg>
                ) : (
                  // Unread (closed envelope icon)
                  <svg xmlns="http://www.w3.org/2000/svg" id="Layer_1" data-name="Layer 1" fill="#6B7280" viewBox="0 0 24 24" width="18" height="18"><path d="m22.613,8.367L15.311,1.372c-.884-.884-2.06-1.372-3.311-1.372s-2.427.487-3.303,1.364L1.387,8.367c-.882.844-1.387,2.029-1.387,3.249v7.884c0,2.481,2.019,4.5,4.5,4.5h15c2.481,0,4.5-2.019,4.5-4.5v-7.884c0-1.22-.505-2.405-1.387-3.249Zm-20.535.722l7.318-7.01c.695-.695,1.62-1.079,2.604-1.079s1.908.383,2.611,1.086l7.311,7.003c.075.072.146.147.214.225l-7.661,7.661c-1.322,1.322-3.627,1.322-4.949,0L1.864,9.314c.068-.078.139-.153.214-.225Zm20.922,10.411c0,1.93-1.57,3.5-3.5,3.5H4.5c-1.93,0-3.5-1.57-3.5-3.5v-7.884c0-.499.109-.991.312-1.441l7.507,7.507c.85.85,1.979,1.318,3.182,1.318s2.332-.468,3.182-1.318l7.507-7.507c.203.45.312.941.312,1.441v7.884Z" /></svg>
                )}
              </span> */}
            </div>

            <div className="flex items-center gap-2">
              <span
                onClick={handleToggleFavorite}
                className={`cursor-pointer text-lg ${email.is_favorite
                  ? "text-yellow-500 hover:text-yellow-600"
                  : "text-gray-400 hover:text-yellow-500"
                  }`}
                title={email.is_favorite ? "Remove from favorites" : "Add to favorites"}
              >
                {email.is_favorite ? "★" : "☆"}
              </span>

              <span
                onClick={toggleReadStatus}
                title={email.is_read ? "Mark as unread" : "Mark as read"}
                className="cursor-pointer text-gray-500 hover:text-blue-600 ml-1"
              >
                {isUpdating ? (
                  <svg
                    className="w-[14px] h-[14px] animate-spin text-gray-400"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                    />
                  </svg>
                ) : email.is_read ? (
                  <MailOpen className="w-[14px] h-[14px]" />
                ) : (
                  <Mail className="w-[14px] h-[14px]" />
                )}
              </span>

              {/* Provider badge */}
              {email.provider && PROVIDER_MAP[email.provider] && (
                <div
                  className="flex items-center gap-1 px-2 py-[2px] rounded-full border text-[10px] font-medium text-gray-600 bg-gray-50"
                  title={PROVIDER_MAP[email.provider].label}
                >
                  <img
                    src={PROVIDER_MAP[email.provider].icon}
                    alt={PROVIDER_MAP[email.provider].label}
                    className="w-3 h-3"
                  />
                  <span className="capitalize">
                    {PROVIDER_MAP[email.provider].label}
                  </span>
                </div>
              )}

              {/* Time */}
              <div className="text-xs text-gray-400 pr-[5px]">
                {email.inbox_formatted_received_at
                  ? email.inbox_formatted_received_at?.split(" ")[1] || ""
                  : email.inbox_formatted_sent_at?.split(" ")[1] || ""}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Subject and body */}
      <div className="gap-2 items-center mt-1 overflow-hidden whitespace-nowrap">
        <div className="flex justify-between">
          <h3
            className={`text-gray-900 truncate mr-2 text-[12px] md:text-[14px] xl:text-[16px] ${!email.is_read ? "font-semibold" : "font-normal"}`}
            title={email.subject || "No Subject"}
          >
            {email.subject || "No Subject"}
          </h3>


          <div className="text-xs text-gray-400 pr-[5px]">
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                backgroundColor: color,
                color: "#1a1111ff",
                borderRadius: "9999px",
                padding: "3px 10px",
                fontSize: "12px",
                fontWeight: "600",
                textTransform: "capitalize",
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
                  fill="#2563eb"
                  opacity="0.9"
                />
                <path
                  d="M6 14L6.75 17L10 18L6.75 19L6 22L5.25 19L2 18L5.25 17L6 14Z"
                  fill="#3b82f6"
                />
              </svg>
              <span style={{ margin: 0 }}>
                {(() => {
                  const summaryText = AISummary.replace(/^"(.+(?="$))"$/, "$1").trim();
                  const isAnalyzing =
                    summaryText === "Analyzing conversation..." || summaryText === "";
                  const isNoSummary = /no summary/i.test(summaryText);
                  if (scenario) {
                    return scenario;
                  }
                  if (isNoSummary) {
                    return "No Summary";
                  }
                  return isAnalyzing ? t("inbox.analyzing") : summaryText;
                })()}
              </span>
            </span>
          </div>
        </div>


        <ul className="gmailContHidden mt-1">
          <li
            className="text-gray-600 line-clamp-2 truncate"
            dangerouslySetInnerHTML={{
              __html: (email.body || '').slice(0, 300).trim()
            }}></li>
        </ul>
      </div>
    </div>
  );
};

export default EmailCard;
