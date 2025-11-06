// 📁 src/api/sequenceDetailsApi.ts
import axios from "axios";

export const getSequenceDetails = async (sequence_id: number) => {
    try {
        // ✅ Correct GET endpoint based on your note
        const { data } = await axios.get(`/email-sequences/${sequence_id}/sequencetabel`);

        if (data?.status && data?.data) {
            return data.data; // Return the data array/object if found
        }

        // Handle empty or false status
        console.warn("⚠️ No sequence details found:", data?.message);
        return [];
    } catch (error) {
        console.error("❌ Error fetching sequence details:", error);
        return [];
    }
};
