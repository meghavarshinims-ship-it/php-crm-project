import axios from "axios";

export interface LostDealsFilters {
    from?: string;
    to?: string;
    ownerIds?: number[];
    sourceIds?: number[];
    exportType?: "excel";
    page?: number;
    limit?: number;
}

export const getLostDealsReport = async (filters: LostDealsFilters = {}) => {
    const payload = {
        from: filters.from || null,
        to: filters.to || null,
        ownerIds: filters.ownerIds?.length ? filters.ownerIds : null,
        sourceIds: filters.sourceIds?.length ? filters.sourceIds : null,
        page: filters.page || 1,
        limit: filters.limit || 10,
        export: filters.exportType === "excel" ? "excel" : undefined,
    };

    try {
        // Excel Export
        if (filters.exportType === "excel") {
            const response = await axios.post("/reports/lost-opportunities", payload, {
                responseType: "blob",
            });
            return response.data;
        }

        // Normal Fetch
        const response = await axios.post("/reports/lost-opportunities", payload);

        return {
            rows: response.data?.data || [],
            total: response.data?.pagination?.total || 0,
            lastPage: response.data?.pagination?.last_page || 1,
        };

    } catch (error) {
        console.error("❌ Error fetching lost deals:", error);
        return { rows: [], total: 0, lastPage: 1 };
    }
};
