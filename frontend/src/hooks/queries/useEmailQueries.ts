import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { getInboxEmail, ThreadEmail, sentEmail } from "@/api/emailApi";

export const emailKeys = {
  all: ["emails"] as const,
  inbox: (fromEmail?: string, lang?: string, is_read?: number, search?: string) => [...emailKeys.all, "inbox", fromEmail, lang, is_read, search] as const,
  sent: (fromEmail?: string, lang?: string) => [...emailKeys.all, "sent", fromEmail, lang] as const,
};

export const useInfiniteEmails = (
  fromEmail?: string,
  lang?: string,
  enabled = true,
  is_read?: number, // Add is_read
  search?: string // Add search
) => {
  return useInfiniteQuery({
    queryKey: emailKeys.inbox(fromEmail, lang, is_read, search),
    queryFn: ({ pageParam = undefined }) => getInboxEmail(fromEmail, lang, pageParam, is_read, search),
    getNextPageParam: (lastPage: any) => {
      // 1. Check for cursor in nested 'data.meta' (Laravel ResourceCollection via apiResponse)
      const nextCursorNested = lastPage.data?.meta?.next_cursor;
      if (nextCursorNested) return nextCursorNested;

      // 2. Check for cursor in top-level 'meta' (Standard API response)
      const nextCursorTop = lastPage.meta?.next_cursor || lastPage.next_cursor;
      if (nextCursorTop) return nextCursorTop;

      return undefined;
    },
    initialPageParam: undefined, // Cursor starts undefined/null
    staleTime: 0, // Always stale to ensure interval triggers
    refetchInterval: 30 * 1000, // Auto-refresh every 30 seconds
    refetchIntervalInBackground: false, // Only poll when window is active
    enabled: enabled,
  });
};

export const useEmailThread = (
  emailId: number | null,
  lang?: string,
  fromEmail?: string,
  enabled = true
) => {
  return useQuery({
    queryKey: [...emailKeys.all, "thread", emailId, lang, fromEmail] as const,
    queryFn: () => ThreadEmail(emailId!, lang, fromEmail),
    staleTime: 0, // Always stale
    refetchInterval: 30 * 1000, // Auto-refresh every 30 seconds
    refetchIntervalInBackground: false,
    enabled: !!emailId && enabled,
  });
};

export const useSentEmails = (
  fromEmail?: string,
  lang?: string,
  enabled = true
) => {
  return useQuery({
    queryKey: emailKeys.sent(fromEmail, lang),
    queryFn: () => sentEmail(fromEmail, lang),
    staleTime: 0,
    refetchInterval: 30 * 1000,
    refetchIntervalInBackground: false,
    enabled: enabled,
  });
};
