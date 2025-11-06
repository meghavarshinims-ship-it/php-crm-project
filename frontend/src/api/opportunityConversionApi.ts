import axios from "axios";

export interface OpportunityConversionFilters {
    from?: string;
    to?: string;
    ownerIds?: number[];
    sourceIds?: number[];
    status?: string;
    export?: string; // ✅ added for backend Excel export
}

export const getOpportunityConversionReport = async (filters: OpportunityConversionFilters = {}) => {
    const payload = {
        from: filters.from || null,
        to: filters.to || null,
        ownerIds: filters.ownerIds || null,
        sourceIds: filters.sourceIds || null,
        status: filters.status || null,
        export: filters.export || null, // ✅ include when needed
    };

    const { data } = await axios.post(`/reports/opportunities-conversion`, payload);
    return data.data; // return only report data array
};
