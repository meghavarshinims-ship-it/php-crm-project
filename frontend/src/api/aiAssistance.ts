import axios from "axios"

export const aiSummary = async (options: { email_log_id: number; user_id?: number, lang?: string }) => {
  try {
    const { data } = await axios.post(
      `/ai/email_summary`, 
      options,
      {
        headers: { "Content-Type": "application/json" },
        timeout: 90000,
      }
    )

  
    if (data.status === 200 && data.summary) {
      return {
        ai_log_id: data.ai_log_id,
        model: data.model,
        generated_at: data.generated_at,
        executive_summary: data.summary.executive_summary || "",
        lead_health: data.summary.lead_health || "",
        health_score: data.summary.health_score || 0,
        subject: data.summary.subject || "",
        body: data.summary.body || "",
        to_recipient: data.summary.to_recipient || "",
        classification: data.summary.classification || "",
        scenario_name: data.summary.scenario_name || "",
        action: data.summary.action || "",
        confidence: data.summary.confidence || "",
        summary_text: data.summary.text || "",
        reply_subject: data.summary.subject || "",
        reply_body: data.summary.body || "",
        reply_to_recipient: data.summary.to_recipient || "",
        cached: data.cached || false,
      }
    }

    // ⚠️ Unexpected API structure
    console.warn("AI summary API returned unexpected data:", data)
    return { error: true, message: data.message || "Unexpected response" }
  } catch (error: any) {
    // ❌ Axios or network error handling
    if (axios.isAxiosError(error)) {
      const message =
        error.response?.data?.error_message ||
        error.response?.data?.message ||
        error.message ||
        "Unknown API error"
      console.error("AI Summary API Error:", message)
      return { error: true, message }
    }

    console.error("Unexpected Error:", error)
    return { error: true, message: "An unexpected error occurred" }
  }
}
