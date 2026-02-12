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

    onSuccess: (data, variables) => {
      data.forEach((result) => {
        if (result.success) {
           setUploadProgress((prev:any) => ({ ...prev, [result.fileName]: 100 }));
        } else {
           const errorMessage = handleApiError(result.error);
           toast.error(`${errorMessage} (${result.fileName})`, { duration: 4000 });
           setUploadProgress((prev:any) => ({ ...prev, [result.fileName]: -1 }));
        }
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["list-files"] });
    },
  });
};
