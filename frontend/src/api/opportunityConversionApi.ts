import axios from "axios";

export interface OpportunityConversionFilters {
    from?: string;
    to?: string;
    sources?: string[];
    ownerIds?: number[];
    status?: string;
}

export const getOpportunityConversionReport = async (
    filters: OpportunityConversionFilters = {}
) => {
    try {
        const { data } = await axios.post(`/reports/contact-conversion`, filters);

        if (data?.status && Array.isArray(data?.data)) {
            return data.data;
        }

        return [];
    } catch (error) {
        console.error("❌ Error fetching opportunity conversion report:", error);
        return [];
    }
};
