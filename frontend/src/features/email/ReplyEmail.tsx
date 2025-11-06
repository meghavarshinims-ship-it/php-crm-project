import { composeEmail, fetchContactEmails } from '@/api/emailApi';
import React, { useState, useEffect, useRef } from 'react';
import { SearchableDropdown } from './Contactdrapdown';
import { TextEditorToolbar } from '@/components/commonTextEditorToolbar/RichTextEditor';
import AiAssistanceButton from '@/components/commonAiAssistance/AiAssistanceButton';
import { toast } from 'sonner';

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

  // Initialize reply data
  useEffect(() => {
    // Set subject with "Re: " prefix
    const replySubject = originalEmail.subject.startsWith('Re: ')
      ? originalEmail.subject
      : `Re: ${originalEmail.subject}`;
    setSubject(replySubject);

    // Set the "To" field to the original sender
    const toOption: EmailOption = {
      id: 0, // You may need to fetch the actual contact ID
      value: originalEmail.from,
      label: originalEmail.fromName || originalEmail.from,
    };
    setSelectedTo(toOption);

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
  }, [originalEmail, replyType]);

  // Load contact options
  useEffect(() => {
    const loadContacts = async () => {
      try {
        const res = await fetchContactEmails({ limit: 50, search: "", page: 1 });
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

  const handleSend = async () => {
    const body = textRef.current?.innerHTML || "";

    const formData = new FormData();

    // Original email reference
    formData.append("parent_id", originalEmail?.parent_id?.toString() || originalEmail?.id.toString());
    // formData.append("original_email_id", originalEmail.id.toString());

    // Recipients
    formData.append("to_email", selectedTo?.value || "");
    if (selectedTo) {
      formData.append("contact_id", selectedTo.id.toString());
    }
    formData.append("cc", selectedCc.map((c) => c.value).join(","));
    formData.append("cc_contact_id", selectedCc.map((c) => c.id).join(","));
    formData.append("bcc", selectedBcc.map((b) => b.value).join(","));
    formData.append("bcc_contact_id", selectedBcc.map((b) => b.id).join(","));

    // Content
    formData.append("subject", subject);
    formData.append("body", body);

    // Attachments
    attachedFiles.forEach((file) => {
      formData.append("attachments[]", file);
    });

    try {
      await composeEmail(formData);
      // alert("Reply sent successfully!");
      toast.success("Reply sent successfully!", { duration: 3000 });

      // Reset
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
    }
  };

  const removeFile = (idx: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleDiscard = () => {
    onClose?.();
    setOpen?.(false);
  };

  const handleSearchContacts = async (query: string): Promise<EmailOption[]> => {
    try {
      const response = await fetchContactEmails({
        search: query,
        limit: 20,
        page: 1
      });

      // Transform your API response to EmailOption format
      return response.contacts.data.map((contact: any) => ({
        id: contact.id,
        value: contact.email,
        label: contact.name || contact.email,
      }));
    } catch (error) {
      console.error('Search error:', error);
      return [];
    }
  };

  return (
    <div className="max-w-4xl mx-auto mt-10 p-4 border rounded-lg shadow-sm bg-white relative flex flex-col h-[80vh]">
      <button
        onClick={handleDiscard}
        className="absolute top-2 right-2 text-gray-500 hover:text-gray-800 font-bold text-lg"
        aria-label="Close"
      >
        ✖
      </button>

      <div className="border-b p-3 bg-gray-50 text-sm text-gray-700 font-medium">
        {replyType === 'replyAll' ? 'Reply All' : 'Reply'}
      </div>

      {/* To */}
      <div className="px-4 py-3 border-b">
        <SearchableDropdown
          value={selectedTo}
          onChange={(val) => setSelectedTo(val as EmailOption | null)}
          placeholder="Add recipient"
          multiple={true}
          debounceMs={300}
          onSearch={handleSearchContacts}
        />
      </div>

      <div className="px-4 py-2">
        <button
          onClick={() => setShowCcBcc((prev) => !prev)}
          className="text-xs text-blue-600 hover:underline"
        >
          {showCcBcc ? "Hide Cc/Bcc" : "Show Cc/Bcc"}
        </button>
      </div>

      {showCcBcc && (
        <>
          <div className="px-4 py-3 border-b">
            <SearchableDropdown
              options={dropdownOptions}
              value={selectedCc}
              onChange={(val) => setSelectedCc(val as EmailOption[])}
              placeholder="Cc"
              multiple={true}
              onSearch={handleSearchContacts}
            />
          </div>
          <div className="px-4 py-3 border-b">
            <SearchableDropdown
              options={dropdownOptions}
              value={selectedBcc}
              onChange={(val) => setSelectedBcc(val as EmailOption[])}
              placeholder="Bcc"
              multiple={true}
              onSearch={handleSearchContacts}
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
        />
      </div>

      <div
        ref={textRef}
        contentEditable
        className="flex-1 px-4 py-3 border-b outline-none text-sm text-gray-900 overflow-auto"
        style={{ minHeight: '200px' }}
      />

      <TextEditorToolbar targetRef={textRef} setFile={setAttachedFiles} />

      {attachedFiles.length > 0 && (
        <div className="px-4 py-2 border-b space-y-1">
          {attachedFiles.map((file, idx) => (
            <div key={idx} className="flex justify-between items-center text-sm">
              <span>{file.name}</span>
              <button
                onClick={() => removeFile(idx)}
                className="text-red-500 hover:text-red-700"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="border-t px-4 py-2 mt-auto">
        <div className="flex justify-end items-center space-x-4">
          <button
            onClick={handleDiscard}
            className="text-sm text-red-500 hover:text-red-700"
          >
            🗑️ Discard
          </button>
          <AiAssistanceButton
            textRef={textRef}
            setBodyText={setBodyText}
            body={bodyText}
          />
          <button
            onClick={handleSend}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded text-sm"
          >
            Send Reply
          </button>
        </div>
      </div>
    </div>
  );
};