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