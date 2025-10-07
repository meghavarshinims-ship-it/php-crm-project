import { useRef, useState } from "react";
import { TextEditorToolbar } from "@/components/commonTextEditorToolbar/RichTextEditor";
import { composeEmail } from "@/api/emailApi";

interface ComposeEmailProps {
  onClose?: () => void;
}

const ComposeEmail: React.FC<ComposeEmailProps> = ({ onClose }) => {
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [toEmail, setToEmail] = useState("Daniel_hamilton@aol.com");
  const [ccEmail, setCcEmail] = useState("");
  const [bccEmail, setBccEmail] = useState("");
  const [showCcBcc, setShowCcBcc] = useState(false);
  const [subject, setSubject] = useState("");
  const textRef = useRef<HTMLDivElement>(null);

  // Send email
  const handleSend = async () => {
    const body = textRef.current?.innerHTML || "";

    const formData = new FormData();
    formData.append("to", toEmail);
    formData.append("cc", ccEmail);
    formData.append("bcc", bccEmail);
    formData.append("subject", subject);
    formData.append("body", body);

    // Append attachments as an array
    attachedFiles.forEach((file) => {
      formData.append(`attachments[]`, file);
    });

    try {
      await composeEmail(formData);
      alert("Email sent successfully!");

      // Reset form
      setToEmail("");
      setCcEmail("");
      setBccEmail("");
      setSubject("");
      if (textRef.current) textRef.current.innerHTML = "";
      setAttachedFiles([]);
      setShowCcBcc(false);

      onClose?.();
    } catch (error) {
      console.error(error);
      alert("Failed to send email.");
    }
  };

  // Remove a file
  const removeFile = (index: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="max-w-4xl mx-auto mt-10 p-4 border rounded-lg shadow-sm bg-white relative">
      {/* Close button */}
      <button
        onClick={onClose}
        className="absolute top-2 right-2 text-gray-500 hover:text-gray-800 font-bold text-lg"
      >
        ✖
      </button>

      {/* Header */}
      <div className="border-b p-3 bg-gray-50 text-sm text-gray-700 font-medium rounded-t-lg">
        New Message
      </div>

      {/* To field */}
      <div className="px-4 py-3 border-b flex justify-between items-center">
        <input
          type="email"
          placeholder="To"
          value={toEmail}
          onChange={(e) => setToEmail(e.target.value)}
          className="w-full outline-none text-sm text-gray-900 placeholder-gray-400"
        />
        <button
          onClick={() => setShowCcBcc((prev) => !prev)}
          className="text-xs text-blue-600 ml-4 whitespace-nowrap hover:underline"
        >
          {showCcBcc ? "Hide" : "Cc Bcc"}
        </button>
      </div>

      {/* Cc and Bcc */}
      {showCcBcc && (
        <div className="px-4 py-3 border-b space-y-2">
          <input
            type="email"
            placeholder="Cc"
            value={ccEmail}
            onChange={(e) => setCcEmail(e.target.value)}
            className="w-full outline-none text-sm text-gray-900 placeholder-gray-400"
          />
          <input
            type="email"
            placeholder="Bcc"
            value={bccEmail}
            onChange={(e) => setBccEmail(e.target.value)}
            className="w-full outline-none text-sm text-gray-900 placeholder-gray-400"
          />
        </div>
      )}

      {/* Subject */}
      <div className="px-4 py-3 border-b">
        <input
          type="text"
          placeholder="Subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="w-full outline-none text-sm text-gray-900 placeholder-gray-400"
        />
      </div>

      {/* Body */}
      <div
        ref={textRef}
        contentEditable
        className="px-4 py-3 min-h-[200px] border-b outline-none text-sm text-gray-900 placeholder-gray-400"
      />

      {/* Toolbar */}
      <TextEditorToolbar targetRef={textRef} setFile={setAttachedFiles} />

      {/* Show attached files */}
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

      {/* Footer */}
      <div className="flex items-center justify-between px-4 py-2 border-t">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => {
              setToEmail("");
              setCcEmail("");
              setBccEmail("");
              setSubject("");
              if (textRef.current) textRef.current.innerHTML = "";
              setAttachedFiles([]);
              setShowCcBcc(false);
            }}
            className="text-sm text-red-500 hover:text-red-700"
          >
            🗑️
          </button>
          <button
            onClick={handleSend}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded text-sm"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
};

export default ComposeEmail;
