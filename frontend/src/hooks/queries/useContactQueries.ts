// src/hooks/queries/useContactQueries.ts (FIXED VERSION)
import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import axios from 'axios';
import {
    getContactById,
    getAppointments,
    getRecentActivities,
    getCallLogs,
    getMailLogs,
    getMessagesLogs,
    getNotes,
    getTasks,
    updateContactsBId,
    checkCanSendCustomMessage,
    sendMessage,
    updateEmailLog,
    verifyEmail,
    updateProfilePicture,
    getHomeRequirements,
    getCountries,
    getTags,
    getRelationships,
    getStatesByCountry,
    getCitiesByState,
    getContactAppointments
} from '@/api/contact';

// ============================================
// QUERY KEYS - Centralized for consistency
// ============================================
export const contactKeys = {
    all: ['contacts'] as const,
    detail: (id: number, lang?: string) => [...contactKeys.all, 'detail', id, lang] as const,
    appointments: (id: number, lang?: string) => [...contactKeys.all, 'appointments', id, lang] as const,
    activities: (id: number, lang?: string) => [...contactKeys.all, 'activities', id, lang] as const,
    callLogs: (id: number, lang?: string) => [...contactKeys.all, 'callLogs', id, lang] as const,
    emailLogs: (id: number, lang?: string) => [...contactKeys.all, 'emailLogs', id, lang] as const,
    messageLogs: (id: number, type: string, lang?: string) => [...contactKeys.all, 'messageLogs', id, type, lang] as const,
    notes: (id: number, lang?: string) => [...contactKeys.all, 'notes', id, lang] as const,
    tasks: (id: number, lang?: string) => [...contactKeys.all, 'tasks', id, lang] as const,
    canSendCustom: (id: number) => [...contactKeys.all, 'canSendCustom', id] as const,
    homeRequirements: (lang?: string) => ['homeRequirements', lang] as const,
    countries: (lang?: string) => ['countries', lang] as const,
    states: (countryId: number) => ['states', countryId] as const,
    cities: (stateId: number) => ['cities', stateId] as const,
    tags: (lang?: string) => ['tags', lang] as const,
    relationships: (lang?: string) => ['relationships', lang] as const,
    opportunities: (id: number, lang?: string) => [...contactKeys.all, 'opportunities', id, lang] as const,
};

// ============================================
// QUERIES - Data Fetching
// ============================================

export const useContactDetail = (contactId: number, lang?: string) => {
    return useQuery({
        queryKey: contactKeys.detail(contactId, lang),
        queryFn: () => getContactById(contactId, lang),
        staleTime: 5 * 60 * 1000,
        gcTime: 10 * 60 * 1000,
        enabled: !!contactId,
    });
};

export const useAppointments = (contactId: number, lang?: string) => {
    return useQuery({
        queryKey: contactKeys.appointments(contactId, lang),
        queryFn: () => getAppointments(contactId, lang),
        staleTime: 2 * 60 * 1000,
        enabled: !!contactId,
    });
};

export const useContactAppointments = (contactId: number, lang?: string) => {
    return useQuery({
        queryKey: contactKeys.appointments(contactId, lang),
        queryFn: () => getContactAppointments(contactId, lang),
        staleTime: 2 * 60 * 1000,
        enabled: !!contactId,
    });
};


export const useRecentActivities = (contactId: number, lang?: string) => {
    return useQuery({
        queryKey: contactKeys.activities(contactId, lang),
        queryFn: () => getRecentActivities(contactId, lang),
        staleTime: 2 * 60 * 1000,
        enabled: !!contactId,
    });
};

