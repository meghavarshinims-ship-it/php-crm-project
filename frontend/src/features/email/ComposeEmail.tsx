
import React, { useRef, useState, useEffect } from "react";
import { TextEditorToolbar } from "@/components/commonTextEditorToolbar/RichTextEditor";
import { composeEmail, fetchContactEmails, getConnectedAccounts } from "@/api/emailApi";
import AiAssistanceButton from "@/components/commonAiAssistance/AiAssistanceButton";
import { SearchableDropdown, EmailOption } from "../email/Contactdrapdown";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next"
import GmailIcon from "@/assets/softwareIntegration/GmailIcon.svg"
import OutlookIcon from "@/assets/softwareIntegration/OutlookIcon.svg"
import SmtpIcon from "@/assets/softwareIntegration/SmtpIcon.svg"

import {
  FileText,
  FileSpreadsheet,
  FileImage,
  FileText as FileDoc,
  FileArchive,
  File,
  X,
} from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface ComposeEmailProps {
  onClose?: () => void;
}

const ALLOWED_EXTENSIONS = [
  'pdf', 'docx', 'xlsx', 'pptx',
  'txt', 'csv',
  'jpg', 'jpeg', 'png', 'gif', 'webp'
]

export const getProviderIcon = (provider?: string) => {
  if (!provider) return null

  const normalized = provider.toLowerCase()

  if (normalized.includes("gmail")) {
    return <img src={GmailIcon} alt="Gmail" className="w-4 h-4" />
  }

  if (normalized.includes("outlook")) {
    return <img src={OutlookIcon} alt="Outlook" className="w-4 h-4" />
  }

  if (normalized.includes("smtp") || normalized.includes("imap_smtp")) {
    return <img src={SmtpIcon} alt="SMTP" className="w-4 h-4" />
  }

  return null
}

