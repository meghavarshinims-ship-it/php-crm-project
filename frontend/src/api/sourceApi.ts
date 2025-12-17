import axios from "axios";

/**
 * Fetch all lead sources
 * 
 * @returns Array of sources [{ id, name }, ...]
 */
export const listSources = async (params:any , lang?: string) => {
    
    try {
        // Backend expects GET for listing
        const { data } = await axios.get(`/lead-sources`, {
        params: {
            ...params,
            lang, 
        }});
        return data?.data || []; // safely return an array
    } catch (error) {
        // eslint-disable-next-line no-console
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
