import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { TextEditorToolbar } from "@/components/commonTextEditorToolbar/RichTextEditor"
import blackReplayIcon from "@/assets/Contact/blackReplayIcon.svg"
import { sendMail } from "@/api/contact"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"
import AiAssistanceButton from "@/components/commonAiAssistance/AiAssistanceButton"
import { useQueryClient } from "@tanstack/react-query"
import { contactKeys } from "@/hooks/queries/useContactQueries"
import { useTranslation } from "react-i18next"

export function ReplyEditor({
  open,
  setOpen,
  // mailId,
  email
}: {
  open: boolean
  setOpen: (value: boolean) => void
  mailId?: string,
  email: any
}) {
  const textRef = useRef<HTMLDivElement>(null)
  const [bodyText, setBodyText] = useState("")
  const [attachedFileData, setAttachedFileData] = useState<any[]>([])
  const queryClient = useQueryClient()
  const [loading, setLoading] = useState<boolean>(false)
  const { t } = useTranslation();
  if (!open) return null // don't render until triggered

  const cleanEmailObj = (obj: any) => {
    const cleaned = { ...obj }
    if (Array.isArray(cleaned.cc) && cleaned.cc.length === 0) {
      delete cleaned.cc
    }
    if (Array.isArray(cleaned.bcc) && cleaned.bcc.length === 0) {
      delete cleaned.bcc
    }
    if (Array.isArray(cleaned.attachments) && cleaned.attachments.length === 0) {
      delete cleaned.attachments
    }
    return cleaned
  }

  const handleSentEmail = async () => {
    if (textRef.current?.textContent?.trim() === '') {
      toast.error(t('contact.details.email_box.body_required'), { duration: 3000 })
      return
    }
    const user = JSON.parse(localStorage.getItem('user_data') || '{}');
    let cleanedEmailObj = {
      to_email: email.email || email?.emails?.to,
      cc: email.cc,
      bcc: email.bcc,
      subject: email.subject,
      contact_id: email.contactId,
      employee_id: user.id,
      parent_id: email.parent_id || email.id,
      body: textRef.current?.innerHTML + "<br><br>" + `<span style='color: gray;'>${email.content}</span>` || "",
      attachments: [...attachedFileData],
    };

    // remove empty cc, bcc, etc.
    cleanedEmailObj = cleanEmailObj(cleanedEmailObj);

    // Prepare FormData
    const formData = new FormData();

    // Append normal fields
    formData.append("to_email", cleanedEmailObj.to_email);
    if (cleanedEmailObj?.cc && cleanedEmailObj?.cc.length) {
      cleanedEmailObj?.cc.forEach((item: any) => {
        formData.append("cc[]", item);
      });
    }
    if (cleanedEmailObj?.bcc && cleanedEmailObj?.bcc.length) {
      cleanedEmailObj?.bcc.forEach((item: any) => {
        formData.append("bcc[]", item);
      });
    }
    // if (cleanedEmailObj.cc) formData.append("cc[]", cleanedEmailObj?.cc);
    // if (cleanedEmailObj.bcc) formData.append("bcc[]", cleanedEmailObj?.bcc);
    formData.append("subject", cleanedEmailObj.subject);
    formData.append("body", cleanedEmailObj.body);
    formData.append("contact_id", String(cleanedEmailObj.contact_id));
    console.log("contact_id", cleanedEmailObj.contact_id);
    formData.append("employee_id", String(cleanedEmailObj.employee_id));
    formData.append("parent_id", String(cleanedEmailObj.parent_id));
    formData.append("current_body", bodyText);
    formData.append("from_email_address", email.connected_email);

    // Append files (attachments[])
    if (cleanedEmailObj.attachments?.length) {
      cleanedEmailObj.attachments.forEach((file: any) => {
        formData.append("attachments[]", file);
      });
    }

    setLoading(true);
    try {
      await sendMail(formData);
      queryClient.invalidateQueries({ queryKey: contactKeys.emailLogs(email.contactId) });
      toast.success(t('contact.details.email_box.send_success'), { duration: 3000 });
      // setRequestEmailObj((prev: any) => resetObj(prev))
      setAttachedFileData([]);
      if (textRef.current) {
        textRef.current.textContent = "";
      }
    } catch (error) {
      toast.error(t('contact.details.email_box.send_failed'), { duration: 3000 });
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-4 border-t pt-4 bg-white rounded-b-xl shadow-xl p-5">
      {/* Editable area */}
      <div className="flex items-center gap-2 mb-3">
        <img src={blackReplayIcon} alt="" />
        <span className="font-semibold text-muted-foreground">{email.status === "SENT" ? email.emails.to : email?.email}</span>
      </div>
      <div
        ref={textRef}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={t("opportunity.email.body_text")}
        className="empty:before:content-[attr(data-placeholder)] 
                   empty:before:text-muted-foreground 
                   empty:before:pointer-events-none 
                   min-h-[200px] max-h-[400px] 
                   overflow-y-auto whitespace-pre-wrap 
                   break-words border rounded-md p-2"
        // onPaste={(e) => {
        //   e.preventDefault()
        //   e.stopPropagation()
        //   const text = e.clipboardData.getData("text/plain")
        //   document.execCommand("insertText", false, text)
        // }}
        onClick={(e) => {
          e.stopPropagation()
        }}
        onInput={(e: React.FormEvent<HTMLDivElement>) =>
          setBodyText(e.currentTarget.textContent || "")
        }
      ></div>

      {/* Attachments Preview */}
      <div className="mt-2 flex flex-wrap gap-2">
        {attachedFileData.map((file, index) => (
          <div
            key={index}
            className="flex items-center gap-2 bg-gray-100 border rounded-md px-3 py-1 text-sm shadow-sm"
          >
            <span className="truncate max-w-[150px]">{file.name}</span>
            <span className="text-gray-500 text-xs">
              ({Math.round(file.size / 1024)} KB)
            </span>
            <button
              onClick={() =>
                setAttachedFileData((prev) =>
                  prev.filter((_, i) => i !== index)
                )
              }
              className="ml-1 text-gray-500 hover:text-red-500"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="mt-3">
        <TextEditorToolbar targetRef={textRef} setFile={setAttachedFileData} />
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-2 mt-4 relative flex-wrap">
        <AiAssistanceButton textRef={textRef} setBodyText={setBodyText} body={bodyText} label={t("contact.details.email_box.smart_assist")} mode="reply" />
        <Button variant="outline" size="sm" onClick={() => setOpen(false)} className="flex items-center gap-2 px-8 py-[18px] shadow-sm bg-white">
          {t("common.cancel")}
        </Button>
        <Button size="sm" onClick={(e) => {
          e.stopPropagation()
          handleSentEmail()
        }} disabled={loading} className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2 px-8 py-[18px] shadow-sm">
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {t("contact.details.email_box.sending")}
            </>
          ) : (
            t("contact.details.email_box.send")
          )
          }
        </Button>
      </div>
    </div>
  )
}
