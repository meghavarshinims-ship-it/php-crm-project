import axios from "axios";

export interface SalesPerformanceFilters {
    from?: string;
    to?: string;
    ownerIds?: number[];
    page?: number;        // ✅ added for pagination
    limit?: number;       // ✅ added for pagination
    exportType?: "excel"; // optional export
}

/**
 * Fetches sales performance data or downloads Excel
 */
export const getSalesPerformanceReport = async (
    filters: SalesPerformanceFilters = {}
) => {
    const payload = {
        from: filters.from || null,
        to: filters.to || null,
        ownerIds: filters.ownerIds || null,
        page: filters.page || 1,   // ✅ backend pagination
        limit: filters.limit || 10, // ✅ backend pagination
        export: filters.exportType || undefined, // backend expects 'export': 'excel'
    };

    // == Export Excel ==
    if (filters.exportType === "excel") {
        const response = await axios.post("/reports/sales-performance", payload, {
            responseType: "blob",
        });
        return response.data;
    }

    // == Normal JSON response ==
    const { data } = await axios.post(`/reports/sales-performance`, payload);

    // Must return in this format:
    // {
    //   rows: [],
    //   total: number,
    //   lastPage: number
    // }
    return {
        rows: data?.data?.rows || [],
        total: data?.data?.total || 0,
        lastPage: data?.data?.lastPage || 1,
    };
};
