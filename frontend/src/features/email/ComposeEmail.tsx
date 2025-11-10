"use client";

import React, { useRef, useState, useEffect } from "react";
import { TextEditorToolbar } from "@/components/commonTextEditorToolbar/RichTextEditor";
import { composeEmail, fetchContactEmails } from "@/api/emailApi";
import AiAssistanceButton from "@/components/commonAiAssistance/AiAssistanceButton";
import { SearchableDropdown, EmailOption } from "../email/Contactdrapdown";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ComposeEmailProps {
  onClose?: () => void;
}

const ComposeEmail: React.FC<ComposeEmailProps> = ({ onClose }) => {
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [bodyText, setBodyText] = useState("");

  const [selectedTo, setSelectedTo] = useState<EmailOption | null>(null);
  const [selectedCc, setSelectedCc] = useState<EmailOption[]>([]);
  const [selectedBcc, setSelectedBcc] = useState<EmailOption[]>([]);

  const [subject, setSubject] = useState("");
  const [showCcBcc, setShowCcBcc] = useState(false);

  const [dropdownOptions, setDropdownOptions] = useState<EmailOption[]>([]);
  const [isSending, setIsSending] = useState(false);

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

  const resetForm = () => {
    setSelectedTo(null);
    setSelectedCc([]);
    setSelectedBcc([]);
    setSubject("");
    if (textRef.current) textRef.current.innerHTML = "";
    setAttachedFiles([]);
    setShowCcBcc(false);
    setBodyText("");
  };

  // const handleSend = async () => {
  //   if (!selectedTo?.value) {
  //     toast.error("Please add at least one recipient");
  //     return;
  //   }

  //   if (!subject.trim()) {
  //     toast.error("Please add a subject");
  //     return;
  //   }

  //   const body = textRef.current?.innerHTML || "";

  //   const formData = new FormData();
  //   if (Array.isArray(selectedTo)) {
  //     const toArray = selectedTo.map((c) => c.value);
  //     formData.append("to_email", toArray.join(","));
  //     formData.append("contact_id", selectedTo.map((c) => c.id).join(","));
  //   } else {
  //     formData.append("to_email", selectedTo?.value || "");
  //     formData.append("contact_id", selectedTo.id.toString());
  //   }
  //   formData.append("cc", selectedCc.map((c) => c.value).join(","));
  //   formData.append("cc_contact_id", selectedCc.map((c) => c.id).join(","));
  //   formData.append("bcc", selectedBcc.map((b) => b.value).join(","));
  //   formData.append("bcc_contact_id", selectedBcc.map((b) => b.id).join(","));
  //   formData.append("subject", subject);
  //   formData.append("body", body);

  //   attachedFiles.forEach((file) => {
  //     formData.append("attachments[]", file);
  //   });

  //   setIsSending(true);
  //   try {
  //     await composeEmail(formData);
  //     toast.success("Email sent successfully!", { duration: 3000 });
  //     resetForm();
  //     onClose?.();
  //   } catch (err) {
  //     console.error("Failed to send email:", err);
  //     toast.error("Failed to send email.", { duration: 3000 });
  //   } finally {
  //     setIsSending(false);
  //   }
  // };

  const handleSend = async () => {
    // --- Basic validation ---
    const hasTo =
      (Array.isArray(selectedTo) && selectedTo.length > 0) ||
      (!!selectedTo && typeof selectedTo === "object");
    const hasCc = selectedCc.length > 0;
    const hasBcc = selectedBcc.length > 0;

    if (!hasTo || (!hasCc && !hasBcc)) {
      toast.error("Please add a recipient", { duration: 3000 });
      return;
    }

    if (!subject.trim()) {
      toast.error("Please add a subject");
      return;
    }

    const body = textRef.current?.innerHTML || "";
    const formData = new FormData();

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

    // --- Add other fields ---
    formData.append("subject", subject);
    formData.append("body", body);

    attachedFiles.forEach((file) => {
      formData.append("attachments[]", file);
    });

    // --- Send logic ---
    setIsSending(true);
    try {
      await composeEmail(formData);
      toast.success("Email sent successfully!", { duration: 3000 });
      resetForm();
      onClose?.();
    } catch (err) {
      console.error("Failed to send email:", err);
      toast.error("Failed to send email.", { duration: 3000 });
    } finally {
      setIsSending(false);
    }
  };

  const removeFile = (idx: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <div className="max-w-4xl mx-auto p-4 border rounded-lg shadow-sm bg-white relative flex flex-col h-full">
      <button
        onClick={onClose}
        className="absolute top-2 right-2 text-gray-500 hover:text-gray-800 font-bold text-lg"
        aria-label="Close"
        disabled={isSending}
      >
        ✖
      </button>

      <div className="border-b p-3 bg-gray-50 text-sm text-gray-700 font-medium">
        New Message
      </div>

      {/* To */}
      <div className="px-4 py-2">
        <SearchableDropdown
          options={dropdownOptions}
          value={selectedTo}
          onChange={(val) => setSelectedTo(val as EmailOption | null)}
          placeholder="To"
          multiple={true}
          debounceMs={300}
          onSearch={(query) => fetchContactEmails({ search: query })}
        />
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
        className="flex-1 px-4 py-3 border-b outline-none text-sm text-gray-900 placeholder-gray-400"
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
                disabled={isSending}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="border-t px-4 py-2 mt-auto">
        <div className="flex justify-end items-center space-x-4">
          <Button
            variant={'ghost'}
            onClick={resetForm}
            className="text-sm border"
            disabled={isSending}
          >
            Discard
          </Button>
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

export default ComposeEmail;