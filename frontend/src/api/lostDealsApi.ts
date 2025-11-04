import axios from "axios";

export interface LostDealsFilters {
    from?: string;
    to?: string;
    ownerIds?: number[];
    sourceIds?: number[];
}

export const getLostDealsReport = async (filters: LostDealsFilters = {}) => {
    try {
        const { data } = await axios.post(`/reports/lost-opportunities`, filters);

        if (data?.status && Array.isArray(data?.data)) {
            return data.data;
        }

        return [];
    } catch (error) {
        console.error("❌ Error fetching lost deals:", error);
        return [];
    }
};
