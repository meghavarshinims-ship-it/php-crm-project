import axios from "axios";

/**
 * Fetch all lead sources
 * 
 * @returns Array of sources [{ id, name }, ...]
 */
export const listSources = async (params: any, lang?: string) => {
    try {
        const { data } = await axios.get(`/lead-sources`, {
            params: {
                ...params,
                lang,
                sort_by: 'asc' // Add default sort_by here
            }
        });
        return data?.data || [];
    } catch (error) {
        console.error("❌ listSources() failed:", error);
        throw error;
    }
};

/**
 * Create new lead source
 * 
 * @param payload { name: string, status: string }
 * @returns newly created source object
 */
export const createSource = async (payload: any) => {
    const { data } = await axios.post(`/lead-sources`, payload);
    return data.data;
};
