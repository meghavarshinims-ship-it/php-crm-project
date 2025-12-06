import axios from "axios";
import { STORAGE_PROVIDERS } from '../types'
import { API_MAPPING } from './api-mapping'

const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB

type FileUploadProgress = {
  fileName: string;
  progress: number;
  success?: boolean;

};

export const uploadMultipleFilesInChunks = async ({
  files,
  parentId,
  onFileProgress,
  parentIds,
  provider
}: {
  files: File[];
  parentId: string | number | null;
  onFileProgress: (progress: FileUploadProgress) => void;
  parentIds: string[];
    provider: STORAGE_PROVIDERS,
}) => {
  const results: { fileName: string; success: boolean }[] = [];

  // Process files sequentially (one after another)
  for (const file of files) {
    // Reset progress for this file
    onFileProgress({ fileName: file.name, progress: 0 });

    try {
      const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
      const totalSize = file.size;

      // Upload chunks sequentially for this file
      for (let index = 0; index < totalChunks; index++) {
        const start = index * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);

        const fd = new FormData();
        fd.append("chunk", chunk);
        fd.append("file_name", file.name);
        fd.append("chunk_index", index.toString());
        fd.append("total_chunks", totalChunks.toString());
         fd.append("total_size", totalSize.toString()); 

        const normalizedParentId =
          !parentId || parentId === "root" || parentId === "home"
            ? "0"
            : parentId.toString();
        fd.append("parent_id", normalizedParentId);

        (parentIds ?? []).forEach(id => fd.append("parent_ids[]", id.toString()));

        await axios.post(API_MAPPING.ADD_FILE_CHUNK[provider] as string, fd, {
          headers: { "Content-Type": "multipart/form-data" },
          onUploadProgress: (e) => {
            const chunkProgress = e.loaded / e.total!;
            const totalProgress = ((index + chunkProgress) / totalChunks) * 100;
            onFileProgress({ 
              fileName: file.name, 
              progress: Math.min(Math.round(totalProgress), 99) // Cap at 99% until complete
            });
          },
        });
      }

      // Mark as complete
      results.push({ fileName: file.name, success: true });
      onFileProgress({ fileName: file.name, progress: 100, success: true });

    } catch (error) {
      console.error(`Failed to upload ${file.name}:`, error);
      results.push({ fileName: file.name, success: false });
      onFileProgress({ fileName: file.name, progress: 0, success: false });
    }
  }

  return results;
};