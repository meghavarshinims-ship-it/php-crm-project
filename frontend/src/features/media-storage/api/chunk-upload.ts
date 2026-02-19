import axios from "axios";
import { STORAGE_PROVIDERS } from '../types';
import { API_MAPPING } from './api-mapping';

type FileUploadProgress = {
  fileName: string;
  progress: number;
  success?: boolean;
};

// 🔥 Dynamic chunk size based on file size
const getDynamicChunkSize = (fileSize: number) => {
  if (fileSize < 10 * 1024 * 1024) return 5 * 1024 * 1024;        // 5MB for files < 10MB
  if (fileSize < 50 * 1024 * 1024) return 10 * 1024 * 1024;       // 10MB for files < 50MB
  if (fileSize < 200 * 1024 * 1024) return 20 * 1024 * 1024;      // 20MB for files < 200MB
  if (fileSize < 500 * 1024 * 1024) return 30 * 1024 * 1024;      // 30MB for files < 500MB
  return 50 * 1024 * 1024;                                        // 50MB for large files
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
  provider: STORAGE_PROVIDERS;
}) => {

  const results: { fileName: string; success: boolean; error?: any }[] = [];

  for (const file of files) {
    let lastProgress = 0;
    onFileProgress({ fileName: file.name, progress: 0 });

    try {
      const CHUNK_SIZE = getDynamicChunkSize(file.size);
      const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
      const totalSize = file.size;

      // 🔥 Parallel chunk upload with concurrency limit
      const CONCURRENT_UPLOADS = 1; // Upload 1 chunk at a time (Sequential)
      const chunks: Array<{ index: number; blob: Blob }> = [];

      // Prepare all chunks
      for (let index = 0; index < totalChunks; index++) {
        const start = index * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, file.size);
        chunks.push({ index, blob: file.slice(start, end, file.type) });
      }

      // Upload chunks in batches
      for (let i = 0; i < chunks.length; i += CONCURRENT_UPLOADS) {
        const batch = chunks.slice(i, Math.min(i + CONCURRENT_UPLOADS, chunks.length));

        await Promise.all(
          batch.map(async ({ index, blob }) => {
            const fd = new FormData();
            fd.append("chunk", blob);
            fd.append("file_name", file.name);
            fd.append("mime_type", file.type);
            fd.append("chunk_index", index.toString());
            fd.append("total_chunks", totalChunks.toString());
            fd.append("total_size", totalSize.toString());

            const normalizedParentId =
              !parentId || parentId === "root" || parentId === "home"
                ? "0"
                : parentId.toString();

            fd.append("parent_id", normalizedParentId);
            (parentIds ?? []).forEach(id =>
              fd.append("parent_ids[]", id.toString())
            );

            // 🔥 Simplified retry mechanism (reduced from 3 to 2 attempts)
            let attempts = 0;
            while (attempts < 2) {
              try {
                await axios.post(
                  API_MAPPING.ADD_FILE_CHUNK[provider] as string,
                  fd,
                  {
                    headers: { "Content-Type": "multipart/form-data" },
                    onUploadProgress: (e) => {
                      const chunkProgress = e.loaded / e.total!;
                      const totalProgress = ((index + chunkProgress) / totalChunks) * 100;

                      const safeProgress = Math.min(
                        Math.max(lastProgress, Math.round(totalProgress)),
                        99 // cap at 99% until full completion
                      );

                      lastProgress = safeProgress;

                      onFileProgress({
                        fileName: file.name,
                        progress: safeProgress
                      });
                    }
                  }
                );
                break; // Success, exit retry loop
              } catch (error) {
                attempts++;
                if (attempts >= 2) throw error;
                // Wait 500ms before retry
                await new Promise(resolve => setTimeout(resolve, 500));
              }
            }
          })
        );
      }

      // Complete
      results.push({ fileName: file.name, success: true });
      onFileProgress({ fileName: file.name, progress: 100, success: true });

    } catch (error) {
      console.error(`Failed to upload ${file.name}:`, error);

      results.push({ fileName: file.name, success: false, error });
      onFileProgress({
        fileName: file.name,
        progress: lastProgress,
        success: false
      });
    }
  }

  return results;
};