export const useInfiniteCallLogs = (contactId: number, lang?: string, enabled = true) => {
    return useInfiniteQuery({
        queryKey: contactKeys.callLogs(contactId, lang),
        queryFn: ({ pageParam = 1 }) => getCallLogs(contactId, { lang, page: pageParam }),
        getNextPageParam: (lastPage) => {
            const current = lastPage.current_page || lastPage.meta?.current_page;
            const last = lastPage.last_page || lastPage.meta?.last_page;
            if (current && last && Number(current) < Number(last)) {
                return Number(current) + 1;
            }
            return undefined;
        },
        initialPageParam: 1,
        staleTime: 1 * 60 * 1000,
        enabled: !!contactId && enabled,
    });
};

export const useEmailLogs = (contactId: number, lang?: string, enabled = true) => {
    return useQuery({
        queryKey: contactKeys.emailLogs(contactId, lang),
        queryFn: () => getMailLogs(contactId, lang),
        staleTime: 0, // Always stale to ensure interval triggers
        refetchInterval: 30 * 1000, // Auto-refresh every 30 seconds
        refetchIntervalInBackground: false, // Only poll when window is active
        enabled: !!contactId && enabled,
    });
};

export const useMessageLogs = (
    contactId: number,
    type: 'SMS' | 'WHATSAPP',
    enabled = true,
    lang?: string
) => {
    return useQuery({
        queryKey: contactKeys.messageLogs(contactId, type, lang),
        queryFn: () => getMessagesLogs(contactId, type, lang),
        staleTime: 20 * 1000,
        refetchInterval: 20 * 1000, // Poll every 20 seconds
        enabled: !!contactId && enabled,
    });
};

export const useInfiniteMessageLogs = (
    contactId: number,
    type: 'SMS' | 'WHATSAPP',
    enabled = true,
    lang?: string
) => {
    return useInfiniteQuery({
        queryKey: contactKeys.messageLogs(contactId, type, lang),
        queryFn: ({ pageParam = 1 }) => getMessagesLogs(contactId, type, { lang, page: pageParam }),
        getNextPageParam: (lastPage) => {
            const current = lastPage.current_page || lastPage.meta?.current_page;
            const last = lastPage.last_page || lastPage.meta?.last_page;
            if (current && last && Number(current) < Number(last)) {
                return Number(current) + 1;
            }
            return undefined;
        },
        initialPageParam: 1,
        staleTime: 0,
        refetchInterval: 20 * 1000, // Poll every 20 seconds
        enabled: !!contactId && enabled,
    });
};

export const useInfiniteNotes = (contactId: number, lang?: string, enabled = true) => {
    return useInfiniteQuery({
        queryKey: contactKeys.notes(contactId, lang),
        queryFn: ({ pageParam = 1 }) => getNotes(contactId, 'contact_id', { lang, page: pageParam }),
        getNextPageParam: (lastPage) => {
            const current = lastPage.current_page || lastPage.meta?.current_page;
            const last = lastPage.last_page || lastPage.meta?.last_page;
            if (current && last && Number(current) < Number(last)) {
                return Number(current) + 1;
            }
            return undefined;
        },
        initialPageParam: 1,
        staleTime: 2 * 60 * 1000,
        enabled: !!contactId && enabled,
    });
};

export const useInfiniteTasks = (contactId: number, lang?: string, enabled = true) => {
    return useInfiniteQuery({
        queryKey: contactKeys.tasks(contactId, lang),
        queryFn: ({ pageParam = 1 }) => getTasks(contactId, 'contact_id', { lang, page: pageParam }),
        getNextPageParam: (lastPage) => {
            const current = lastPage.current_page || lastPage.meta?.current_page;
            const last = lastPage.last_page || lastPage.meta?.last_page;
            if (current && last && Number(current) < Number(last)) {
                return Number(current) + 1;
            }
            return undefined;
        },
        initialPageParam: 1,
        staleTime: 2 * 60 * 1000,
        enabled: !!contactId && enabled,
    });
};

