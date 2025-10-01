import React from "react";

type Attachment = {
  name: string;
  size: string;
  url?: string;
};

export type Email = {   // 👈 Export it if you’ll use in other files
  subject: string;
  sender: string;
  senderEmail: string;
  senderAvatar: string;
  recipientName: string;
  time: string;
  body: string;
  attachments?: Attachment[];
};

interface EmailViewerProps {
  selectedEmail: Email; // 👈 single email, not array
}

const EmailViewer: React.FC<EmailViewerProps> = ({ selectedEmail }) => {
  return (
    <div className="bg-white p-6 rounded-lg shadow-md border h-fit border-gray-200">
      {/* Subject */}
      <h1 className="text-lg font-semibold mb-6">{selectedEmail.subject}</h1>

      <div className="border border-border-gray-custom p-4 rounded-lg">
        {/* Sender */}
        <div className="flex items-center mb-6 justify-between">
          <div className="flex">
            <img
              src={selectedEmail.senderAvatar}
              alt={selectedEmail.sender}
              className="w-12 h-12 rounded-full mr-4"
            />
            <div className="flex flex-col">
              <div className="text-sm font-semibold text-gray-900">
                {selectedEmail.sender} |{" "}
                <span className="text-sm text-gray-500">
                  {selectedEmail.senderEmail}
                </span>
              </div>
              <div className="text-xs text-gray-400 mt-1">
                To:{" "}
                <span className="font-semibold text-gray-900">
                  {selectedEmail.recipientName}
                </span>
              </div>
            </div>
          </div>
          <div className="ml-auto text-xs text-gray-400">
            {selectedEmail.time}
          </div>
        </div>

        {/* Email body */}
        <div className="whitespace-pre-line text-gray-800 mb-6">
          {selectedEmail.body}
        </div>

        {/* Attachments */}
        {selectedEmail.attachments &&
          selectedEmail.attachments.length > 0 && (
            <div className="bg-gray-50 p-4 rounded border border-gray-100">
              <div className="font-semibold mb-3">Attachments</div>
              <div className="flex gap-4 flex-wrap">
                {selectedEmail.attachments.map((att, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 p-2 border border-gray-300 rounded-lg bg-white w-fit"
                  >
                    <svg width="12" height="14" viewBox="0 0 12 14" fill="none">
                      <path
                        d="M6.77745 1V4C6.77745 4.41421 7.12568 4.75 7.55523 4.75H10.6663M6.9109 1H2.88856C2.02945 1 1.33301 1.67157 1.33301 2.5V11.5C1.33301 12.3284 2.02945 13 2.88856 13H9.11079C9.9699 13 10.6663 12.3284 10.6663 11.5V4.62132C10.6663 4.2235 10.5025 3.84197 10.2107 3.56066L8.01084 1.43934C7.71912 1.15804 7.32346 1 6.9109 1Z"
                        stroke="#111322"
                        strokeWidth="1.3"
                      />
                    </svg>
                    <div>
                      <div className="text-gray-900 text-sm">{att.name}</div>
                      <div className="text-gray-400 text-xs">{att.size}</div>
                    </div>
                    <a
                      href={att.url || "#"}
                      className="ml-auto text-sm text-blue-600 hover:underline"
                      download
                    >
                      Download
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
      </div>
    </div>
  );
};

export default EmailViewer;
