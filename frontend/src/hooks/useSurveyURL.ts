import { useEffect, useState } from "react"
import axios from "axios"

export const useSurveyURL = () => {
    const [surveyURL, setSurveyURL] = useState<string | null>(null)

    useEffect(() => {
        const fetchURL = async () => {
            try {
                const { data } = await axios.get("/gotincite/url")
                setSurveyURL(data.url)
            } catch (err) {
                console.error("Failed to load survey URL:", err)
            }
        }
        fetchURL()
    }, [])

    return surveyURL
}
