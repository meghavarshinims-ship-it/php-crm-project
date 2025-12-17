import axios from "axios";

export interface LeadConversionFilters {
    from?: string;
    to?: string;
    ownerIds?: number[];
    sourceIds?: number[];
    export?: string; // ✅ added for backend Excel export
    limit?: number | null;
    page?: number | null;
    sort_order?:string;
    sort_by?:string

}

export const getLeadConversionReport = async (filters: LeadConversionFilters = {}, lang?: string) => {
    const payload = {
        from: filters.from || null,
        to: filters.to || null,
        ownerIds: filters.ownerIds || null,
        sourceIds: filters.sourceIds || null,
        export: filters.export || null, // ✅ include when exporting
        page:filters.page || null,
        limit:filters?.limit||null,
        sort_order:filters.sort_order,
        sort_by:filters.sort_by

    };

    const { data } = await axios.post(`/reports/contacts-opportunities`, payload, {
      params: { lang },
    });
    return data.data; // return only report data
};
