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
} from "../api/EmailTemplatesApi"
import { toast } from "@/lib/toast-utils"

// 🧩 Fetch email template list (paginated + search)
export const useEmailTemplates = (page: number, searchQuery: string) => {
  return useQuery<EmailTemplateListResponse>({
    queryKey: ["email-templates", page, searchQuery],
    queryFn: () => getEmailTemplates(page, searchQuery),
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
export const useEmailFolders = () => {
  return useQuery<EmailFolderListResponse>({
    queryKey: ["email-folders"],
    queryFn: getEmailFolders,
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
