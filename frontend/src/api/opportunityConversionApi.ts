import axios from "axios";

export interface OpportunityConversionFilters {
    from?: string;
    to?: string;
    ownerIds?: number[];
    sourceIds?: number[];
    status?: string[];
    export?: string;
    page?: number;
    limit?: number;
    sort_by?:string;
    sort_order?:string
}

export const getOpportunityConversionReport = async (filters: OpportunityConversionFilters = {}, lang?: string) => {
    try {
        const { data } = await axios.post(`/reports/contact-conversion`, filters, {
        params: { lang },
        });
        if (!data?.status) return { rows: [], total: 0, lastPage: 1 };

        const rows = data.data?.data || [];
        const pagination = data.data?.pagination || {};

        return {
            rows,
            total: pagination.total || 0,
            lastPage: pagination.last_page || 1,
        };
    } catch (error) {
        console.error("❌ Opportunity Conversion API Error:", error);
        return { rows: [], total: 0, lastPage: 1 };
    }
};

