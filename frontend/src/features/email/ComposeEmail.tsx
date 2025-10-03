import { useRef, useState } from "react";
import { TextEditorToolbar } from "@/components/commonTextEditorToolbar/RichTextEditor";

const ComposeEmail = () => {
  const [attachedFiles, setAttachedFiles] = useState<any[]>([]);
  const [toEmail, setToEmail] = useState("Daniel_hamilton@aol.com");
  const [subject, setSubject] = useState("");
  const textRef = useRef<HTMLDivElement>(null);

  const handleSend = () => {
    // Get the body text from the contentEditable div
    const body = textRef.current?.innerHTML || "";

    // Show popup
    alert(
      `To: ${toEmail}\nSubject: ${subject}\nBody: ${body}\nAttachments: ${attachedFiles.length}`
    );

    // Reset form if needed
    setToEmail("");
    setSubject("");
    if (textRef.current) textRef.current.innerHTML = "";
    setAttachedFiles([]);
  };

  return (
    <div className="max-w-4xl mx-auto mt-10 p-4 border rounded-lg shadow-sm bg-white">
      {/* Header */}
      <div className="border-b p-3 bg-gray-50 text-sm text-gray-700 font-medium rounded-t-lg">
        New Message
      </div>

      {/* To */}
      <div className="px-4 py-3 border-b flex justify-between items-center">
        <input
          type="email"
          placeholder="To"
          value={toEmail}
          onChange={(e) => setToEmail(e.target.value)}
          className="w-full outline-none text-sm text-gray-900 placeholder-gray-400"
        />
        <div className="text-xs text-gray-500 ml-4 whitespace-nowrap">Cc Bcc</div>
      </div>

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

      {/* Footer */}
      <div className="flex items-center justify-between px-4 py-2 border-t">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => {
              setToEmail("");
              setSubject("");
              if (textRef.current) textRef.current.innerHTML = "";
              setAttachedFiles([]);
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
