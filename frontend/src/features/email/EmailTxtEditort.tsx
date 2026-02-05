import React, { useState, useEffect } from "react"
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Loader2, Mail, Plus } from "lucide-react"
import { aiSummary } from "@/api/aiAssistance"
import { ReplyEmail } from "./ReplyEmail"
import { useTranslation } from "react-i18next"


// ðŸ"¥ Import from common component
import {
  EmailThread,
  createDownloadHandler
} from '@/components/EmailThreadComponent'

const fallBackColorClasses = [
  'bg-[#F5F8FF] text-[var(--crm-btn-color)]',
  'bg-[#FAFAFF] text-[#5925DC]',
  'bg-[#FFFAF5] text-[#C4320A]',
]

// ðŸ"¥ Helper function to normalize file URLs
const normalizeFileUrl = (url: string) => {
  if (import.meta.env.DEV) {
    return url.replace(/^http:\/\/localhost\/crm\/backend\/public\/+/, "/")
  }
  return url
}

// ðŸ"¥ Create download handler
const downloadFile = createDownloadHandler(normalizeFileUrl)

interface EmailViewerProps {
  selectedEmail: any
  onRefresh?: () => void
  onDelete?: (id: string | number) => void
  onStar?: (id: string | number, isStarred: boolean) => Promise<void> | void
  onCompose?: () => void
  hasConnectedAccount?: boolean // 👈 New prop
}

