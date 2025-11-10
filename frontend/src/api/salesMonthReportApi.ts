import axios from "axios";

export interface SalesPerformanceFilters {
    from?: string;
    to?: string;
    ownerIds?: number[];
    exportType?: "excel"; // ✅ added optional export type
}

/**
 * Handles both data fetching and Excel export
 */
export const getSalesPerformanceReport = async (filters: SalesPerformanceFilters = {}) => {
    const payload = {
        from: filters.from || null,
        to: filters.to || null,
        ownerIds: filters.ownerIds || null,
        export: filters.exportType || undefined, // ✅ backend expects "export": "excel"
    };

    // ✅ If it's an export request, return blob for download
    if (filters.exportType === "excel") {
        const response = await axios.post("/reports/sales-performance", payload, {
            responseType: "blob",
        });
        return response.data;
    }

    // ✅ Otherwise, fetch report data normally
    const { data } = await axios.post(`/reports/sales-performance`, payload);
    return data.data;
};
