// src/hooks/queries/useContactQueries.ts (COMPLETE VERSION)
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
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
    getCitiesByState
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
};

// ============================================
// QUERIES - Data Fetching
// ============================================

/**
 * Fetch contact details by ID
 */
export const useContactDetail = (contactId: number, lang?: string) => {
    return useQuery({
        queryKey: contactKeys.detail(contactId, lang),
        queryFn: () => getContactById(contactId, lang),
        staleTime: 5 * 60 * 1000, // 5 minutes
        gcTime: 10 * 60 * 1000, // 10 minutes
        enabled: !!contactId,
    });
};

/**
 * Fetch appointments for a contact
 */
export const useAppointments = (contactId: number, lang?: string) => {
    return useQuery({
        queryKey: contactKeys.appointments(contactId, lang),
        queryFn: () => getAppointments(contactId, lang),
        staleTime: 2 * 60 * 1000, // 2 minutes
        enabled: !!contactId,
    });
};

/**
 * Fetch recent activities for a contact
 */
export const useRecentActivities = (contactId: number, lang?: string) => {
    return useQuery({
        queryKey: contactKeys.activities(contactId, lang),
        queryFn: () => getRecentActivities(contactId, lang),
        staleTime: 2 * 60 * 1000,
        enabled: !!contactId,
    });
};

/**
 * Fetch call logs for a contact
 */
export const useCallLogs = (contactId: number, lang?: string) => {
    return useQuery({
        queryKey: contactKeys.callLogs(contactId, lang),
        queryFn: () => getCallLogs(contactId, lang),
        staleTime: 1 * 60 * 1000, // 1 minute
        enabled: !!contactId,
    });
};

/**
 * Fetch email logs for a contact
 */
export const useEmailLogs = (contactId: number, lang?: string) => {
    return useQuery({
        queryKey: contactKeys.emailLogs(contactId, lang),
        queryFn: () => getMailLogs(contactId, lang),
        staleTime: 2 * 60 * 1000,
        enabled: !!contactId,
    });
};

/**
 * Fetch message logs (SMS/WhatsApp) for a contact
 */
export const useMessageLogs = (
    contactId: number,
    type: 'SMS' | 'WHATSAPP',
    enabled = true,
    lang?: string
) => {
    return useQuery({
        queryKey: contactKeys.messageLogs(contactId, type, lang),
        queryFn: () => getMessagesLogs(contactId, type, lang),
        staleTime: 30 * 1000, // 30 seconds (for real-time messaging)
        refetchInterval: 30 * 1000, // Poll every 30 seconds
        enabled: !!contactId && enabled,
    });
};

/**
 * Fetch notes for a contact
 */
export const useNotes = (contactId: number, lang?: string) => {
    return useQuery({
        queryKey: contactKeys.notes(contactId, lang),
        queryFn: () => getNotes(contactId, 'contact_id', lang),
        staleTime: 2 * 60 * 1000,
        enabled: !!contactId,
    });
};

/**
 * Fetch tasks for a contact
 */
export const useTasks = (contactId: number, lang?: string) => {
    return useQuery({
        queryKey: contactKeys.tasks(contactId, lang),
        queryFn: () => getTasks(contactId, 'contact_id', lang),
        staleTime: 2 * 60 * 1000,
        enabled: !!contactId,
    });
};

/**
 * Check if custom messages can be sent
 */
export const useCanSendCustomMessage = (contactId: number) => {
    return useQuery({
        queryKey: contactKeys.canSendCustom(contactId),
        queryFn: () => checkCanSendCustomMessage(contactId),
        staleTime: 5 * 60 * 1000,
        enabled: !!contactId,
    });
};

/**
 * Fetch home requirements
 */
export const useHomeRequirements = (lang?: string) => {
    return useQuery({
        queryKey: contactKeys.homeRequirements(lang),
        queryFn: () => getHomeRequirements(lang),
        staleTime: 10 * 60 * 1000, // 10 minutes - rarely changes
    });
};

/**
 * Fetch countries
 */
export const useCountries = (lang?: string) => {
    return useQuery({
        queryKey: contactKeys.countries(lang),
        queryFn: () => getCountries(lang),
        staleTime: 30 * 60 * 1000, // 30 minutes - rarely changes
    });
};

/**
 * Fetch states by country
 */
export const useStates = (countryId: number | null) => {
    return useQuery({
        queryKey: contactKeys.states(countryId!),
        queryFn: () => getStatesByCountry(countryId!),
        staleTime: 20 * 60 * 1000, // 20 minutes
        enabled: !!countryId,
    });
};

/**
 * Fetch cities by state
 */
export const useCities = (stateId: number | null) => {
    return useQuery({
        queryKey: contactKeys.cities(stateId!),
        queryFn: () => getCitiesByState(stateId!),
        staleTime: 20 * 60 * 1000, // 20 minutes
        enabled: !!stateId,
    });
};

