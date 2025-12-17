import axios from "axios";

export interface LostDealsFilters {
    from?: string;
    to?: string;
    ownerIds?: number[];
    sourceIds?: number[];
    exportType?: "excel";
    page?: number;
    limit?: number;
    sort_by?:string;
    sort_order?:string;
}

export const getLostDealsReport = async (filters: LostDealsFilters = {}, lang?: string) => {
    const payload = {
        from: filters.from || null,
        to: filters.to || null,
        ownerIds: filters.ownerIds?.length ? filters.ownerIds : null,
        sourceIds: filters.sourceIds?.length ? filters.sourceIds : null,
        page: filters.page || 1,
        limit: filters.limit || 10,
        export: filters.exportType === "excel" ? "excel" : undefined,
        sort_by: filters.sort_by,
        sort_order:filters.sort_order
    };

    try {
        // Excel Export
        if (filters.exportType === "excel") {
            const response = await axios.post("/reports/lost-opportunities", payload, {
                responseType: "blob",
                params: { lang },
            });
            return response.data;
        }

        // Normal Fetch
        const response = await axios.post("/reports/lost-opportunities", payload,{
            params: { lang },
        });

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
