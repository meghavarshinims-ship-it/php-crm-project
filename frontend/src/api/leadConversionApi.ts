import axios from "axios";

export interface LeadConversionFilters {
    from?: string;
    to?: string;
    ownerIds?: number[];
    sourceIds?: number[];
    export?: string; // ✅ added for backend Excel export
    limit?: number | null;
    page?: number | null;
}

export const getLeadConversionReport = async (filters: LeadConversionFilters = {}) => {
    console.log("filters======",filters)
    const payload = {
        from: filters.from || null,
        to: filters.to || null,
        ownerIds: filters.ownerIds || null,
        sourceIds: filters.sourceIds || null,
        export: filters.export || null, // ✅ include when exporting
        page:filters.page || null,
        limit:filters?.limit||null

    };

    const { data } = await axios.post(`/reports/contacts-opportunities`, payload);
    return data.data; // return only report data
};
