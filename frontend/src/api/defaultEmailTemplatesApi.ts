import axios from "axios";

// ✅ Define the structure of your API response
export interface DefaultEmailTemplate {
    id: number;
    template_name: string;
    content: string;
    record_status: number;
    created_at: string;
}

// ✅ Function to fetch all default email templates
export const getDefaultEmailTemplates = async (): Promise<DefaultEmailTemplate[]> => {
    const { data } = await axios.get(`/default-email-templates`);

    // The backend returns { success, message, data: [...] }
    // So we safely return only the data array
    return data?.data || [];
};
