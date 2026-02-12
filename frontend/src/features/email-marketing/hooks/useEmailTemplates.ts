import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  EmailTemplateListResponse,
  getEmailTemplates,
  createEmailTemplate,
  EmailTemplateCreatePayload,
  getEmailTemplateById,
  deleteEmailTemplate,
  deleteEmailFolder,
  updateEmailTemplate,
  EmailTemplateUpdatePayload,
  getEmailFolders,
  createEmailFolder,
  EmailFolderListResponse,
  EmailFolderCreatePayload,
  getEmailFolderById,
  updateEmailFolder
} from "../api/EmailTemplatesApi"

import { toast } from "@/lib/toast-utils"

// 🧩 Fetch email template list (paginated + search)
// export const useEmailTemplates = (page: number, searchQuery: string) => {
//   return useQuery<EmailTemplateListResponse>({
//     queryKey: ["email-templates", page, searchQuery],
//     queryFn: () => getEmailTemplates(page, searchQuery),
//   })
// }
import { useTranslation } from "react-i18next";

// 🧩 Fetch email template list (paginated + search + optional folder)
export const useEmailTemplates = (
  page: number,
  searchQuery: string,
  folderId?: number | string,
  limit?: number
) => {
  return useQuery<EmailTemplateListResponse>({
    queryKey: ["email-templates", page, searchQuery, folderId ?? null, limit],
    queryFn: () => getEmailTemplates(page, searchQuery, folderId, limit),
  })
}

// 🧩 Fetch single email template by ID
export const useEmailTemplateById = (id?: number, enabled = true) => {
  return useQuery({
    queryKey: ["email-templates", id],
    queryFn: () => getEmailTemplateById(id!),
    enabled: !!id && enabled,
  })
}

// 🧩 Update email template
export const useUpdateEmailTemplate = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: EmailTemplateUpdatePayload }) =>
      updateEmailTemplate(id, payload),
    onSuccess: () => {
      const id = toast.success("Email template updated successfully", { duration: 3000 })
      // queryClient.invalidateQueries({ queryKey: ["email-templates"] })
      queryClient.invalidateQueries({ queryKey: ["email-folders"], exact: false })
      setTimeout(() => toast.dismiss(id), 3000)
    },
    onError: (error: any) => {
      console.error("Failed to update email template:", error)
      toast.error(
        error?.response?.data?.message ||
          "Failed to update template. Please try again.",
        { duration: 3000 }
      )
    },
  })
}

// 🧩 Create new email template
// export const useCreateEmailTemplate = () => {
//   const queryClient = useQueryClient()
//   return useMutation({
//     mutationFn: (payload: EmailTemplateCreatePayload) =>
//       createEmailTemplate(payload),
//     onSuccess: () => {
//       const id = toast.success("Email template created successfully", { duration: 3000 })
//       // queryClient.invalidateQueries({ queryKey: ["email-templates"] })
//       queryClient.invalidateQueries({ queryKey: ["email-folders"], exact: false })
//       setTimeout(() => toast.dismiss(id), 3000)
//     },
//     onError: (error: any) => {
//       console.error("Failed to create email template:", error)
//       toast.error(
//         error?.response?.data?.message ||
//           "Failed to create email template. Please try again.",
//         { duration: 3000 }
//       )
//     },
//   })
// }

export const useCreateEmailTemplate = (folderId?: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: EmailTemplateCreatePayload) => createEmailTemplate(payload),
    onSuccess: () => {
      const id = toast.success("Email template created successfully", { duration: 3000 });

      // ⬅️ Invalidate folder-specific template list
      if (folderId) {
        queryClient.invalidateQueries({
          queryKey: ["email-templates", folderId],
          exact: false, // include pagination/search keys
        });
      } else {
        queryClient.invalidateQueries({ queryKey: ["email-templates"], exact: false });
      }

      // ⬅️ Optional: refresh folder list
      queryClient.invalidateQueries({ queryKey: ["email-folders"], exact: false });

      setTimeout(() => toast.dismiss(id), 3000);
    },
    onError: (error: any) => {
      console.error("Failed to create email template:", error);
      toast.error(
        error?.response?.data?.message || "Failed to create email template. Please try again.",
        { duration: 3000 }
      );
    },
  });
};