const EmailViewer: React.FC<EmailViewerProps> = ({
  selectedEmail,
  onRefresh,
  onDelete,
  onStar,
  onCompose,
  hasConnectedAccount = true // Default to true
}) => {
  const [AISummary, setAISummary] = useState("Analyzing conversation...")
  const { t } = useTranslation();

  const [showSummary, setShowSummary] = useState(false)
  const [showDraft, setShowDraft] = useState(false)
  const [AIDraftText, setAIDraftText] = useState("")
  const [copied, setCopied] = useState(false)
  const [showReply, setShowReply] = useState(false)
  const [loadingSummary, setLoadingSummary] = useState(false)
  const [aiClassification, setAIClassification] = useState("")
  const [aiScenarioName, setAIScenarioName] = useState("")
  const [aiAction, setAIAction] = useState("")
  const [aiConfidence, setAIConfidence] = useState("")
  const [aiReplySubject, setAIReplySubject] = useState("")



  const formatReply = (reply: any): any => {
    return {
      id: String(reply.id),
      author: reply.status === "SENT" ? `${reply.employee?.first_name} ${reply.employee?.last_name || ''}` : `${reply.contact?.first_name} ${reply.contact?.last_name || ''}`,
      avatar: reply.employee?.profile_picture || '',
      subject: reply.subject || 'Re: ' + selectedEmail.subject,
      content: reply.body || '',
      date: reply.inbox_formatted_sent_at || reply.inbox_formatted_received_at || '',
      tagCount: reply.attachments?.length || 0,
      isStarred: reply.is_favorite || false,
      emails: {
        to: reply.to_email || '',
        cc: Array.isArray(reply.cc) ? reply.cc.join(', ') : reply.cc || '',
        bcc: Array.isArray(reply.bcc) ? reply.bcc.join(', ') : reply.bcc || '',
      },
      email: reply.to_email,
      attachments: reply.attachments?.map((att: any) => ({
        file_name: att.name,
        name: att.name,
        file_path: att.url,
        url: att.url,
        type: att.type || 'application/octet-stream'
      })) || [],
      replies: reply.replies?.map((r: any) => formatReply(r)) || [],
    }
  }

  // ðŸ"¥ Format email for EmailThread component
  const formattedEmail = React.useMemo(() => {
    if (!selectedEmail) return null

    return {
      id: String(selectedEmail.id),
      author: selectedEmail.employee
        ? `${selectedEmail.employee?.first_name} ${selectedEmail.employee.last_name || ''}`.trim()
        : selectedEmail.contact?.email?.split('@')[0] || t("inbox.unknown"),
      avatar: selectedEmail.contact?.profile || '',
      subject: selectedEmail.subject || 'No Subject',
      content: selectedEmail.body || '',
      date: selectedEmail.inbox_formatted_received_at || selectedEmail.inbox_formatted_sent_at || '',
      tagCount: selectedEmail.attachments?.length || 0,
      isStarred: selectedEmail.is_favorite || false,
      emails: {
        to: selectedEmail.to_email || '',
        cc: Array.isArray(selectedEmail.cc) ? selectedEmail.cc.join(', ') : selectedEmail.cc || '',
        bcc: Array.isArray(selectedEmail.bcc) ? selectedEmail.bcc.join(', ') : selectedEmail.bcc || '',
      },
      email: selectedEmail.contact?.email || selectedEmail.to_email,
      contactId: selectedEmail.contact?.id,
      attachments: selectedEmail.attachments?.map((att: any) => ({
        file_name: att.name,
        name: att.name,
        file_path: att.url,
        url: att.url,
        type: att.type || 'application/octet-stream'
      })) || [],
      replies: selectedEmail.replies?.map((reply: any) => formatReply(reply)) || [],
      status: selectedEmail.status
    }
  }, [selectedEmail])

  useEffect(() => {
    if (!selectedEmail?.id) return

    let isMounted = true

    const fetchSummary = async () => {
      setLoadingSummary(true)
      try {
        const summary = await aiSummary({
          email_log_id: selectedEmail.id,
          user_id: 0,
        })

        if (!isMounted) return

        if (summary.error) {
          setAISummary(t("inbox.unable_inbox"))
        } else {
          setAISummary(summary.executive_summary || "No summary available")
          const body = summary.body || "No reply body generated"
          setAIDraftText(body)
          setAIClassification(summary.classification || "")
          setAIScenarioName(summary.scenario_name || "")
          setAIAction(summary.action || "")
          setAIConfidence(summary.confidence || "")
          setAIReplySubject(summary.reply_subject || "")
        }
      } catch (err) {
        if (isMounted) {
          console.error("Error fetching summary:", err)
          setAISummary("Error loading summary.")
        }
      } finally {
        if (isMounted) {
          setLoadingSummary(false)
        }
      }
    }

    fetchSummary()

    return () => {
      isMounted = false
    }
  }, [selectedEmail?.id])

  const handleCopy = () => {
    navigator.clipboard.writeText(AIDraftText || "")
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  // const handleReplyToggle = () => {
  //   setShowReply(!showReply)
  // }

  if (!selectedEmail) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-md border h-full border-gray-200 flex items-center justify-center">
        <p className="text-gray-500"> {t("inbox.select_email_to_view")}</p>
      </div>
    )
  }

  return (
    <div className="bg-white h-full flex flex-col">
       {/* ⚠️ Warning Banner if Disconnected */}
       {!hasConnectedAccount && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-2 flex items-center justify-center text-sm text-red-700">
           {t("inbox.account_disconnected_warning") || "This account is disconnected. You can view messages, but cannot reply."}
        </div>
      )}

      {/* Header Section with AI Toggle */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold text-gray-900 truncate flex-1">
            {selectedEmail.subject || 'No Subject'}
          </h1>

          <div className="flex items-center gap-3">
             {/* Disable/Hide Compose if Disconnected */}
             {hasConnectedAccount && (
            <button
              type="button"
              onClick={onCompose}
              className="h-8 px-3 ml-2 w-full mt-0 py-2 rounded-md font-medium flex items-center justify-center gap-2
                    border border-blue-500 text-blue-600 bg-transparent
                    hover:bg-blue-50 active:bg-blue-100
                    focus:ring-2 focus:ring-blue-300 focus:outline-none"
            >
              <div className="relative">
                <Mail className="!w-4 !h-4" />
                <Plus className="w-3 h-3 absolute -top-1 -right-1 bg-white rounded-full" />
              </div>
              <span>{t("inbox.compose")}</span>
            </button>
             )}

            {/* AI Assistant Toggle */}
            <Button
              onClick={() => setShowSummary(!showSummary)}
              variant={showSummary ? "secondary" : "default"}
              size="sm"
              className="flex items-center gap-2"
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
                  fill={showSummary ? "#2563eb" : "currentColor"}
                  opacity="0.9"
                />
                <path
                  d="M6 14L6.75 17L10 18L6.75 19L6 22L5.25 19L2 18L5.25 17L6 14Z"
                  fill={showSummary ? "#3b82f6" : "currentColor"}
                />
              </svg>
              {t("inbox.ai_assistance")}
            </Button>
          </div>
        </div>

        {/* AI Summary Card */}
        {showSummary && (
          <Card className="bg-gray-50 border border-gray-200 p-4 mt-2">
            <div className="flex items-center gap-2 mb-3">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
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
              <span className="font-semibold text-sm text-gray-900">  {t("inbox.ai_summary")}</span>
            </div>

            {loadingSummary ? (
              <div className="flex items-center gap-2 text-gray-600">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm"> {t("inbox.analyzing_conversation")}</span>
              </div>
            ) : (
              <div className="text-sm text-gray-700 mb-3 whitespace-pre-wrap">
                {AISummary.replace(/^"(.+(?="$))"$/, "$1")}
              </div>
            )}

            <div className="text-xs text-gray-600 space-y-1">
              <div className="flex flex-wrap gap-2">
                {aiClassification && (
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-800">
                     {t("inbox.classification")}: {aiClassification}
                  </span>
                )}
                {aiScenarioName && (
                  <span className="px-2 py-0.5 rounded-full bg-green-50 text-green-800">
                     {t("inbox.scenario")}: {aiScenarioName}
                  </span>
                )}
                {aiAction && (
                  <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                     {t("inbox.action")}: {aiAction}
                  </span>
                )}
                {aiConfidence && (
                  <span className="px-2 py-0.5 rounded-full bg-yellow-50 text-yellow-900">
                     {t("inbox.confidence")}: {aiConfidence}
                  </span>
                )}
              </div>
              {aiReplySubject && (
                <p className="text-gray-500">
                  {t("inbox.suggested_subject")}: <strong>{aiReplySubject}</strong>
                </p>
              )}
            </div>

            <div className="border-t border-gray-200 pt-3 mt-3 flex items-center justify-between">
              <span className="text-xs text-gray-500 italic">
              {t("inbox.generated_from_email_conversation")}
              </span>

              <Button
                onClick={() => setShowDraft(!showDraft)}
                variant={showDraft ? "secondary" : "default"}
                size="sm"
                className="flex items-center gap-2"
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
                    fill={showDraft ? "#2563eb" : "currentColor"}
                    opacity="0.9"
                  />
                </svg>
                {t("inbox.ai_draft")}
              </Button>
            </div>

            {/* AI Draft Section */}
            {showDraft && (
              <div className="mt-3 bg-white border border-gray-200 rounded-lg p-3 relative">
                <div className="absolute top-2 right-2">
                  {copied && (
                    <span className="absolute -top-6 right-0 bg-gray-800 text-white text-xs px-2 py-1 rounded shadow">
                     {t("inbox.copied")}
                    </span>
                  )}
                  <Button
                    onClick={handleCopy}
                    variant={copied ? "default" : "ghost"}
                    size="icon"
                    className="h-8 w-8"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                    </svg>
                  </Button>
                </div>
                <p className="text-sm text-gray-700 pr-10 whitespace-pre-wrap">
                  {AIDraftText || t("inbox.draft_inbox")}
                </p>
              </div>
            )}
          </Card>
        )}
      </div>

      {/* ðŸ"¥ Email Thread Display using Common Component */}
      <div className="overflow-auto max-h-[calc(100vh-140px)]">
        {formattedEmail && (
          <EmailThread
            email={formattedEmail}
            onDelete={onDelete}
            onStar={onStar as any}
            onRefresh={onRefresh}
            downloadFile={downloadFile}
            ReplyComponent={hasConnectedAccount ? (({ open, setOpen }: any) => (
              <ReplyEmail
                open={open}
                setOpen={setOpen}
                originalEmail={selectedEmail}
                onRefresh={onRefresh}
              />
            )) : undefined} // Disable Reply Component if Disconnected
            fallBackColorClasses={fallBackColorClasses}
            showPrintButton={true}
            showDeleteButton={true}
            showStarButton={true}
            showReplyButton={hasConnectedAccount} // Hide Reply Button
            autoExpandFirst={true}
            level={0}
          />
        )}
      </div>

      {/* Reply Modal - Unmounted if disconnected, but just in case */}
      {hasConnectedAccount && (
      <ReplyEmail
        open={showReply}
        setOpen={setShowReply}
        originalEmail={selectedEmail}
        onRefresh={onRefresh}
      />
      )}
    </div>
  )
}

export default EmailViewer