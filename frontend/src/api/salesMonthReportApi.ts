import axios from "axios";

export interface SalesPerformanceFilters {
    from?: string;
    to?: string;
    ownerIds?: number[];
    page?: number;        // ✅ added for pagination
    limit?: number;       // ✅ added for pagination
    exportType?: "excel"; // optional export
    sort_order?:string
    sort_by?:string

}

/**
 * Fetches sales performance data or downloads Excel
 */
export const getSalesPerformanceReport = async (
    filters: SalesPerformanceFilters = {},
    lang?: string
) => {
    const payload = {
        from: filters.from || null,
        to: filters.to || null,
        ownerIds: filters.ownerIds || null,
        page: filters.page || 1,
        limit: filters.limit || 10,
        export: filters.exportType || undefined, // backend expects export='excel'
        sort_order:filters.sort_order,
        sort_by:filters.sort_by
    };

    // == EXPORT EXCEL ==
    if (filters.exportType === "excel") {
        const response = await axios.post("/reports/sales-performance", payload, {
            responseType: "blob",
            params: { lang }, 
        });
        return response.data; // blob
    }

    // == NORMAL API CALL ==
    const response = await axios.post("/reports/sales-performance", payload, {
        params: { lang },
        });

    // ❗ THIS WAS MISSING
    return response.data; 
};

