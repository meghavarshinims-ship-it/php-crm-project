import axios from "axios";

export interface SalesPerformanceFilters {
    from?: string;
    to?: string;
    ownerIds?: number[];
    sourceIds?: number[] | null;
}

export const getSalesPerformanceReport = async (filters: SalesPerformanceFilters = {}) => {
    const payload = {
        from: filters.from || null,
        to: filters.to || null,
        ownerIds: filters.ownerIds || [],
        sourceIds: filters.sourceIds ?? null,
    };

    const { data } = await axios.post(`/reports/sales-performance`, payload);
    return data.data; // only the array
};
