// src/hooks/useDefaultEmailTemplates.ts

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
    getDefaultEmailTemplates,
    getDefaultEmailTemplateById,
    createDefaultEmailTemplate,
    updateDefaultEmailTemplate,
    deleteDefaultEmailTemplate,
} from "@/api/defaultEmailTemplatesListApi"

// 🔹 Get all templates
export const useDefaultEmailTemplates = (page = 1, search = "") =>
    useQuery({
        queryKey: ["default-email-templates", page, search],
        queryFn: () => getDefaultEmailTemplates(page, search),
    })

// 🔹 Get by ID
export const useDefaultEmailTemplate = (id: number) =>
    useQuery({
        queryKey: ["default-email-template", id],
        queryFn: () => getDefaultEmailTemplateById(id),
        enabled: !!id,
    })

// 🔹 Create template
export const useCreateDefaultEmailTemplate = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: createDefaultEmailTemplate,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["default-email-templates"] })
        },
    })
}

// 🔹 Update template
export const useUpdateDefaultEmailTemplate = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: ({ id, payload }: { id: number; payload: any }) =>
            updateDefaultEmailTemplate(id, payload),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["default-email-templates"] })
        },
    })
}

// 🔹 Delete template
export const useDeleteDefaultEmailTemplate = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: deleteDefaultEmailTemplate,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["default-email-templates"] })
        },
    })
}
