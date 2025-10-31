import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  EmailTemplateListResponse,
  getEmailTemplates,
  createEmailTemplate,
  EmailTemplateCreatePayload,
  getEmailFolders,
  createEmailFolder,
  EmailFolderListResponse,
  EmailFolderCreatePayload,
  getEmailTemplateById
} from "../api/EmailTemplatesApi"
import { toast } from "@/lib/toast-utils"

// 🧩 Fetch email template list (paginated + search)
export const useEmailTemplates = (page: number, searchQuery: string) => {
  return useQuery<EmailTemplateListResponse>({
    queryKey: ["email-templates", page, searchQuery],
    queryFn: () => getEmailTemplates(page, searchQuery),
  })
}

// 🧩 Fetch single email template by ID
export const useEmailTemplateById = (id?: number, enabled = true) => {
  return useQuery({
    queryKey: ["email-template", id],
    queryFn: () => getEmailTemplateById(id!),
    enabled: !!id && enabled, // only run if id is available
  })
}

// 🧩 Create new email template
export const useCreateEmailTemplate = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: EmailTemplateCreatePayload) =>
      createEmailTemplate(payload),
    onSuccess: () => {
      const id = toast.success("Email template created successfully")
      queryClient.invalidateQueries({ queryKey: ["email-templates"] })
      setTimeout(() => toast.dismiss(id), 3000)
    },
    onError: (error: any) => {
      console.error("Failed to create email template:", error)
      toast.error(
        error?.response?.data?.message ||
          "Failed to create email template. Please try again."
      )
    },
  })
}

// 🧩 Fetch all folders
export const useEmailFolders = (page: number, searchQuery: string) => {
  return useQuery<EmailFolderListResponse>({
    queryKey: ["email-folders", page, searchQuery],
    queryFn: () => getEmailFolders(page, searchQuery), // ✅ FIXED
  })
}

// 🧩 Create new folder
export const useCreateEmailFolder = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: EmailFolderCreatePayload) =>
      createEmailFolder(payload),
    onSuccess: () => {
      const id = toast.success("Folder created successfully")
      queryClient.invalidateQueries({ queryKey: ["email-folders"] })
      setTimeout(() => toast.dismiss(id), 3000)
    },
    onError: (error: any) => {
      console.error("Failed to create folder:", error)
      toast.error(
        error?.response?.data?.message ||
          "Failed to create folder. Please try again."
      )
    },
  })
}