export const useInfiniteContactOpportunities = (contactId: number, lang?: string, enabled = true) => {
    return useInfiniteQuery({
        queryKey: contactKeys.opportunities(contactId, lang),
        queryFn: async ({ pageParam = 1 }) => {
            const { data } = await axios.get(`/opportunities`, {
                params: { contact_id: contactId, lang, page: pageParam, pipline_id: 21 },
            });
            return data;
        },
        getNextPageParam: (lastPage) => {
            const current = lastPage.current_page || lastPage.meta?.current_page;
            const last = lastPage.last_page || lastPage.meta?.last_page;
            if (current && last && Number(current) < Number(last)) {
                return Number(current) + 1;
            }
            return undefined;
        },
        initialPageParam: 1,
        staleTime: 2 * 60 * 1000,
        enabled: !!contactId && enabled,
    });
};

export const useCanSendCustomMessage = (contactId: number, enabled = true) => {
    return useQuery({
        queryKey: contactKeys.canSendCustom(contactId),
        queryFn: () => checkCanSendCustomMessage(contactId),
        staleTime: 0, // Always check fresh status
        enabled: !!contactId && enabled,
    });
};

export const useHomeRequirements = (lang?: string) => {
    return useQuery({
        queryKey: contactKeys.homeRequirements(lang),
        queryFn: () => getHomeRequirements(lang),
        staleTime: 10 * 60 * 1000,
    });
};

export const useCountries = (lang?: string) => {
    return useQuery({
        queryKey: contactKeys.countries(lang),
        queryFn: () => getCountries(lang),
        staleTime: 30 * 60 * 1000,
    });
};

export const useStates = (countryId: number | null) => {
    return useQuery({
        queryKey: contactKeys.states(countryId!),
        queryFn: () => getStatesByCountry(countryId!),
        staleTime: 20 * 60 * 1000,
        enabled: !!countryId,
    });
};

export const useCities = (stateId: number | null) => {
    return useQuery({
        queryKey: contactKeys.cities(stateId!),
        queryFn: () => getCitiesByState(stateId!),
        staleTime: 20 * 60 * 1000,
        enabled: !!stateId,
    });
};

export const useTags = (lang?: string) => {
    return useQuery({
        queryKey: contactKeys.tags(lang),
        queryFn: () => getTags({}, lang),
        staleTime: 10 * 60 * 1000,
    });
};

export const useRelationships = (lang?: string) => {
    return useQuery({
        queryKey: contactKeys.relationships(lang),
        queryFn: () => getRelationships(lang),
        staleTime: 30 * 60 * 1000,
    });
};

// ============================================
// MUTATIONS - Data Updates
// ============================================

export const useUpdateContact = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ data, contactId }: { data: any; contactId: number }) =>
            updateContactsBId(data, contactId),
        onSuccess: (_, variables) => {
            // ✅ Use predicate to invalidate ALL language variants
            queryClient.invalidateQueries({
                predicate: (query) =>
                    query.queryKey[0] === 'contacts' &&
                    query.queryKey[2] === variables.contactId
            });
        },
    });
};

export const useSendMessage = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: FormData | any) => sendMessage(payload),
        onError: () => null, // Suppress global error handler
        onSuccess: (_, variables) => {
            const contactId = variables instanceof FormData
                ? Number(variables.get('contact_id'))
                : Number(variables.contact_id);

            const type = variables instanceof FormData
                ? variables.get('type') as string
                : variables.type as string;

            if (contactId && type) {
                // ✅ Invalidate ALL messageLogs queries for this contact+type (any language)
                queryClient.invalidateQueries({
                    predicate: (query) =>
                        query.queryKey[0] === 'contacts' &&
                        query.queryKey[1] === 'messageLogs' &&
                        query.queryKey[2] === contactId &&
                        query.queryKey[3] === type
                });

                // ✅ Invalidate activities (any language)
                queryClient.invalidateQueries({
                    predicate: (query) =>
                        query.queryKey[0] === 'contacts' &&
                        query.queryKey[1] === 'activities' &&
                        query.queryKey[2] === contactId
                });
            }
        },
    });
};

