import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createEmployee, searchEmployees, uploadEmployees } from "@/api/Employee";
import { toast } from "sonner";

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
export interface EmployeeApiResponse {
    id: number;
    name: string;
    status: string;
    [key: string]: any;
}

export interface Employee {
    id: number;
    name: string;
    status: string;
    isActive: boolean;
}

interface UseEmployeeParams {
    searchedValue: string;
    statusFilter: string;
    enabled?: boolean; // Optional toggle for controlling auto-fetch
}

/** Maps API response to internal Employee structure */
const mapEmployeeStatus = (employee: EmployeeApiResponse): Employee => ({
    ...employee,
    isActive: employee.status === "Active",
});

/** Main hook */
export const useEmployee = ({
    searchedValue,
    statusFilter,
    enabled = true,
}: UseEmployeeParams) => {
    const trimmedSearch = searchedValue.trim();

    // Determine query parameters
    const params = useMemo(() => {
        let isActiveParam: number | undefined;
        if (statusFilter === "Active") isActiveParam = 1;
        else if (statusFilter === "Inactive") isActiveParam = 0;
        return {
            q: trimmedSearch || undefined,
            is_active: isActiveParam,
        };
    }, [trimmedSearch, statusFilter]);

    const queryKey = ["employees", params];

    const {
        data: employees = [],
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useQuery({
        queryKey,
        queryFn: async () => {
            const allEmployees = await searchEmployees(params);
            return allEmployees.map(mapEmployeeStatus);
        },
        enabled,
        staleTime: 1000 * 60 * 2,
    });

    return {
        data: employees,
        loading: isLoading,
        searchLoading: isFetching && !isLoading,
        isError,
        refetch,
    };
};

export const useImportEmployees = () => {
    const queryClient = useQueryClient();

    const { t } = useTranslation();
    return useMutation({
        mutationFn: uploadEmployees,
        onSuccess: (res) => {
            if (res.failures_count && res.failures_count > 0) {
                toast.error(res.failures_count ? `${res.failures_count} contacts failed to import` : res.message, { duration: 3000 });
            } else {
                toast.success(t('import_export.file_upload_success_message'), { duration: 3000 });
            }

            queryClient.invalidateQueries({ queryKey: ["employees"] });
        },
        onError: (error: any) => {
            const message =
                error?.response?.data?.message ||
                t('import_export.failed_to_import_employee');
            toast.error(message, { duration: 3000 });
        },
    });
};

export const useAddEmployee = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: createEmployee,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["employees"] });
        },
    });
};
