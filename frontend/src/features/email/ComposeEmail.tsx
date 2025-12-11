
import React, { useRef, useState, useEffect } from "react";
import { TextEditorToolbar } from "@/components/commonTextEditorToolbar/RichTextEditor";
import { composeEmail, fetchContactEmails } from "@/api/emailApi";
import AiAssistanceButton from "@/components/commonAiAssistance/AiAssistanceButton";
import { SearchableDropdown, EmailOption } from "../email/Contactdrapdown";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next"


interface ComposeEmailProps {
  onClose?: () => void;
}

const ALLOWED_EXTENSIONS = [
  'pdf', 'docx', 'xlsx', 'pptx',
  'txt', 'csv',
  'jpg', 'jpeg', 'png', 'gif', 'webp'
]

const ComposeEmail: React.FC<ComposeEmailProps> = ({ onClose }) => {
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [bodyText, setBodyText] = useState("");
          const { t } = useTranslation();

  const [selectedTo, setSelectedTo] = useState<EmailOption | null>(null);
  const [selectedCc, setSelectedCc] = useState<EmailOption[]>([]);
  const [selectedBcc, setSelectedBcc] = useState<EmailOption[]>([]);

  const [subject, setSubject] = useState("");

  const [showCcBcc, setShowCcBcc] = useState<{ cc: boolean; bcc: boolean }>({
    cc: false,
    bcc: false,
  });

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
    setShowCcBcc({ cc: false, bcc: false });
    setBodyText("");
  };

  const handleSend = async () => {
    const hasTo =
      (Array.isArray(selectedTo) && selectedTo.length > 0) ||
      (!!selectedTo && typeof selectedTo === "object");

    if (!hasTo) {
      toast.error("Please add at least one recipient", { duration: 1000 });
      return;
    }

    if (!subject.trim()) {
      toast.error("Please add a subject", { duration: 1000 });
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

    attachedFiles.forEach((file) => {
      formData.append("attachments[]", file);
    });

    setIsSending(true);
    try {
      await composeEmail(formData);
      toast.success("Email sent successfully!", { duration: 1000 });
      resetForm();
      onClose?.();
    } catch (err) {
      console.error("Failed to send email:", err);
      toast.error("Failed to send email.", { duration: 1000 });
    } finally {
      setIsSending(false);
    }
  };

  const removeFile = (idx: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAttachmentFiles = (updater: File[] | ((prev: File[]) => File[])) => {
    setAttachedFiles((prev) => {
      const incomingFiles =
        typeof updater === 'function' ? updater(prev) : updater

      const validFiles: File[] = []
      const invalidFiles: string[] = []

      incomingFiles.forEach((file) => {
        const ext = file.name.split('.').pop()?.toLowerCase()
        if (ext && ALLOWED_EXTENSIONS.includes(ext)) {
          validFiles.push(file)
        } else {
          invalidFiles.push(file.name)
        }
      })

      if (invalidFiles.length) {
        toast.error(
          `Invalid file type:\n${invalidFiles.join(', ')}`,
          { duration: 2000 }
        )
      }

      return [...prev, ...validFiles]
    })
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

      <div className="border-b p-3 bg-gray-50 text-sm text-gray-700 font-medium">
       {t("inbox.new_inbox_message")}
      </div>
      <div className="px-4 py-2">
        <div className="flex items-center gap-2">
          {/* Label */}
          <span className="font-medium whitespace-nowrap">{t("inbox.to")}</span>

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
          <div className="flex items-center gap-2 ml-auto">
            <button
              onClick={() => setShowCcBcc((prev) => ({ ...prev, cc: true }))}
              className="text-xs font-medium text-gray-600 px-2 py-1 hover:underline"
              disabled={isSending}
            >
            {t("inbox.cc")}
            </button>

            <button
              onClick={() => setShowCcBcc((prev) => ({ ...prev, bcc: true }))}
              className="text-xs font-medium text-gray-600 px-2 py-1 hover:underline"
              disabled={isSending}
            >
              {t("inbox.bcc")}
            </button>
          </div>
          <hr className="mt-3 border-gray-300" />
        </div>
        <hr className="mt-3 border-gray-300" />

      </div>




      {/* --- CC Field --- */}
      {showCcBcc.cc && (
        <div className="px-4 py-2">

          {/* CC Row */}
          <div className="flex items-center gap-3">
            <span className="font-medium"> {t("inbox.cc")}:</span>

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
          </div>

          <hr className="mt-3 border-gray-300" />
        </div>
      )}





      {/* --- BCC Field --- */}
      {showCcBcc.bcc && (

        <div className="px-4 py-2">
          <div className=" flex items-center gap-3">
            <span className="font-medium"> {t("inbox.bcc")}:</span>
            <SearchableDropdown
              options={dropdownOptions}
              value={selectedBcc}
              onChange={(val) => setSelectedBcc(val as EmailOption[])}
              placeholder=""
              multiple={true}
              onSearch={(query) => fetchContactEmails({ search: query })}
            />
          </div>
          <hr className="mt-3 border-gray-300" />
        </div>
      )}


      {/* --- Subject --- */}
      <div className="px-4 py-3">
        <input
          type="text"
          placeholder={t("inbox.placeholder_subject")}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="w-full outline-none text-sm text-gray-900 placeholder-gray-400"
          disabled={isSending}
        />
        <hr className="mt-3 border-gray-300" />
      </div>

      {/* --- Email Body --- */}
      <div
        ref={textRef}
        contentEditable={!isSending}
        className="px-4 py-3 border-b outline-none text-sm text-gray-900 placeholder-gray-400 h-[60vh] overflow-auto"
      ></div>




      <TextEditorToolbar targetRef={textRef} setFile={handleAttachmentFiles} />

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
              t("inbox.sending")
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ComposeEmail;
