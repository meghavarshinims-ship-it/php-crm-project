import { composeEmail, fetchContactEmails, getConnectedAccounts } from '@/api/emailApi';
import React, { useState, useEffect, useRef } from 'react';
import { SearchableDropdown } from './Contactdrapdown';
import { TextEditorToolbar } from '@/components/commonTextEditorToolbar/RichTextEditor';
import AiAssistanceButton from '@/components/commonAiAssistance/AiAssistanceButton';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import {
  FileText,
  FileSpreadsheet,
  FileImage,
  FileText as FileDoc,
  FileArchive,
  File,
} from "lucide-react"
import { Skeleton } from '@/components/ui/skeleton';

// Types
interface EmailOption {
  id: number;
  value: string;
  label: string;
}

interface OriginalEmail {
  id: number;
  from: string;
  fromName?: string;
  to: string;
  cc?: string[];
  subject: string;
  body: string;
  date: string;
  messageId?: string;
  attachments?: { name: string; size: string }[]
  inbox_formatted_received_at?: string | null
  inbox_formatted_sent_at?: string | null
  employee?: any
  parent_id?: number | any
  contact?: any
  contact_id?: number
  to_email: string
  connected_email: string;
}

interface ReplyEmailProps {
  originalEmail: OriginalEmail;
  onClose?: () => void;
  replyType?: 'reply' | 'replyAll';
  open?: boolean
  setOpen?: (open: boolean) => void
}

