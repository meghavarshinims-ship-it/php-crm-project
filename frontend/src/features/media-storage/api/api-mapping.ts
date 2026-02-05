import { STORAGE_PROVIDERS } from '../types'

export type API_NAMES =
  | 'LIST_FILES'
  | 'ADD_FILE'
  | 'ADD_FILE_CHUNK'
  | 'ADD_FOLDER'
  | 'RENAME_FOLDER'
  | 'TRASH_LIST'
  | 'SET_STORAGE'
  | 'DELETE_FILE'
  | 'HARD_DELETE_FILE'
  | 'RESTORE_FILE'
  | 'DOWNLOAD_FILE'

type Endpoint = string | ((...args: any[]) => string)

export const API_MAPPING: Record<
  API_NAMES,
  Record<STORAGE_PROVIDERS, Endpoint>
> = {
  LIST_FILES: {
    [STORAGE_PROVIDERS.GOOGLE_DRIVE]: '/drive-list',
    [STORAGE_PROVIDERS.FILESENTRY]: '/filesentry-files-list',
    [STORAGE_PROVIDERS.DROPBOX]: '/dropbox/list',
    [STORAGE_PROVIDERS.NONE]: '',
  },
  ADD_FILE: {
    [STORAGE_PROVIDERS.GOOGLE_DRIVE]: '/drive-upload',
    [STORAGE_PROVIDERS.FILESENTRY]: '/filesentry-upload',
    [STORAGE_PROVIDERS.DROPBOX]: '/dropbox/upload',
    [STORAGE_PROVIDERS.NONE]: '',
  },
   ADD_FILE_CHUNK: {
    [STORAGE_PROVIDERS.GOOGLE_DRIVE]: '/drive-chunk-upload',
    [STORAGE_PROVIDERS.FILESENTRY]: '/filesentry-chunk-upload',
    [STORAGE_PROVIDERS.DROPBOX]: '/dropbox/chunk-upload',
    [STORAGE_PROVIDERS.NONE]: '',
  },
  ADD_FOLDER: {
    [STORAGE_PROVIDERS.GOOGLE_DRIVE]: '/drive-folder',
    [STORAGE_PROVIDERS.FILESENTRY]: '/filesentry-folder',
    [STORAGE_PROVIDERS.DROPBOX]: '/dropbox/folder',
    [STORAGE_PROVIDERS.NONE]: '',
  },
  RENAME_FOLDER: {
    [STORAGE_PROVIDERS.GOOGLE_DRIVE]: (id: string) =>
      `/google-drive/rename/${id}`,
    [STORAGE_PROVIDERS.FILESENTRY]: (id: string) =>
      `/filesentry-folder-rename/${id}`,
    [STORAGE_PROVIDERS.DROPBOX]: (id: string) => `/dropbox/rename/${id}`,
    [STORAGE_PROVIDERS.NONE]: '',
  },
  TRASH_LIST: {
    [STORAGE_PROVIDERS.GOOGLE_DRIVE]: '/drive-trash',
    [STORAGE_PROVIDERS.FILESENTRY]: '/filesentry-trash',
    [STORAGE_PROVIDERS.DROPBOX]: '/dropbox/trash',
    [STORAGE_PROVIDERS.NONE]: '',
  },
  SET_STORAGE: {
    [STORAGE_PROVIDERS.GOOGLE_DRIVE]: '/google-set-storage',
    [STORAGE_PROVIDERS.FILESENTRY]: '/filesentry-set-storage',
    [STORAGE_PROVIDERS.DROPBOX]: '/dropbox/provider',
    [STORAGE_PROVIDERS.NONE]: '',
  },
  DELETE_FILE: {
    [STORAGE_PROVIDERS.GOOGLE_DRIVE]: (id: string) => `/drive-delete/${id}`,
    [STORAGE_PROVIDERS.FILESENTRY]: (id: string) => `/filesentry-delete/${id}`,
    [STORAGE_PROVIDERS.DROPBOX]: (id: string) => `/dropbox/delete/${id}`,
    [STORAGE_PROVIDERS.NONE]: '',
  },
  HARD_DELETE_FILE: {
    [STORAGE_PROVIDERS.GOOGLE_DRIVE]: (id: string) =>
      `/drive-hard-delete/${id}`,
    [STORAGE_PROVIDERS.FILESENTRY]: (id: string) => `/filesentry-hard-delete/${id}`,
    [STORAGE_PROVIDERS.DROPBOX]: (id: string) => `/dropbox/hard-delete/${id}`,
    [STORAGE_PROVIDERS.NONE]: '',
  },
  RESTORE_FILE: {
    [STORAGE_PROVIDERS.GOOGLE_DRIVE]: (id: string) => `/drive-restore/${id}`,
    [STORAGE_PROVIDERS.FILESENTRY]: (id: string) => `/filesentry-restore/${id}`,
    [STORAGE_PROVIDERS.DROPBOX]: (id: string) => `/dropbox/restore/${id}`,
    [STORAGE_PROVIDERS.NONE]: '',
  },
  DOWNLOAD_FILE: {
    [STORAGE_PROVIDERS.GOOGLE_DRIVE]: (id: string) => `/drive-download/${id}`,
    [STORAGE_PROVIDERS.FILESENTRY]: (id) => `/filesentry-download/${id}`,
    [STORAGE_PROVIDERS.DROPBOX]: (id: string) => `/dropbox/download/${id}`,
    [STORAGE_PROVIDERS.NONE]: '',
  },
}
