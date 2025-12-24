import { useEffect, useState } from "react";
import { aiSummary } from "@/api/aiAssistance";

interface SentEmailViewerProps {
  sentEmails: any[];
  setSelectedEmail: (email: any) => void;
  searchTerm?: string;
}

const SentEmailViewer: React.FC<SentEmailViewerProps> = ({
  sentEmails,
  setSelectedEmail,
  searchTerm = "",
}) => {
  const getTextFromHtml = (html: string) => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    return doc.body.textContent || "";
  };

  const [aiSummaries, setAiSummaries] = useState<{ [key: number]: any }>({});
  const [loadingEmails, setLoadingEmails] = useState<number[]>([]);

const getHealthColor = (scoreValue: number) => {
  if (scoreValue >= 9 && scoreValue <= 10) return "#d8fde6ff";  
  if (scoreValue >= 7 && scoreValue <= 8)  return "#fbffc0ff"; 
  if (scoreValue >= 4 && scoreValue <= 6)  return "#ffeee5ff";  
  return "#ffd7d7ff";                                 
};

  const filteredEmails = sentEmails.filter(
    (email) =>
      email.subject?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      email.to_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      getTextFromHtml(email.body)
        ?.toLowerCase()
        .includes(searchTerm.toLowerCase())
  );

  const fetchSummary = async (email: any) => {
    if (aiSummaries[email.id] || loadingEmails.includes(email.id)) return;

    setLoadingEmails((prev) => [...prev, email.id]);
    try {
      const summary = await aiSummary({
        email_log_id: email.id,
        user_id: 0,
      });

      setAiSummaries((prev) => ({
        ...prev,
        [email.id]: summary.error
          ? { lead_health: "Analyzing conversation...", executive_summary: "", health_score: 0 }
          : summary,
      }));
    } catch (err) {
      console.error("Error fetching summary:", err);
      setAiSummaries((prev) => ({
        ...prev,
        [email.id]: { lead_health: "Analyzing conversation...", executive_summary: "", health_score: 0 },
      }));
    } finally {
      setLoadingEmails((prev) => prev.filter((id) => id !== email.id));
    }
  };

  useEffect(() => {
    filteredEmails.forEach(fetchSummary);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sentEmails, searchTerm]);

  return (
    <div className="divide-y border border-gray-200 rounded-lg overflow-hidden">
      {filteredEmails.length > 0 ? (
        filteredEmails.map((email) => {
          const summary = aiSummaries[email.id];
          const svgColor = getHealthColor(summary?.health_score || 0);

          return (
            <div
              key={email.id}
              onClick={() => setSelectedEmail(email)}
              className="p-3 cursor-pointer transition-all duration-150 border border-gray-100 rounded-lg hover:shadow-sm hover:bg-gray-50 mb-[2px]"
            >
              <div className="flex items-center gap-3">
                {/* Avatar */}
                <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center font-semibold text-gray-700 overflow-hidden">
                  {email.contact?.profile ? (
                    <img
                      src={email.contact.profile}
                      alt={email.contact.first_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-sm">
                      {email.contact?.first_name
                        ? email.contact.first_name.charAt(0).toUpperCase()
                        : "?"}
                    </span>
                  )}
                </div>

                {/* Email Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center">
                    <h4 className="font-semibold truncate text-gray-800">
                      {email.to_email || email.senderEmail}
                    </h4>
                    <div className="text-xs text-gray-400">
                      {email.inbox_formatted_sent_at?.split(" ")[1] || ""}
                    </div>
                  </div>

                  
                </div>
              </div>

              {/* ✅ Full Summary Section */}
            {summary ? (
              <div className="flex flex-col gap-2 text-sm mt-2 ml-12">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3
                    className="font-medium text-gray-900 truncate text-sm"
                    title={email.subject || ""}
                  >
                    {email.subject
                      ? email.subject.split(" ").slice(0, 3).join(" ") +
                        (email.subject.split(" ").length > 3 ? "..." : "")
                      : "No Subject"}
                  </h3>
                  {summary.lead_health && (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        backgroundColor: `${svgColor}`,
                        borderRadius: "9999px",
                        padding: "3px 8px",
                        fontSize: "12px",
                        fontWeight: 600,
                        color: "#111827",
                      }}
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
                          fill="#2563eb"
                          opacity="0.95"
                        />
                      </svg>
                      {summary.lead_health}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 text-xs text-gray-600">
                  {summary.classification && (
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                      Classification: {summary.classification}
                    </span>
                  )}
                  {summary.scenario_name && (
                    <span className="px-2 py-0.5 rounded-full bg-green-50 text-green-700">
                      Scenario: {summary.scenario_name}
                    </span>
                  )}
                  {summary.action && (
                    <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                      Action: {summary.action}
                    </span>
                  )}
                  {summary.confidence && (
                    <span className="px-2 py-0.5 rounded-full bg-yellow-50 text-yellow-900">
                      Confidence: {summary.confidence}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-xs text-gray-400 ml-12 animate-pulse">
                Analyzing conversation...
              </div>
            )}


              {/* Email Preview */}
              <ul className="list-none text-sm text-gray-600 mt-2 ml-12">
                {getTextFromHtml(email.body)
                  .split("\n")
                  .filter((line) => line.trim().length > 0)
                  .slice(0, 2)
                  .map((line, idx) => (
                    <li key={idx}>{line}</li>
                  ))}
              </ul>
            </div>
          );
        })
      ) : (
        <p className="p-4 text-gray-500 text-center">No sent emails found.</p>
      )}
    </div>
  );
};

export default SentEmailViewer;
