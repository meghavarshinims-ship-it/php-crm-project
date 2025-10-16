import { useEffect, useState } from "react"
import axios from "axios"

export const useTicketsURL = () => {
  const [ticketsURL, setTicketsURL] = useState<string | null>(null)

  useEffect(() => {
    const fetchURL = async () => {
      try {
        const { data } = await axios.get("/ninja-support-url")
        setTicketsURL(data.url)
      } catch (err) {
        console.error("Failed to load tickets URL:", err)
      }
    }
    fetchURL()
  }, [])

  return ticketsURL
}