export const ReplyEmail: React.FC<ReplyEmailProps> = ({
  originalEmail,
  onClose,
  replyType = 'reply',
  open = false,
  setOpen
}) => {
  if (!open) {
    return null
  }
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [bodyText, setBodyText] = useState("");

  const [selectedTo, setSelectedTo] = useState<EmailOption | null>(null);
  const [selectedCc, setSelectedCc] = useState<EmailOption[]>([]);
  const [selectedBcc, setSelectedBcc] = useState<EmailOption[]>([]);

  const [subject, setSubject] = useState("");
  const [showCcBcc, setShowCcBcc] = useState(false);

  const [dropdownOptions, setDropdownOptions] = useState<EmailOption[]>([]);

  const textRef = useRef<HTMLDivElement>(null);
  const [isSending, setIsSending] = useState(false);
  const [fromEmailLoading, setFromEmailLoading] = useState(true);
  // const [fromEmailAccounts, setFromEmailAccounts] = useState<any[]>([])
  const [fromEmail, setFromEmail] = useState<string>("");

  // Initialize reply data
  useEffect(() => {
    // Set subject with "Re: " prefix
    const replySubject = originalEmail.subject.startsWith('Re: ')
      ? originalEmail.subject
      : `Re: ${originalEmail.subject}`;
    setSubject(replySubject);

    if (originalEmail.to_email) {
      setSelectedTo({
        id: originalEmail.contact_id || 0,
        value: originalEmail.to_email,
        label: originalEmail.to_email,
      });
    }

    if (originalEmail.connected_email) {
      setFromEmail(originalEmail.connected_email);
    }

    // For "Reply All", include CC recipients
    if (replyType === 'replyAll' && originalEmail.cc && originalEmail.cc.length > 0) {
      const ccOptions: EmailOption[] = originalEmail.cc.map((email, idx) => ({
        id: idx + 1,
        value: email,
        label: email,
      }));
      setSelectedCc(ccOptions);
      setShowCcBcc(true);
    }

    // Add original email content as quoted text
    if (textRef.current) {
      const quotedContent = formatQuotedEmail(originalEmail);
      textRef.current.innerHTML = `<br><br>${quotedContent}`;
    }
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
    const loadFromEmail = async () => {
      try {
        setFromEmailLoading(true)

        const accounts = await getConnectedAccounts()
        if (!accounts || accounts.length === 0) return

        // setFromEmailAccounts(accounts)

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
  }, [originalEmail, replyType]);

  // Load contact options
  // useEffect(() => {
  //   const loadContacts = async () => {
  //     try {
  //       const res = await fetchContactEmails({ limit: 3, search: "", page: 1 });
  //       const contactsArray = res.contacts?.data ?? [];
  //       const opts: EmailOption[] = contactsArray.map((c: any) => ({
  //         id: c.id,
  //         value: c.email,
  //         label: c.display_text || `${c.name}`,
  //       }));
  //       setDropdownOptions(opts);
  //     } catch (err) {
  //       console.error("Failed to load contact options:", err);
  //     }
  //   };
  //   loadContacts();
  //   const loadFromEmail = async () => {
  //     try {
  //       setFromEmailLoading(true)

  //       const accounts = await getConnectedAccounts()
  //       if (!accounts || accounts.length === 0) return

  //       setFromEmailAccounts(accounts)

  //       // 🔥 Active first, fallback to first
  //       const active =
  //         accounts.find((acc: any) => acc.isActive === 1) ?? accounts[0]

  //       setFromEmail(active.connected_account)
  //     } catch (err) {
  //       console.error("Failed to load connected accounts:", err)
  //     } finally {
  //       setFromEmailLoading(false)
  //     }
  //   }

  //   loadFromEmail()
  // }, []);

  const formatQuotedEmail = (email: OriginalEmail): string => {
    const date = email.inbox_formatted_received_at
      ? email.inbox_formatted_received_at?.split(" ")[1] || ""
      : email.inbox_formatted_sent_at?.split(" ")[1] || "";
    return `
      <div style="border-left: 3px solid #ccc; padding-left: 10px; margin-top: 20px; color: #666;">
        <p style="margin: 0; font-size: 12px;">
          <strong style="font-style: italic;">On ${date}, ${email.employee?.first_name || email.fromName || email.from} <span style="font-style: normal;">wrote:</span></strong>
        </p>
        <div style="margin-top: 8px;">
          ${email.body}
        </div>
      </div>
    `;
  };

  // const handleSend = async () => {
  //   const body = textRef.current?.innerHTML || "";

  //   const formData = new FormData();

  //   // Original email reference
  //   formData.append("parent_id", originalEmail?.parent_id?.toString() || originalEmail?.id.toString());
  //   // formData.append("original_email_id", originalEmail.id.toString());

  //   if (Array.isArray(selectedTo)) {
  //     const toArray = selectedTo.map((c) => c.value);
  //     formData.append("to_email", toArray.join(","));
  //     formData.append("contact_id", selectedTo.map((c) => c.id).join(","));
  //   } else {
  //     formData.append("to_email", selectedTo?.value || "");
  //     formData.append("contact_id", originalEmail?.contact?.id || "");
  //   }
  //   formData.append("cc", selectedCc.map((c) => c.value).join(","));
  //   formData.append("cc_contact_id", selectedCc.map((c) => c.id).join(","));
  //   formData.append("bcc", selectedBcc.map((b) => b.value).join(","));
  //   formData.append("bcc_contact_id", selectedBcc.map((b) => b.id).join(","));

  //   // Content
  //   formData.append("subject", subject);
  //   formData.append("body", body);

  //   // Attachments
  //   attachedFiles.forEach((file) => {
  //     formData.append("attachments[]", file);
  //   });

  //   try {
  //     await composeEmail(formData);
  //     // alert("Reply sent successfully!");
  //     toast.success("Reply sent successfully!", { duration: 3000 });

  //     // Reset
  //     setSelectedTo(null);
  //     setSelectedCc([]);
  //     setSelectedBcc([]);
  //     setSubject("");
  //     if (textRef.current) textRef.current.innerHTML = "";
  //     setAttachedFiles([]);
  //     setShowCcBcc(false);
  //     onClose?.();
  //   } catch (err) {
  //     console.error("Failed to send reply:", err);
  //     toast.error("Failed to send reply!", { duration: 3000 });
  //   }
  // };

  const handleSend = async () => {
    // --- Basic validation ---
    const hasTo =
      (Array.isArray(selectedTo) && selectedTo.length > 0) ||
      (!!selectedTo && typeof selectedTo === "object");
    const hasCc = selectedCc.length > 0;
    const hasBcc = selectedBcc.length > 0;

    if (!hasTo && !hasCc && !hasBcc) {
      toast.error("Please add at least one recipient", { duration: 3000 });
      return;
    }

    if (!subject.trim()) {
      toast.error("Please add a subject", { duration: 3000 });
      return;
    }

    const body = textRef.current?.innerHTML || "";
    const formData = new FormData();

    // --- Add reference to original email ---
    formData.append(
      "parent_id",
      originalEmail?.parent_id?.toString() || originalEmail?.id?.toString() || ""
    );

    // --- Helper to append recipients uniformly ---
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

    // --- Add recipients ---
    appendRecipients("to_email", "contact_id", selectedTo);
    appendRecipients("cc[]", "cc_contact_id", selectedCc);
    appendRecipients("bcc[]", "bcc_contact_id", selectedBcc);
    formData.append("from_email_address", fromEmail);

    // --- Add other fields ---
    formData.append("subject", subject);
    formData.append("body", body);

    // --- Attachments ---
    attachedFiles.forEach((file) => {
      formData.append("attachments[]", file);
    });

    // --- Send logic ---
    setIsSending(true);
    try {
      await composeEmail(formData);
      toast.success("Reply sent successfully!", { duration: 3000 });

      // --- Reset form fields ---
      setSelectedTo(null);
      setSelectedCc([]);
      setSelectedBcc([]);
      setSubject("");
      if (textRef.current) textRef.current.innerHTML = "";
      setAttachedFiles([]);
      setShowCcBcc(false);
      onClose?.();
    } catch (err) {
      console.error("Failed to send reply:", err);
      toast.error("Failed to send reply!", { duration: 3000 });
    } finally {
      setIsSending(false);
    }
  };

  const removeFile = (idx: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleDiscard = () => {
    onClose?.();
    setOpen?.(false);
  };

  const ALLOWED_EXTENSIONS = [
    'pdf', 'docx', 'xlsx', 'pptx',
    'txt', 'csv',
    'jpg', 'jpeg', 'png', 'gif', 'webp'
  ]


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
    <div className="mx-auto p-0 overflow-hidden border rounded-lg shadow-sm bg-white relative flex flex-col">
      <button
        onClick={handleDiscard}
        className="absolute top-2 right-3 text-gray-400 hover:text-gray-800 font-small text-md"
        aria-label="Close"
        title="Close"
        disabled={isSending}
      >
        ✖
      </button>

      <div className="border-b p-3 bg-gray-50 text-sm text-gray-700 font-medium">
        {replyType === 'replyAll' ? 'Reply All' : 'Reply'}
      </div>

      <div className="flex items-center gap-0 py-2">
        {fromEmailLoading ? (
          <Skeleton className="h-8 w-full rounded-md" />
        ) : (
          <div className="flex items-center gap-2 px-4 py-2 border-b w-full">
            <span className="text-md font-medium text-gray-500 whitespace-nowrap">
              From:
            </span>

            <span className="bg-gray-100 px-2 py-1 rounded text-gray-800 text-sm">
              {fromEmail}
            </span>
          </div>
        )}
      </div>

      {/* To */}
      <div className="px-4 py-3 border-b">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-gray-500 font-medium">To:</span>

          <span className="bg-gray-100 px-2 py-1 rounded text-gray-800">
            {selectedTo?.label}
          </span>
        </div>
      </div>

      <div className="px-4 py-2">
        <button
          onClick={() => setShowCcBcc((prev) => !prev)}
          className="text-xs text-blue-600 hover:underline"
          disabled={isSending}
        >
          {showCcBcc ? "Hide Cc/Bcc" : "Show Cc/Bcc"}
        </button>
      </div>

      {showCcBcc && (
        <>
          <div className="px-4 py-2">
            <SearchableDropdown
              options={dropdownOptions}
              value={selectedCc}
              onChange={(val) => setSelectedCc(val as EmailOption[])}
              placeholder="Cc"
              multiple={true}
              onSearch={(query) => fetchContactEmails({ search: query })}
            />
          </div>
          <div className="px-4 py-2">
            <SearchableDropdown
              options={dropdownOptions}
              value={selectedBcc}
              onChange={(val) => setSelectedBcc(val as EmailOption[])}
              placeholder="Bcc"
              multiple={true}
              onSearch={(query) => fetchContactEmails({ search: query })}
            />
          </div>
        </>
      )}

      <div className="px-4 py-3 border-b">
        <input
          type="text"
          placeholder="Subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="w-full outline-none text-sm text-gray-900 placeholder-gray-400"
          disabled={isSending}
        />
      </div>

      <div
        ref={textRef}
        contentEditable={!isSending}
        className="flex-1 px-4 py-3 border-b outline-none text-sm text-gray-900 overflow-auto"
        style={{ minHeight: '200px' }}
      />

      <TextEditorToolbar targetRef={textRef} setFile={handleAttachmentFiles} />

      {attachedFiles.length > 0 && (
        <div className="px-3 py-2 border-b space-y-1">
          {attachedFiles.map((file, idx) => (
            <div key={idx} className="flex justify-between items-center text-sm mb-1">
              <div className="flex items-center gap-2">
                {getFileIcon(file.name)}
                <span className="truncate">{file.name}</span>
              </div>
              <button
                onClick={() => removeFile(idx)}
                className="text-red-500 hover:text-red-700"
                disabled={isSending}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="border-t px-4 py-4 mt-auto">
        <div className="flex justify-end items-center space-x-4">
          {/* <Button
          variant={'ghost'}
            onClick={handleDiscard}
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
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded text-sm"
          >
            {isSending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Sending...
              </>
            ) : (
              "Send"
            )}
          </button>
        </div>
      </div>
    </div>
  );
};