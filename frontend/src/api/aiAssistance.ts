import axios from "axios"

export const aiSummary = async (options: {
  email_log_id: number
  user_id: number
}) => {
  try {
    
    const { data } = await axios.post(
      `/ai/email_summary`,
      options,
      {
        headers: {
          "Content-Type": "application/json",
        },
        timeout: 90000,
      }
    )

    
    if (data.status === 200 && data.summary) {
      return {
        executive_summary: data.summary.executive_summary,
        lead_health: data.summary.lead_health,
        health_source: data.summary.health_source,
      };

    } else {
      console.warn("AI summary API returned unexpected data:", data)
      return { error: true, message: data.message || "Unexpected response" }
    }
  } catch (error: any) {
  
    if (axios.isAxiosError(error)) {
      const message =
        error.response?.data?.error_message ||
        error.message ||
        "Unknown API error"
      console.error("AI Summary API Error:", message)
      return { error: true, message }
    }

    console.error("Unexpected Error:", error)
    return { error: true, message: "An unexpected error occurred" }
  }
}
