// EmailThreadComponent.tsx - Universal Reusable Component
import React, { useState } from 'react';
import { ChevronUp, Star, Reply, Printer, Trash2, Download, Loader2 } from 'lucide-react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { fallBackColorClasses } from './common-table/columns/opportunitiesColumns';
import { aiSummary } from "@/api/aiAssistance";
import { useEffect } from "react";
import { useTranslation } from "react-i18next"


// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Gmail-like Print Function
 * Prints all emails in a thread with proper formatting
 */
export const handlePrint = (email: any, t: any) => {
  const printWindow = window.open("", "_blank", "width=800,height=600");
  if (!printWindow) return;

  const getAllEmails = (emailData: any): any[] => {
    let emails = [emailData];
    if (emailData.replies && emailData.replies.length > 0) {
      emailData.replies.forEach((reply: any) => {
        emails = [...emails, ...getAllEmails(reply)];
      });
    }
    return emails;
  };

  const allEmails = getAllEmails(email);
  const currentDate = new Date().toLocaleString('en-US', {
    month: '2-digit',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });

  const printContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>CRM - ${email.subject || t('inbox.email')}</title>
            <style>
                * {
                    margin: 0;
                    padding: 0;
                    box-sizing: border-box;
                }
                body {
                    font-family: Arial, sans-serif;
                    padding: 40px;
                    background: white;
                    color: #000;
                    font-size: 13px;
                    line-height: 1.5;
                }
                .print-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 30px;
                    padding-bottom: 10px;
                }
                .gmail-logo {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 20px;
                    color: #5f6368;
                }
                .print-info {
                    text-align: right;
                    color: #5f6368;
                    font-size: 11px;
                }
                .email-subject {
                    font-size: 18px;
                    font-weight: normal;
                    margin-bottom: 5px;
                    color: #000;
                }
                .message-count {
                    color: #5f6368;
                    font-size: 12px;
                    margin-bottom: 30px;
                }
                .email-container {
                    margin-bottom: 30px;
                    page-break-inside: avoid;
                }
                .email-header {
                    margin-bottom: 15px;
                    padding-bottom: 10px;
                    border-bottom: 1px solid #e0e0e0;
                }
                .sender-info {
                    font-weight: bold;
                    margin-bottom: 3px;
                }
                .email-meta {
                    color: #5f6368;
                    font-size: 12px;
                    line-height: 1.6;
                }
                .email-meta-row {
                    margin: 2px 0;
                }
                .email-meta-label {
                    display: inline-block;
                    font-weight: bold;
                    min-width: 60px;
                }
                .email-body {
                    margin: 15px 0;
                    line-height: 1.6;
                    color: #000;
                }
                .email-body * {
                    max-width: 100%;
                }
                .email-body img {
                    max-width: 100%;
                    height: auto;
                }
                .separator {
                    border-bottom: 1px solid #e0e0e0;
                    margin: 25px 0;
                }
                @media print {
                    body {
                        padding: 20px;
                    }
                    .email-container {
                        page-break-inside: avoid;
                    }
                }
            </style>
        </head>
        <body>
            <div class="print-header">
                <div class="gmail-logo">
                    <svg width="24" height="24" viewBox="0 0 24 24">
                        <path fill="#EA4335" d="M5 5v14h14V5H5zm12 12H7V7h10v10z"/>
                    </svg>
                    <span>CRM</span>
                </div>
                <div class="print-info">
                    ${currentDate}<br>
                    1 sheet of paper
                </div>
            </div>

            <div class="email-subject">${email.subject || t('inbox.no_subject')}</div>
            <div class="message-count">${allEmails.length} ${allEmails.length > 1 ? t('inbox.message_other') : t('inbox.message_one')}</div>

            ${allEmails.map((emailItem, index) => {
    const cleanBody = emailItem.content
      ? emailItem.content.replace(/<span[^>]*style=['"]color:\s*gray[^>]*>[\s\S]*?<\/span>/gi, '')
      : '';

    return `
                    <div class="email-container">
                        <div class="email-header">
                            <div class="sender-info">
                                ${emailItem.author || t('inbox.unknown_sender')} &lt;${emailItem.emails?.to || emailItem.email || ''}&gt;
                            </div>
                            <div class="email-meta">
                                <div class="email-meta-row">
                                    <span class="email-meta-label">${t('inbox.date')}:</span> ${emailItem.date || ''}
                                </div>
                                <div class="email-meta-row">
                                    <span class="email-meta-label">${t('inbox.to')}:</span> ${emailItem.emails?.to || emailItem.email || ''}
                                </div>
                                ${emailItem.emails?.cc ? `
                                <div class="email-meta-row">
                                    <span class="email-meta-label">${t('inbox.cc')}:</span> ${emailItem.emails.cc}
                                </div>
                                ` : ''}
                            </div>
                        </div>
                        <div class="email-body">
                            ${cleanBody}
                        </div>
                        ${index < allEmails.length - 1 ? '<div class="separator"></div>' : ''}
                    </div>
                `;
  }).join('')}

            <script>
                window.onload = function() {
                    setTimeout(function() {
                        window.print();
                    }, 250);
                };
            </script>
        </body>
        </html>
    `;

  printWindow.document.write(printContent);
  printWindow.document.close();
};

/**
 * File Download Utility
 */
export const createDownloadHandler = (normalizeUrlFn?: (url: string) => string) => {
  return (fileUrl: string, fileName?: string) => {
    try {
      const finalUrl = normalizeUrlFn ? normalizeUrlFn(fileUrl) : fileUrl;

      const link = document.createElement('a');
      link.href = finalUrl;

      if (fileName) {
        link.setAttribute('download', fileName);
      } else {
        const name = finalUrl.split('/').pop() || 'download';
        link.setAttribute('download', name);
      }

      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Download failed:', error);
    }
  };
};

// ============================================
// TYPES & INTERFACES
// ============================================

export interface EmailThreadConfig {
  email: any;
  onDelete?: (id: string | number) => void;
  onStar?: (id: any, isStarred: boolean | number, contactId?: any) => Promise<void> | void;
  onRefresh?: () => void;
  downloadFile?: (url: string, fileName?: string) => void;
  ReplyComponent?: React.ComponentType<any>;
  fallBackColorClasses?: string[];
  showPrintButton?: boolean;
  showDeleteButton?: boolean;
  showStarButton?: boolean;
  showReplyButton?: boolean;
  autoExpandFirst?: boolean;
  level?: number;
}

// ============================================
// EMAIL MESSAGE COMPONENT
// ============================================

export const getAvatarFallbackClass = (id: number) => {
  if (fallBackColorClasses.length > 0) {
    return fallBackColorClasses[id % fallBackColorClasses.length];
  }
  return 'bg-gradient-to-br from-blue-500 to-purple-500';
};

const EmailMessage: React.FC<{
  email: any;
  config: EmailThreadConfig;
  level: number;
  isExpanded: boolean;
  onToggleExpand: (e: React.MouseEvent) => void;
  onReply: () => void;
  onStar: (isStarred: boolean, contactId?: number) => Promise<void>;
}> = ({
  email,
  config,
  level,
  isExpanded,
  onToggleExpand,
  onReply,
  onStar,
}) => {
    const {
      onDelete,
      downloadFile,
      showPrintButton = true,
      showDeleteButton = true,
      showStarButton = true,
      showReplyButton = true,
    } = config;
    const { t } = useTranslation();
    const [isStarring, setIsStarring] = React.useState(false);

    const handleStar = async (starred: boolean, contactId?: number) => {
      setIsStarring(true);
      try {
        await onStar(starred, contactId);
      } finally {
        setIsStarring(false);
      }
    };

    return (
      <div
        className={`group relative bg-white border-b hover:shadow-sm transition-all ${level > 0 ? 'ml-0 sm:ml-12' : ''}`}
      >
        {/* Collapsed View */}
        {!isExpanded && (
          <div
            className="flex items-center gap-3 px-4 py-3 cursor-pointer"
            onClick={(e) => {
              e.stopPropagation()
              onToggleExpand(e)
            }}
          >
            <Avatar className="w-10 h-10 flex-shrink-0">
              <AvatarImage src={email.avatar} />
              <AvatarFallback className={`${getAvatarFallbackClass(email.id)} text-sm font-semibold capitalize`}>
                {email.author?.charAt(0)?.toUpperCase() || '?'}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-gray-900 truncate capitalize">
                  {email.author}
                </span>
                {email.tagCount > 0 && (
                  <span className="flex items-center gap-[2px] bg-gray-100 text-gray-600 text-xs px-[5px] py-0.5 rounded-full flex-shrink-0">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="12" height="12" color="#ffffff" fill="none" stroke="#565656ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M19.5 12.0001V13.5001C19.5 17.6422 16.1421 21.0001 12 21.0001C7.85786 21.0001 4.5 17.6422 4.5 13.5001V8C4.5 5.23858 6.73858 3 9.5 3C12.2614 3 14.5 5.23858 14.5 8V13.5C14.5 14.8807 13.3807 16 12 16C10.6193 16 9.5 14.8807 9.5 13.5V9.5" />
                    </svg>
                    {email.tagCount}
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-600 truncate">
                {email.subject}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <span className="text-xs text-gray-500">{email.date}</span>
              {showStarButton && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleStar(!email.isStarred, email.contactId);
                  }}
                  disabled={isStarring}
                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  {isStarring ? (
                    <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                  ) : email.isStarred ? (
                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ) : (
                    <Star className="w-4 h-4 text-gray-400 hover:text-gray-600" />
                  )}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Expanded View */}
        {isExpanded && (
          <div className="px-4 py-4">
            {/* Header */}
            <div className="flex items-start gap-3 mb-4">
              <Avatar className="w-10 h-10 flex-shrink-0">
                <AvatarImage src={email.avatar} />
                <AvatarFallback className={`${getAvatarFallbackClass(email.id)} text-sm font-semibold capitalize`}>
                  {email.author?.charAt(0)?.toUpperCase() || '?'}
                </AvatarFallback>
              </Avatar>

              <div className="flex-1 min-w-0">
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-0 items-start sm:items-center justify-between"
                  onClick={(e) => {
                    e.stopPropagation()
                    onToggleExpand(e)
                  }}>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-gray-900 capitalize">
                        {email.author}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-gray-600 mt-1">
                      <span>to</span>
                      <span className="font-medium">{email.emails?.to || email.email}</span>
                    </div>
                    {email.emails?.cc && (
                      <div className="flex items-center gap-1 text-xs text-gray-600">
                        <span>cc</span>
                        <span className="font-medium">{email.emails.cc}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1 flex-shrink-0">
                    {showStarButton && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStar(!email.isStarred, email.contactId);
                        }}
                        disabled={isStarring}
                        className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                        title={t("inbox.star")}
                      >
                        {isStarring ? (
                          <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                        ) : email.isStarred ? (
                          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                        ) : (
                          <Star className="w-4 h-4 text-gray-400" />
                        )}
                      </button>
                    )}
                    {showReplyButton && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onReply()
                        }}
                        className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                        title={t("inbox.reply")}
                      >
                        <Reply className="w-4 h-4 text-gray-600" />
                      </button>
                    )}
                    {showPrintButton && (
                      <button
                        onClick={() => handlePrint(email, t)}
                        className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                        title={t("inbox.print_all")}
                      >
                        <Printer className="w-4 h-4 text-gray-600" />
                      </button>
                    )}
                    {showDeleteButton && onDelete && (
                      <button
                        onClick={() => onDelete(email.id)}
                        className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                        title={t("inbox.delete")}
                      >
                        <Trash2 className="w-4 h-4 text-gray-600" />
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onToggleExpand(e)
                      }}
                      className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                      title={t("inbox.collapse")}
                    >
                      <ChevronUp className="w-4 h-4 text-gray-600" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Email Content */}
            <div className="ml-13 mb-4" onClick={(e) => {
              e.stopPropagation()
            }}>
              <div
                className="text-sm text-gray-800 leading-relaxed prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: email.content }}
              />
            </div>

            {/* Attachments */}
            {email.attachments && email.attachments.length > 0 && downloadFile && (
              <div className="ml-13 mb-4" onClick={(e) => {
                e.stopPropagation()
              }}>
                <div className="flex flex-wrap gap-2">
                  {email.attachments.map((attachment: any, idx: number) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm hover:bg-gray-100 cursor-pointer transition-colors"
                      onClick={() => downloadFile(
                        attachment.file_path || attachment.url,
                        attachment.file_name || attachment.name
                      )}
                    >
                      <Download className="w-4 h-4 text-gray-600" />
                      <span className="text-gray-700">
                        {attachment.file_name || attachment.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Actions */}
            {showReplyButton && (
              <div className="ml-13 flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onReply()
                  }}
                  className="text-sm"
                >
                  <Reply className="w-3 h-3 mr-1" />
                  {t("inbox.reply")}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };


const ReplyWrapper: React.FC<{
  isReplying: boolean;
  level: number;
  onClose: () => void;
  ReplyComponent: React.ComponentType<any>;
  emailData: any;
}> = ({ isReplying, level, onClose, ReplyComponent, emailData }) => {
  const replyRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (isReplying && replyRef.current) {
      replyRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [isReplying]);

  if (!isReplying) return null;

  return (
    <div
      ref={replyRef}
      className={`mt-3 mb-2 rounded-lg ${level > 0 ? "ml-12" : ""
        }`}
    >
      <ReplyComponent
        open={isReplying}
        setOpen={(open: boolean) => !open && onClose()}
        mailId={emailData.id}
        email={emailData}
      />
    </div>
  );
};

// ============================================
// EMAIL THREAD COMPONENT (Recursive)
// ============================================

export const EmailThread: React.FC<EmailThreadConfig> = ({
  email,
  onDelete,
  onStar,
  // onRefresh,
  downloadFile,
  ReplyComponent,
  fallBackColorClasses,
  showPrintButton = true,
  showDeleteButton = true,
  showStarButton = true,
  showReplyButton = true,
  autoExpandFirst = true,
  level = 0,
}) => {
  // Calculate the ID of the last email (newest) to expand by default
  const lastEmailId = (email: any) => {
    if (email.replies && email.replies.length > 0) {
      return email.replies[email.replies.length - 1].id;
    }
    return email.id;
  };

  const [expandedEmails, setExpandedEmails] = useState<Set<string | number>>(
    new Set(autoExpandFirst ? [lastEmailId(email)] : [])
  );
  const [replyingTo, setReplyingTo] = useState<string | number | null>(null);

  const config: EmailThreadConfig = {
    email,
    onDelete,
    downloadFile,
    fallBackColorClasses,
    showPrintButton,
    showDeleteButton,
    showStarButton,
    showReplyButton,
  };

  const toggleExpand = (emailId: string | number) => {
    setExpandedEmails(prev => {
      const newSet = new Set(prev);
      if (newSet.has(emailId)) {
        newSet.delete(emailId);
      } else {
        newSet.add(emailId);
      }
      return newSet;
    });
  };

  const handleStar = async (emailId: string | number, isStarred: boolean, contactId?: number) => {
    if (onStar) {
      try {
        await onStar(emailId, isStarred, contactId);
        // if (onRefresh) onRefresh();
      } catch (error) {
        console.error('Failed to star email:', error);
      }
    }
  };

  const renderEmail = (emailData: any, currentLevel: number): React.ReactNode => {
    const isExpanded = expandedEmails.has(emailData.id);
    const isReplying = replyingTo === emailData.id;

    return (
      <div key={emailData.id}>
        <EmailMessage
          email={emailData}
          config={config}
          level={currentLevel}
          isExpanded={isExpanded}
          onToggleExpand={(e) => {
            e.stopPropagation()
            toggleExpand(emailData.id)
          }}
          onReply={() => setReplyingTo(isReplying ? null : emailData.id)}
          onStar={(starred, contactId) => handleStar(emailData.id, starred, contactId || emailData.contactId)}
        />

        {/* Reply Editor */}
        {/* {isReplying && ReplyComponent && (
                    <div className={`px-4 py-4 bg-gray-50 ${currentLevel > 0 ? 'ml-12' : ''}`}>
                        <ReplyComponent
                            open={isReplying}
                            setOpen={(open: boolean) => !open && setReplyingTo(null)}
                            mailId={emailData.id}
                            email={emailData}
                        />
                    </div>
                )} */}

        {ReplyComponent && (
          <ReplyWrapper
            isReplying={isReplying}
            level={currentLevel}
            onClose={() => setReplyingTo(null)}
            ReplyComponent={ReplyComponent}
            emailData={emailData}
          />
        )}




        {/* Nested Replies */}
        {emailData.replies && emailData.replies.length > 0 && (
          <div className="relative">
            {currentLevel > 0 && (
              <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gray-200" />
            )}
            {emailData.replies.map((reply: any, index: number) => (
              <React.Fragment key={reply.id || index}>
                {renderEmail(reply, currentLevel + 1)}
              </React.Fragment>
            ))}
          </div>
        )}
      </div>
    );
  };

  return <div className="bg-white">{renderEmail(email, level)}</div>;
};

// ============================================
// EMAIL CARD WRAPPER COMPONENT
// ============================================
export const EmailCard: React.FC<EmailThreadConfig & {
  collapsible?: boolean;
  showSubjectHeader?: boolean;
}> = ({
  email,
  onDelete,
  onStar,
  onRefresh,
  downloadFile,
  ReplyComponent,
  fallBackColorClasses,
  showPrintButton = true,
  showDeleteButton = true,
  showStarButton = true,
  showReplyButton = true,
  autoExpandFirst = true,
  collapsible = true,
  showSubjectHeader = true,
}) => {
    const { t, i18n } = useTranslation();
    const [expanded, setExpanded] = useState(!collapsible || autoExpandFirst);

    // 🧠 AI states
    const [AISummary, setAISummary] = useState<string | null>(null);
    const [leadHealth, setLeadHealth] = useState<string | null>(null);
    const [AIDraftText, setAIDraftText] = useState("");
    const [showDraft, setShowDraft] = useState(false);
    const [showSummary, setShowSummary] = useState(false);
    const [copied, setCopied] = useState(false);
    const [color, setColor] = useState("#e7edfaff");
    const [aiClassification, setAIClassification] = useState("");
    const [aiScenario, setAIScenario] = useState("");
    const [aiAction, setAIAction] = useState("");
    const [aiConfidence, setAIConfidence] = useState("");
    const [aiReplySubject, setAIReplySubject] = useState("");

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
            email_log_id: email.id,
            user_id: 0,
            lang: i18n.language
          });

          if (!isMounted) return;

          if (summary?.error) {
            setAISummary(null);
          } else {
            setAISummary(summary.executive_summary || t('inbox.no_summary_available'));
            const s = summary?.health_score || 0;
            setColor(getHealthColor(s));
            setLeadHealth(
              summary.scenario_name
                ? summary.scenario_name
                : summary.lead_health || t('inbox.no_lead_health_available')
            );
            setAIDraftText(summary.body || "");
            setAIClassification(summary.classification || "");
            setAIScenario(summary.scenario_name || "");
            setAIAction(summary.action || "");
            setAIConfidence(summary.confidence || "");
            setAIReplySubject(summary.reply_subject || "");
          }
        } catch (err) {
          if (isMounted) {
            console.error("Error fetching summary:", err);
            setAISummary(null);
          }
        }
      };

      fetchSummary();
      return () => {
        isMounted = false;
      };
    }, [email.id]);

    const handleCopy = () => {
      navigator.clipboard.writeText(AIDraftText || "");
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    };

    return (
      <div
        className={`bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden ${collapsible ? "cursor-pointer" : ""
          }`}
        onClick={(e) => {
          e.stopPropagation();
          collapsible && setExpanded(!expanded);
        }}
      >
        {collapsible && !expanded ? (
          // Collapsed Preview
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <Avatar className="w-8 h-8 flex-shrink-0">
                <AvatarImage src={email.avatar} />
                <AvatarFallback
                  className={`text-xs font-bold ${getAvatarFallbackClass(
                    email.id
                  )} capitalize`}
                >
                  {email.author?.charAt(0) || "?"}
                </AvatarFallback>
              </Avatar>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm truncate capitalize">
                    {email.author}
                  </span>
                  {email.tagCount && email.tagCount > 0 && (
                    <span className="flex items-center gap-1 bg-blue-100 text-blue-600 text-xs px-2 py-0.5 rounded-full flex-shrink-0">
                      📎 {email.tagCount}
                    </span>
                  )}
                </div>
                <p className="text-sm font-medium text-gray-800 truncate">
                  {email.subject}
                </p>
                <p className="text-sm text-gray-600 truncate">
                  {email.content?.replace(/<[^>]*>/g, "").slice(0, 100)}...
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <span className="text-xs text-gray-500">{email.date}</span>
              {showDeleteButton && onDelete && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(email.id);
                  }}
                  className="p-1 hover:bg-gray-100 rounded-full"
                >
                  <Trash2 className="w-4 h-4 text-gray-400 hover:text-red-500" />
                </button>
              )}
            </div>
          </div>
        ) : (
          // Expanded Thread View
          <div>
            {showSubjectHeader && (
              <div className="px-6 py-4 border-b bg-gray-50 flex items-center justify-between gap-2">
                <div className='overflow-hidden'>
                  <h2
                    className="text-xl font-semibold text-gray-900 flex items-center gap-3 truncate"
                    title={email.subject || t('inbox.no_subject')}
                  >
                    <div className='truncate'>
                      {email.subject
                        ? email.subject.split(" ").slice(0, 4).join(" ") +
                        (email.subject.split(" ").length > 4 ? "..." : "")
                        : t('inbox.no_subject')}
                    </div>

                    {/* 🧠 AI Assistant Toggle Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowSummary(!showSummary);
                      }}
                      className={`text-xs font-medium px-3 py-1 rounded-md transition-colors flex items-center gap-1 ${showSummary
                        ? "bg-blue-50 text-blue-700 border border-blue-200"
                        : "bg-[#2563eb] text-white"
                        }`}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <path
                          d="M12 2L13.5 8.5L20 10L13.5 11.5L12 18L10.5 11.5L4 10L10.5 8.5L12 2Z"
                          fill={showSummary ? "#2563eb" : "#ffffff"}
                          opacity="0.9"
                        />
                        <path
                          d="M6 14L6.75 17L10 18L6.75 19L6 22L5.25 19L2 18L5.25 17L6 14Z"
                          fill={showSummary ? "#3b82f6" : "#dbeafe"}
                        />
                      </svg>
                      {showSummary ? t('inbox.ai_assistant') : t('inbox.ai_assistant')}
                    </button>
                  </h2>

                  {/* <div className="flex items-center gap-2 mt-1">
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                    Inbox
                  </span>
                </div> */}
                </div>

                {/* 🧠 AI Lead Health Pill */}
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    backgroundColor: color,
                    color: "#1a1111ff",
                    borderRadius: "9999px",
                    padding: "3px 8px",
                    fontSize: "10px",
                    fontWeight: "700",
                    textTransform: "capitalize",
                    maxWidth: "200px",
                  }}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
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
                  <span style={{ margin: 0, fontSize: "12px", fontWeight: "500" }}>
                    {leadHealth
                      ? leadHealth.replace(/^"(.+(?="$))"$/, "$1")
                      : t('inbox.analyzing')}
                  </span>
                </div>
              </div>
            )}

            {/* 🩵 AI Executive Summary Section */}
            {showSummary && (
              <div className="px-6 py-4 border-b bg-white">
                <div className="rounded-lg border border-blue-100 bg-[#f0f7ff] p-4 shadow-sm transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-semibold text-[#2563eb] flex items-center gap-2">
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
                      {t('inbox.ai_summary')}
                    </h3>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowDraft(!showDraft);
                      }}
                      className={`text-xs font-medium px-3 py-1 rounded-md transition-colors ${showDraft
                        ? "bg-blue-50 text-blue-700 border border-blue-200"
                        : "bg-[#2563eb] text-white"
                        }`}
                    >
                      {showDraft ? t('inbox.ai_draft') : t('inbox.ai_draft')}
                    </button>
                  </div>

                  <p className="text-gray-800 text-sm leading-relaxed mb-2">
                    {AISummary ? (
                      <span>{AISummary.replace(/^"(.+(?="$))"$/, "$1")}</span>
                    ) : (
                      <span className="text-gray-400">
                        {t('inbox.analyzing_conversation')}
                      </span>
                    )}
                  </p>

                  <div className="flex flex-wrap gap-2 text-xs text-gray-600 mb-2">
                    {aiClassification && (
                      <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                        {t('inbox.classification')}: {aiClassification}
                      </span>
                    )}
                    {aiScenario && (
                      <span className="px-2 py-0.5 rounded-full bg-green-50 text-green-700">
                        {t('inbox.scenario')}: {aiScenario}
                      </span>
                    )}
                    {aiAction && (
                      <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                        {t('inbox.action')}: {aiAction}
                      </span>
                    )}
                    {aiConfidence && (
                      <span className="px-2 py-0.5 rounded-full bg-yellow-50 text-yellow-900">
                        {t('inbox.confidence')}: {aiConfidence}
                      </span>
                    )}
                  </div>
                  {aiReplySubject && (
                    <p className="text-xs text-gray-500 mb-2">
                      {t('inbox.suggested_subject')}: <strong>{aiReplySubject}</strong>
                    </p>
                  )}

                  {showDraft && (
                    <div className="relative mt-3 border border-blue-100 rounded-md bg-white p-3">
                      <button
                        onClick={handleCopy}
                        className="absolute top-2 right-2 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-md px-2 py-1 text-xs"
                      >
                        {copied ? t('inbox.copied') : t('inbox.copy')}
                      </button>

                      <p
                        style={{
                          fontSize: "14px",
                          color: "#374151",
                          whiteSpace: "pre-wrap",
                          margin: 0,
                        }}
                      >
                        {AIDraftText ||
                          t('inbox.default_ai_draft')}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            <EmailThread
              email={email}
              onDelete={onDelete}
              onStar={onStar}
              onRefresh={onRefresh}
              downloadFile={downloadFile}
              ReplyComponent={ReplyComponent}
              fallBackColorClasses={fallBackColorClasses}
              showPrintButton={showPrintButton}
              showDeleteButton={showDeleteButton}
              showStarButton={showStarButton}
              showReplyButton={showReplyButton}
              autoExpandFirst={autoExpandFirst}
            />
          </div>
        )}
      </div>
    );
  };

export default EmailCard;