// 🧩 Delete email template
export const useDeleteEmailTemplate = () => {
  const queryClient = useQueryClient()
      const { t } = useTranslation();
  
  return useMutation({
    mutationFn: (id: number) => deleteEmailTemplate(id),
    onSuccess: () => {
      const id = toast.success(t("sequence.email_sucess"), { duration: 3000 })
      // ✅ Refresh template list
      // queryClient.invalidateQueries({ queryKey: ["email-templates"] })
      queryClient.invalidateQueries({ queryKey: ["email-folders"], exact: false })
      setTimeout(() => toast.dismiss(id), 3000)
    },
    onError: (error: any) => {
      console.error("Failed to delete email template:", error)
      toast.error(
        error?.response?.data?.message ||
          "Failed to delete email template. Please try again.",
        { duration: 3000 }
      )
    },
  })
}

// 🧩 Fetch all folders
// 🧩 Fetch all folders
export const useEmailFolders = (page: number, searchQuery: string,  lang: string, limit?: number) => {
  return useQuery<EmailFolderListResponse>({
    queryKey: ["email-folders", page, searchQuery, lang, limit],
    queryFn: () => getEmailFolders(page, searchQuery, lang, limit), // ✅ FIXED
  })
}

// 🧩 Create new folder
export const useCreateEmailFolder = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: EmailFolderCreatePayload) =>
      createEmailFolder(payload),
    onSuccess: () => {
      const id = toast.success("Folder created successfully", { duration: 3000 })
      // queryClient.invalidateQueries({ queryKey: ["email-folders"] })
      queryClient.invalidateQueries({ queryKey: ["email-folders"], exact: false })
      setTimeout(() => toast.dismiss(id), 3000)
    },
    onError: (error: any) => {
      console.error("Failed to create folder:", error)
      toast.error(
        error?.response?.data?.message ||
          "Failed to create folder. Please try again.",
          { duration: 3000 }
      )
    },
  })
}

// 🧩 Delete email folder
export const useDeleteEmailFolder = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteEmailFolder(id),
    onSuccess: () => {
      const id = toast.success("Folder deleted successfully", { duration: 3000 })
      // ✅ Refresh the folder list
      // queryClient.invalidateQueries({ queryKey: ["email-folders"] })
      queryClient.invalidateQueries({ queryKey: ["email-folders"], exact: false })
      setTimeout(() => toast.dismiss(id), 3000)
    },
    onError: (error: any) => {
      console.error("Failed to delete folder:", error)
      toast.error(
        error?.response?.data?.message ||
          "Failed to delete folder. Please try again.",
          { duration: 3000 }
      )
    },
  })
}

// 🧩 Fetch single folder by ID
export const useEmailFolderById = (id?: number, enabled = true) => {
  return useQuery({
    queryKey: ["email-folder", id],
    queryFn: () => getEmailFolderById(id!),
    enabled: !!id && enabled,
  })
}

// 🧩 Update email folder
export const useUpdateEmailFolder = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: { name: string } }) =>
      updateEmailFolder(id, payload),
    onSuccess: () => {
      const id = toast.success("Folder renamed successfully", { duration: 3000 })
      // queryClient.invalidateQueries({ queryKey: ["email-folders"] })
      queryClient.invalidateQueries({ queryKey: ["email-folders"], exact: false })
      setTimeout(() => toast.dismiss(id), 3000)
    },
    onError: (error: any) => {
      console.error("Failed to rename folder:", error)
      toast.error(
        error?.response?.data?.message ||
          "Failed to rename folder. Please try again.",
          { duration: 3000 }
      )
    },
  })
}
