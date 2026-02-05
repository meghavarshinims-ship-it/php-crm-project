import { useMutation,useQueryClient } from "@tanstack/react-query";
import { uploadMultipleFilesInChunks } from "../api/chunk-upload";
import { toast } from "@/lib/toast-utils";
import { STORAGE_PROVIDERS } from '../types'
import { useParams } from '@tanstack/react-router'
import { handleApiError } from "@/lib/api";

export const useChunkUploadMutation = (setUploadProgress: any) => {
      const queryClient = useQueryClient()

       const { storage } = useParams({
          from: '/$identifier/_authenticated/media-storage/$storage/$folderId/',
        })
      
        const provider = storage
          ?.toUpperCase()
          .replace(/-/g, '_') as STORAGE_PROVIDERS

  return useMutation({
    mutationFn: async ({ files, parentId,parentIds }: { files: File[]; parentId: string | number | null,parentIds: string[]}) => {

      return uploadMultipleFilesInChunks({
        files,
        parentId,
        parentIds,
        provider,
        onFileProgress: ({ fileName, progress }) => {
          setUploadProgress((prev:any) => ({
            ...prev,
            [fileName]: progress,
          }));
        },
      });
    },

    onSuccess: (_, variables) => {
      variables.files.forEach((file) => {
        setUploadProgress((prev:any) => ({ ...prev, [file.name]: 100 }));
      });
    },
        onSettled: () => {
    queryClient.invalidateQueries({ queryKey: ["list-files"] });
    },
    onError: (error, variables) => {
      const errorMessage = handleApiError(error);
      variables.files.forEach((file) => {
        toast.error(`${errorMessage} (${file.name})`, { duration: 4000 });
      });
    },
  });
};
