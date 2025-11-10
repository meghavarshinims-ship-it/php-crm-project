import axios from "axios";

export interface LostDealsFilters {
    from?: string;
    to?: string;
    ownerIds?: number[];
    sourceIds?: number[];
    export?: string; // ✅ Added for backend Excel export
}

export const getLostDealsReport = async (filters: LostDealsFilters = {}) => {
    const payload = {
        from: filters.from || null,
        to: filters.to || null,
        ownerIds: filters.ownerIds || null,
        sourceIds: filters.sourceIds || null,
        export: filters.export || null, // ✅ Include when exporting
    };

    try {
        const { data } = await axios.post(`/reports/lost-opportunities`, payload);

        if (data?.status && Array.isArray(data?.data)) {
            return data.data;
        }

        return [];
    } catch (error) {
        console.error("❌ Error fetching lost deals:", error);
        return [];
    }
};
