import { useQuery } from '@tanstack/react-query';
import { getCustomFields, getCustomFieldsMeta } from '../api/custom-fields.api';
import { CustomFieldsFilters } from '../types/custom-fields.types';

export const useCustomFields = (page: number, filters?: CustomFieldsFilters, options?: any) => {
    return useQuery({
        queryKey: ['custom-fields', page, filters],
        queryFn: () => getCustomFields(page, filters),
        staleTime: 1000 * 30,
        refetchOnWindowFocus: false,
        ...options
    });
};

export const useCustomFieldsMeta = (filters?: CustomFieldsFilters, options?: any) => {
    return useQuery({
        queryKey: ['custom-fields', 'meta', filters],
        queryFn: () => getCustomFieldsMeta(filters),
        staleTime: 1000 * 60 * 2,
        refetchOnWindowFocus: false,
        ...options
    });
};