const ComposeEmail: React.FC<ComposeEmailProps> = ({ onClose }) => {
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [bodyText, setBodyText] = useState("");
  const { t } = useTranslation();

  const [selectedTo, setSelectedTo] = useState<EmailOption | null>(null);
  const [selectedCc, setSelectedCc] = useState<EmailOption[]>([]);
  const [selectedBcc, setSelectedBcc] = useState<EmailOption[]>([]);
  const [subject, setSubject] = useState("");
  const [fromEmail, setFromEmail] = useState<string>("");
  const [fromEmailAccounts, setFromEmailAccounts] = useState<any[]>([])

  const [showCcBcc, setShowCcBcc] = useState<{ cc: boolean; bcc: boolean }>({
    cc: false,
    bcc: false,
  });

  const [dropdownOptions, setDropdownOptions] = useState<EmailOption[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [fromEmailLoading, setFromEmailLoading] = useState(true);
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadContacts = async () => {
      try {
        const res = await fetchContactEmails({ limit: 3, search: "", page: 1 });
        const contactsArray = res.contacts?.data ?? [];
        const opts: EmailOption[] = contactsArray.map((c: any) => ({
          id: c.id,
          value: c.email,
          label: c.display_text || `${c.name}`,
        }));
        setDropdownOptions(opts);
      } catch (err) {
        console.error("Failed to load contact options:", err);
      }
    };
    loadContacts();
  }, []);

  useEffect(() => {
    const loadFromEmail = async () => {
      try {
        setFromEmailLoading(true)

        const accounts = await getConnectedAccounts()
        if (!accounts || accounts.length === 0) return

        setFromEmailAccounts(accounts)

        // 🔥 Active first, fallback to first
        const active =
          accounts.find((acc: any) => acc.isActive === 1) ?? accounts[0]

        setFromEmail(active.connected_account)
      } catch (err) {
        console.error("Failed to load connected accounts:", err)
      } finally {
        setFromEmailLoading(false)
      }
    }

    loadFromEmail()
  }, [])

  const resetForm = () => {
    setSelectedTo(null);
    setSelectedCc([]);
    setSelectedBcc([]);
    setSubject("");
    if (textRef.current) textRef.current.innerHTML = "";
    setAttachedFiles([]);
    setShowCcBcc({ cc: false, bcc: false });
    setBodyText("");
  };

  const handleSend = async () => {
    const hasTo =
      (Array.isArray(selectedTo) && selectedTo.length > 0) ||
      (!!selectedTo && typeof selectedTo === "object");

    if (!hasTo) {
      toast.error(t("contact.details.email_box.validation_add_recipient"), { duration: 2000 });
      return;
    }

    if (!subject.trim()) {
      toast.error(t("contact.details.email_box.validation_add_subject"), { duration: 2000 });
      return;
    }

    const body = textRef.current?.innerHTML || "";
    const formData = new FormData();

    const appendRecipients = (
      keyEmail: string,
      keyId: string,
      value: any | any[]
    ) => {
      const items = Array.isArray(value) ? value : value ? [value] : [];
      const emails = items.map((i) => i.value).filter(Boolean);
      const ids = items.map((i) => i.id).filter(Boolean);

      emails.forEach((email) => formData.append(keyEmail, email));
      ids.forEach((id) => formData.append(keyId, id.toString()));
    };

    appendRecipients("to_email", "contact_id", selectedTo);
    appendRecipients("cc[]", "cc_contact_id", selectedCc);
    appendRecipients("bcc[]", "bcc_contact_id", selectedBcc);

    formData.append("subject", subject);
    formData.append("body", body);
    formData.append("from_email_address", fromEmail);

    attachedFiles.forEach((file) => {
      formData.append("attachments[]", file);
    });

    setIsSending(true);
    try {
      await composeEmail(formData);
      toast.success(t("contact.details.email_box.email_sent_successfully"), { duration: 1000 });
      resetForm();
      onClose?.();
    } catch (_) {
      toast.error(t("contact.details.email_box.send_failed"), { duration: 1000 });
    } finally {
      setIsSending(false);
    }
  };

  const removeFile = (idx: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAttachmentFiles = (
    input: File[] | ((prev: File[]) => File[])
  ) => {
    // ✅ Normalize input → File[]
    const files: File[] = Array.isArray(input)
      ? input
      : input([]) // extract ONLY newly added files

    if (!files.length) return

    const validFiles: File[] = []
    const invalidFiles: string[] = []

    files.forEach((file) => {
      const ext = file.name.split(".").pop()?.toLowerCase()
      if (ext && ALLOWED_EXTENSIONS.includes(ext)) {
        validFiles.push(file)
      } else {
        invalidFiles.push(file.name)
      }
    })

    if (invalidFiles.length) {
      toast.error(
        `Invalid file type:\n${invalidFiles.join(", ")}`,
        { duration: 5000 }
      )
    }

    if (!validFiles.length) return

    setAttachedFiles((prev) => {
      const existing = new Set(prev.map(f => `${f.name}-${f.size}`))

      const unique = validFiles.filter(
        f => !existing.has(`${f.name}-${f.size}`)
      )

      // ✅ FLATTEN correctly
      return [...prev, ...unique]
    })
  }

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split(".").pop()?.toLowerCase()

    switch (ext) {
      case "pdf":
      case "doc":
      case "docx":
      case "txt":
        return <FileDoc className="w-4 h-4 text-blue-600" />

      case "xls":
      case "xlsx":
      case "csv":
        return <FileSpreadsheet className="w-4 h-4 text-green-600" />

      case "ppt":
      case "pptx":
        return <FileText className="w-4 h-4 text-orange-600" />

      case "jpg":
      case "jpeg":
      case "png":
      case "gif":
      case "webp":
        return <FileImage className="w-4 h-4 text-purple-600" />

      case "zip":
      case "rar":
        return <FileArchive className="w-4 h-4 text-yellow-600" />

      default:
        return <File className="w-4 h-4 text-gray-500" />
    }
  }


  return (
    <div className="mx-auto border border-l-transparent border-t-transparent shadow-sm bg-white relative flex flex-col h-full max-h-[calc(100vh-75px)] overflow-auto">
      <button
        onClick={onClose}
        className="absolute top-2 right-[15px] text-gray-400 hover:text-gray-800 font-medium text-md"
        aria-label="Close"
        disabled={isSending}
      >
        ✖
      </button>

      <div className="border-b p-3 bg-gray-100 text-sm font-semibold">
        {t("inbox.new_inbox_message")}
      </div>

      {/* <div className="flex items-center gap-2 px-4 py-2">
        <span className="font-small text-gray-400 whitespace-nowrap">
          From:
        </span> */}

      <div className="flex items-center gap-3 px-4 py-2">
        <span className="text-sm text-gray-500 whitespace-nowrap">
          {t("inbox.from")}:
        </span>

        {fromEmailLoading ? (
          <Skeleton className="h-8 w-full rounded-md" />
        ) : (
          <Select
            value={fromEmail}
            onValueChange={(value) => setFromEmail(value)}
          >
            <SelectTrigger className="w-full !h-[32px] border-[#e2e8f0] text-sm">
              <SelectValue placeholder={t('contact.details.sms.select_from_email')}>
                <div className="flex items-center gap-2">
                  {getProviderIcon(
                    fromEmailAccounts.find(acc => acc.connected_account === fromEmail)?.provider
                  )}
                  <span>{fromEmail}</span>
                </div>
              </SelectValue>
            </SelectTrigger>

            <SelectContent>
              {fromEmailAccounts.map((acc: any) => (
                <SelectItem
                  key={acc.id}
                  value={acc.connected_account}
                  className="cursor-pointer text-md"
                >
                  <div className="flex items-center gap-2">
                    {getProviderIcon(acc.provider)}

                    <span
                      className={acc.isActive === 1 ? "font-semibold" : "font-normal"}
                    >
                      {acc.connected_account}
                    </span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
      {/* </div> */}

      <div className="px-4 py-2 border-b-2 pb-2 mx-4 border-gray-100">
        <div className="flex items-center gap-3">
          {/* Label */}
          <span className="font-medium whitespace-nowrap text-sm text-gray-500">{t("inbox.to")}:</span>

          {/* Dropdown */}
          <div className="flex-1">
            <SearchableDropdown
              options={dropdownOptions}
              value={selectedTo}
              onChange={(val) => setSelectedTo(val as EmailOption | null)}
              placeholder=""
              multiple={true}
              debounceMs={300}
              onSearch={(query) => fetchContactEmails({ search: query })}
            />
          </div>

          {/* CC / BCC Buttons */}
          <div className="flex items-center gap-5">
            <p
              onClick={() => setShowCcBcc((prev) => ({ ...prev, cc: !prev.cc }))}
              className="text-muted-foreground cursor-pointer hover:text-gray-800 text-sm"
            >
              Cc
            </p>

            <p
              onClick={() => setShowCcBcc((prev) => ({ ...prev, bcc: !prev.bcc }))}
              className="text-muted-foreground cursor-pointer hover:text-gray-800 text-sm"
            >
              Bcc
            </p>
          </div>
        </div>
      </div>



      {/* --- CC Field --- */}
      {showCcBcc.cc && (
        <div className="px-4 py-2 border-b-2 pb-2 mx-4 border-gray-100">
          <div className="flex items-center gap-3">
            <span className="font-medium text-sm text-gray-500 w-[30px]"> {t("inbox.cc")}:</span>
            <div className="flex-1">
              <SearchableDropdown
                options={dropdownOptions}
                value={selectedCc}
                onChange={(val) => setSelectedCc(val as EmailOption[])}
                placeholder=""
                multiple={true}
                onSearch={(query) => fetchContactEmails({ search: query })}
              />
            </div>
            <button
              onClick={() => {
                setShowCcBcc((prev) => ({ ...prev, cc: false }));
                setSelectedCc([]);
              }}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* --- BCC Field --- */}
      {showCcBcc.bcc && (
        <div className="px-4 py-2 border-b-2 pb-2 mx-4 border-gray-100">
          <div className=" flex items-center gap-3">
            <span className="font-medium text-sm text-gray-500 w-[30px]"> {t("inbox.bcc")}:</span>
            <div className="flex-1">
              <SearchableDropdown
                options={dropdownOptions}
                value={selectedBcc}
                onChange={(val) => setSelectedBcc(val as EmailOption[])}
                placeholder=""
                multiple={true}
                onSearch={(query) => fetchContactEmails({ search: query })}
              />
            </div>
            <button
              onClick={() => {
                setShowCcBcc((prev) => ({ ...prev, bcc: false }));
                setSelectedBcc([]);
              }}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}


      {/* --- Subject --- */}
      <div className="px-4 py-3 border-b-2 pb-2 mx-4 border-gray-100">
        <input
          type="text"
          placeholder={t("inbox.placeholder_subject")}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="w-full outline-none text-sm text-gray-900 placeholder-gray-400 bg-transparent border-none focus:ring-0"
          disabled={isSending}
        />
      </div>

      {/* --- Email Body --- */}
      <div
        ref={textRef}
        contentEditable={!isSending}
        className="mx-4 mt-4 px-2 py-2 border rounded-md outline-none text-sm text-gray-900 placeholder-gray-400 h-[60vh] overflow-auto empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground empty:before:pointer-events-none whitespace-pre-wrap break-words"
        suppressContentEditableWarning
        data-placeholder={t("contact.details.email_box.body_text")}
      ></div>




      <TextEditorToolbar targetRef={textRef} setFile={handleAttachmentFiles} />

      {attachedFiles.length > 0 && (
        <div className="px-3 py-2 border-b space-y-1">
          {attachedFiles.map((file, idx) => (
            <div key={idx} className="flex justify-between items-center text-sm mb-2">
              <div className="flex items-center gap-2">
                {getFileIcon(file.name)}
                <span className="truncate">{file.name}</span>
              </div>
              <button
                onClick={() => removeFile(idx)}
                className="text-red-500 hover:text-red-700"
                disabled={isSending}
              >
                {t("inbox.remove_button")}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* --- Footer Buttons --- */}
      <div className="border-t px-4 py-3 mt-auto">
        <div className="flex justify-end items-center space-x-4">
          {/* <Button
            variant={"ghost"}
            onClick={resetForm}
            className="text-sm border"
            disabled={isSending}
          >
            Discard
          </Button> */}

          <AiAssistanceButton
            textRef={textRef}
            setBodyText={setBodyText}
            body={bodyText}
          />

          <button
            onClick={handleSend}
            disabled={isSending}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded text-sm flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {t("inbox.sending")}
              </>
            ) : (
              t("contact.details.email_box.send")
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ComposeEmail;