/**
 * Fetch tags
 */
export const useTags = (lang?: string) => {
    return useQuery({
        queryKey: contactKeys.tags(lang),
        queryFn: () => getTags({}, lang),
        staleTime: 10 * 60 * 1000,
    });
};

/**
 * Fetch relationships
 */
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

/**
 * Update contact details
 */
export const useUpdateContact = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ data, contactId }: { data: any; contactId: number }) =>
            updateContactsBId(data, contactId),
        onSuccess: (_, variables) => {
            // Invalidate contact detail to refetch
            queryClient.invalidateQueries({ 
                queryKey: contactKeys.detail(variables.contactId) 
            });
            queryClient.invalidateQueries({ 
                queryKey: contactKeys.tasks(variables.contactId) 
            });
            queryClient.invalidateQueries({ 
                queryKey: contactKeys.notes(variables.contactId) 
            });
            queryClient.invalidateQueries({ 
                queryKey: contactKeys.activities(variables.contactId) 
            });
            queryClient.invalidateQueries({ 
                queryKey: contactKeys.appointments(variables.contactId) 
            });
        },
    });
};

/**
 * Send a message (SMS/WhatsApp)
 */
export const useSendMessage = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: FormData | any) => sendMessage(payload),
        onSuccess: (_, variables) => {
            // Extract contactId from payload
            const contactId = variables instanceof FormData
                ? Number(variables.get('contact_id'))
                : Number(variables.contact_id);

            const type = variables instanceof FormData
                ? variables.get('type') as string
                : variables.type as string;

            // Invalidate message logs
            if (contactId && type) {
                queryClient.invalidateQueries({
                    queryKey: contactKeys.messageLogs(contactId, type)
                });
                queryClient.invalidateQueries({
                    queryKey: contactKeys.activities(contactId)
                });
            }
        },
    });
};

/**
 * Update email log (star/favorite)
 */
export const useUpdateEmailLog = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, data }: { id: number; data: any; contactId: number }) =>
            updateEmailLog(id, data),
        onMutate: async ({ id, data, contactId }) => {
            // Cancel outgoing refetches
            await queryClient.cancelQueries({ 
                queryKey: contactKeys.emailLogs(contactId) 
            });

            // Snapshot previous value
            const previousEmails = queryClient.getQueryData(
                contactKeys.emailLogs(contactId)
            );

            // Optimistically update
            queryClient.setQueryData(
                contactKeys.emailLogs(contactId), 
                (old: any) => {
                    if (!old) return old;
                    return old.map((email: any) =>
                        email.id === id ? { ...email, ...data } : email
                    );
                }
            );

            return { previousEmails, contactId };
        },
        onError: (err, variables, context) => {
            // Rollback on error
            console.log(err, variables)
            if (context?.previousEmails) {
                queryClient.setQueryData(
                    contactKeys.emailLogs(context.contactId),
                    context.previousEmails
                );
            }
        },
        onSettled: (_, __, variables) => {
            // Always refetch after error or success
            queryClient.invalidateQueries({ 
                queryKey: contactKeys.emailLogs(variables.contactId) 
            });
            queryClient.invalidateQueries({ 
                queryKey: contactKeys.activities(variables.contactId) 
            });
        },
    });
};

/**
 * Verify email address
 */
export const useVerifyEmail = () => {
    return useMutation({
        mutationFn: (email: string) => verifyEmail({ email }),
    });
};

/**
 * Update profile picture
 */
export const useUpdateProfilePicture = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ contactId, data }: { contactId: number; data: any }) =>
            updateProfilePicture(contactId, data),
        onSuccess: (_, variables) => {
            // Invalidate contact detail to refetch
            queryClient.invalidateQueries({ 
                queryKey: contactKeys.detail(variables.contactId) 
            });
            queryClient.invalidateQueries({ 
                queryKey: contactKeys.activities(variables.contactId) 
            });
        },
    });
};

// ============================================
// UTILITY HOOKS
// ============================================

/**
 * Invalidate all contact-related queries
 * Useful when you need to force a complete refresh
 */
export const useInvalidateContactQueries = () => {
    const queryClient = useQueryClient();

    return (contactId: number) => {
        queryClient.invalidateQueries({ queryKey: contactKeys.detail(contactId) });
        queryClient.invalidateQueries({ queryKey: contactKeys.appointments(contactId) });
        queryClient.invalidateQueries({ queryKey: contactKeys.activities(contactId) });
        queryClient.invalidateQueries({ queryKey: contactKeys.callLogs(contactId) });
        queryClient.invalidateQueries({ queryKey: contactKeys.emailLogs(contactId) });
        queryClient.invalidateQueries({ queryKey: contactKeys.notes(contactId) });
        queryClient.invalidateQueries({ queryKey: contactKeys.tasks(contactId) });
    };
};

/**
 * Prefetch contact data
 * Useful for hover previews or anticipated navigation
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