// src/features/upload/types/bulk-actions.types.ts

export interface BulkActionItem {
  id: number;
  action_label: string;
  operation: 'Import' | 'Export' | 'Delete';
  status: 'uploaded' | 'processing' | 'failed' | 'queued';
  user: {
    id: number;
    name: string;
    initials: string;
    color?: string;
  };
  created_at: string;
  completed_at: string | null;
  statistics?: {
    total: number;
    success: number;
    error: number;
  };
  file_name: string;
}

export interface BulkActionFilters {
  status?: string;
  operation?: string;
  user_id?: number;
  date_from?: string;
  date_to?: string;
}

export interface BulkActionStats {
  id: string;
  identifier: string;
  status: 'Success' | 'Error';
}

export interface BulkActionStatsData {
  all: number;
  success: number;
  error: number;
  successPercentage: number;
  errorPercentage: number;
  items: BulkActionStats[];
}

export interface UploadInfo {
  id: number;
  file_name: string;
  type: string;
}

export interface TotalsInfo {
  total_rows: number;
  success_count: number;
  warning_count: number;
  error_count: number;
  processing_status: string;
  processing_percentage: number;
  warning_percentage: number;
  error_percentage: number;
  success_percentage: number;
}

export interface LogEntry {
  id: number;
  contact_id?: number | null;
  row_number: number;
  status: string;
  first_name: string;
  last_name: string;
  email: string;
  message: string;
  created_at: string;
}

export interface PaginationInfo {
  next_cursor: number;
  has_more: boolean;
}

export interface BulkActionStatsResponse {
  upload: UploadInfo;
  totals: TotalsInfo;
  logs: LogEntry[];
  pagination: PaginationInfo;
}