export const useUpdateEmailLog = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, data }: { id: number; data: any; contactId: number }) =>
            updateEmailLog(id, data),
        onMutate: async ({ id, data, contactId }) => {
            // Cancel outgoing refetches
            await queryClient.cancelQueries({
                predicate: (query) =>
                    query.queryKey[0] === 'contacts' &&
                    query.queryKey[1] === 'emailLogs' &&
                    query.queryKey[2] === contactId
            });

            // Snapshot previous value (for any language)
            const previousEmails = queryClient.getQueriesData({
                predicate: (query) =>
                    query.queryKey[0] === 'contacts' &&
                    query.queryKey[1] === 'emailLogs' &&
                    query.queryKey[2] === contactId
            });

            // Optimistically update ALL language variants
            queryClient.setQueriesData(
                {
                    predicate: (query) =>
                        query.queryKey[0] === 'contacts' &&
                        query.queryKey[1] === 'emailLogs' &&
                        query.queryKey[2] === contactId
                },
                (old: any) => {
                    if (!old) return old;
                    return old.map((email: any) =>
                        Number(email.id) === Number(id) ? { ...email, ...data } : email
                    );
                }
            );

            return { previousEmails, contactId };
        },
        onError: (err, _, context) => {
            console.error('Email update error:', err);
            // Rollback all language variants
            if (context?.previousEmails) {
                context.previousEmails.forEach(([queryKey, data]) => {
                    queryClient.setQueryData(queryKey, data);
                });
            }
        },
        onSettled: (_, __, variables) => {
            // ✅ Invalidate ALL language variants
            queryClient.invalidateQueries({
                predicate: (query) =>
                    query.queryKey[0] === 'contacts' &&
                    query.queryKey[1] === 'emailLogs' &&
                    query.queryKey[2] === variables.contactId
            });
            queryClient.invalidateQueries({
                predicate: (query) =>
                    query.queryKey[0] === 'contacts' &&
                    query.queryKey[1] === 'activities' &&
                    query.queryKey[2] === variables.contactId
            });
        },
    });
};

export const useVerifyEmail = () => {
    return useMutation({
        mutationFn: (email: string) => verifyEmail({ email }),
    });
};

export const useUpdateProfilePicture = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ contactId, data }: { contactId: number; data: any }) =>
            updateProfilePicture(contactId, data),
        onSuccess: (_, variables) => {
            // ✅ Invalidate ALL language variants
            queryClient.invalidateQueries({
                predicate: (query) =>
                    query.queryKey[0] === 'contacts' &&
                    query.queryKey[1] === 'detail' &&
                    query.queryKey[2] === variables.contactId
            });
            queryClient.invalidateQueries({
                predicate: (query) =>
                    query.queryKey[0] === 'contacts' &&
                    query.queryKey[1] === 'activities' &&
                    query.queryKey[2] === variables.contactId
            });
        },
    });
};

// ============================================
// ✅ FIXED: UTILITY HOOKS
// ============================================

/**
 * Invalidate all contact-related queries
 * ✅ NOW INCLUDES MESSAGE LOGS AND HANDLES LANGUAGE VARIANTS
 */
export const useInvalidateContactQueries = () => {
    const queryClient = useQueryClient();

    return (contactId: number) => {
        // ✅ Use predicate to match ALL queries for this contact (any language)
        queryClient.invalidateQueries({
            predicate: (query) =>
                query.queryKey[0] === 'contacts' &&
                query.queryKey[2] === contactId
        });
    };
};

/**
 * Prefetch contact data
 */
export const usePrefetchContact = () => {
    const queryClient = useQueryClient();

    return (contactId: number) => {
        queryClient.prefetchQuery({
            queryKey: contactKeys.detail(contactId),
            queryFn: () => getContactById(contactId),
            staleTime: 5 * 60 * 1000,
        });
    };
};