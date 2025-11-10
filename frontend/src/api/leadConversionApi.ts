import axios from "axios";

export interface LeadConversionFilters {
    from?: string;
    to?: string;
    ownerIds?: number[];
    sourceIds?: number[];
    export?: string; // ✅ added for backend Excel export
}

export const getLeadConversionReport = async (filters: LeadConversionFilters = {}) => {
    const payload = {
        from: filters.from || null,
        to: filters.to || null,
        ownerIds: filters.ownerIds || null,
        sourceIds: filters.sourceIds || null,
        export: filters.export || null, // ✅ include when exporting
    };

    const { data } = await axios.post(`/reports/contacts-opportunities`, payload);
    return data.data; // return only report data
};
