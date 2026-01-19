import * as React from "react";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Command, CommandInput, CommandList, CommandEmpty, CommandItem } from "@/components/ui/command";
import { Check, X, Loader2 } from "lucide-react";
import './ContactDropDown.css'

export type EmailOption = {
  id: number;
  value: string;
  label: string;
  icon?: React.ReactNode;
};

export interface SearchableDropdownProps {
  options?: EmailOption[];
  value: EmailOption | EmailOption[] | null;
  onChange: (opt: EmailOption | EmailOption[] | null) => void;
  placeholder?: string;
  multiple?: boolean;
  onSearch?: (query: string, cursor: string | null) => Promise<any>;
  debounceMs?: number;
}

// Debounce hook
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = React.useState<T>(value);

  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

export function SearchableDropdown({
  options: propOptions = [],
  value,
  onChange,
  placeholder = "Select...",
  multiple = false,
  onSearch,
  debounceMs = 300,
}: SearchableDropdownProps) {
  const [open, setOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [searchResults, setSearchResults] = React.useState<EmailOption[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  // Pagination state
  // const [page, setPage] = React.useState<number | string>(1);
  const [cursor, setCursor] = React.useState<string | null>(null);
  const [hasMore, setHasMore] = React.useState(false);
  const observerTarget = React.useRef(null);

  const hasValue = multiple
    ? Array.isArray(value) && value.length > 0
    : !!value;

  const debouncedSearch = useDebounce(searchQuery, debounceMs);

  // Refs for stable access inside observer
  // const pageRef = React.useRef<number | string>(1);
  const cursorRef = React.useRef<string | null>(null);
  const isLoadingRef = React.useRef(false);
  const hasMoreRef = React.useRef(true);
  const onSearchRef = React.useRef(onSearch);
  const optionsRef = React.useRef(propOptions);

  // Sync state with refs
  React.useEffect(() => {
    isLoadingRef.current = isLoading;
  }, [isLoading]);

  React.useEffect(() => {
    onSearchRef.current = onSearch;
  }, [onSearch]);

  React.useEffect(() => {
    optionsRef.current = propOptions;
  }, [propOptions]);

  // Initial load or prop options change
  React.useEffect(() => {
    if (!onSearch) {
      setSearchResults(propOptions);
    }
  }, [propOptions, onSearch]);

  const loadData = React.useCallback(async (query: string, cursor: string | null, isNewSearch: boolean) => {
    const searchFn = onSearchRef.current;

    // If no search function, perform local filtering on the stable options ref
    if (!searchFn) {
      const currentOpts = optionsRef.current;
      const filtered = currentOpts.filter((opt) =>
        opt.label.toLowerCase().includes(query.toLowerCase()) ||
        opt.value.toLowerCase().includes(query.toLowerCase())
      );
      setSearchResults(filtered);
      return;
    }

    // Prevent duplicate calls
    if (!isNewSearch && (isLoadingRef.current || !hasMoreRef.current)) return;

    setIsLoading(true);
    // isLoadingRef.current = true; // Synced via effect, but good to ensure logic flow if calling immediately?
    // Actually, setting state triggers re-render, effect syncs ref. But inside async flow, we should rely on state or local var.

    try {
      // Pass page or cursor depending on what we have. 
      const results = await searchFn(query, cursor);

      let contactsData = [];
      let meta = null;

      if (results?.contacts?.original) {
        contactsData = results.contacts.original.data || [];
        meta = results.contacts.original.meta;
      } else if (results?.original) { // Handle the response structure provided: results.original.data
        contactsData = results.original.data || [];
        meta = results.original.meta;
      } else if (results?.contacts?.data) {
        contactsData = results.contacts.data || [];
        meta = results.contacts;
      } else if (Array.isArray(results?.contacts)) {
        contactsData = results.contacts;
      } else if (results?.data) {
        contactsData = results.data;
        meta = results.meta || results;
      } else {
        contactsData = Array.isArray(results) ? results : [];
      }

      const formattedData: EmailOption[] = contactsData.map((c: any) => ({
        id: c.id,
        value: c.email,
        label: c.display_text || `${c.name}`,
      }));

      // Calculate hasMore logic
      let shouldLoadMore = false;
      let nextCursorVal = null;

      if (meta) {
        // Support Cursor Pagination
        if (meta.next_cursor) {
          shouldLoadMore = true; // explicitly set by API
          nextCursorVal = meta.next_cursor;
        } else if (meta.has_more !== undefined) {
          shouldLoadMore = meta.has_more;
        } else {
          // Fallback to standard page calculation
          const totalPages = meta.last_page || (meta.total && meta.per_page ? Math.ceil(meta.total / meta.per_page) : 1);
          const currentPage = meta.current_page || 1;
          shouldLoadMore = currentPage < totalPages;
        }
      } else {
        shouldLoadMore = formattedData.length >= 10;
      }

      if (isNewSearch) {
        setSearchResults(formattedData);
        if (formattedData.length === 0) shouldLoadMore = false;
      } else {
        // Stop if no data returned
        if (formattedData.length === 0) shouldLoadMore = false;

        setSearchResults((prev) => {
          const existingIds = new Set(prev.map(p => p.id));
          const newItems = formattedData.filter(d => !existingIds.has(d.id));

          // CRITICAL: If we fetched data but everything was a duplicate, stop pagination to prevent loop
          if (newItems.length === 0 && formattedData.length > 0) {
            shouldLoadMore = false;
            hasMoreRef.current = false; // Update ref immediately
            setHasMore(false);
          }

          return [...prev, ...newItems];
        });
      }

      setHasMore(shouldLoadMore);
      hasMoreRef.current = shouldLoadMore;

      if (nextCursorVal) {
        setCursor(nextCursorVal);
        cursorRef.current = nextCursorVal;
      } else {
        setCursor(null);
        cursorRef.current = null;
      }

    } catch (error) {
      console.error("Search error:", error);
      if (isNewSearch) setSearchResults([]);
    } finally {
      setIsLoading(false);
    }
  }, []); // ✅ No dependencies means stable function reference!

  // Effect when search query changes
  React.useEffect(() => {
    if (!open) return; // ✅ Only fetch when open

    // Reset Everything
    // setPage(1);
    // pageRef.current = 1;
    setHasMore(true);
    hasMoreRef.current = true;
    setCursor(null);
    cursorRef.current = null;

    loadData(debouncedSearch, null, true);
  }, [debouncedSearch, loadData, open]);

  // Infinite scroll observer
  React.useEffect(() => {
    const element = observerTarget.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        // Check refs for most up-to-date status without needing dependency re-binding
        if (first.isIntersecting && hasMoreRef.current && !isLoadingRef.current) {
          if (cursorRef.current) {
            loadData(debouncedSearch, cursorRef.current, false);
          }
        }
      },
      {
        threshold: 0.1,
        rootMargin: '100px',
      }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [debouncedSearch, loadData, isLoading, searchResults.length]); // ✅ Dependencies updated to ensure observer attaches when element renders


  const isSelected = (opt: EmailOption) => {
    if (multiple && Array.isArray(value)) {
      return value.some((v) => v.id === opt.id && v.value === opt.value);
    }
    return !multiple && (value as EmailOption | null)?.id === opt.id && (value as EmailOption | null)?.value === opt.value;
  };

  const handleSelect = (opt: EmailOption) => {
    if (multiple) {
      const arr = (value as EmailOption[]) || [];
      if (isSelected(opt)) {
        onChange(arr.filter((v) => v.id !== opt.id));
      } else {
        onChange([...arr, opt]);
      }
    } else {
      onChange(opt);
      setOpen(false);
    }
    // Don't clear search on selection for multiple, user might want to search more
    if (!multiple) setSearchQuery("");
  };

  const handleRemove = (opt: EmailOption, e: React.MouseEvent) => {
    e.stopPropagation();
    if (multiple && Array.isArray(value)) {
      onChange(value.filter((v) => v.id !== opt.id));
    } else {
      onChange(null);
    }
  };

  const getAvatarColor = (index: number) => {
    const colors = [
      "bg-blue-500",
      "bg-purple-500",
      "bg-pink-500",
      "bg-green-500",
      "bg-yellow-500",
      "bg-red-500",
      "bg-indigo-500",
      "bg-teal-500",
    ];
    return colors[index % colors.length];
  };

  const getInitials = (label: string) => {
    if (!label || typeof label !== 'string') return '?';
    const trimmed = label.trim();
    if (!trimmed) return '?';
    const words = trimmed.split(" ");
    if (words.length >= 2 && words[0][0] && words[1][0]) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }
    return trimmed.substring(0, 1).toUpperCase();
  };

  const renderSelection = () => {
    if (multiple && Array.isArray(value) && value.length > 0) {
      return (
        <div className="flex flex-wrap gap-2 items-center">
          {value.map((v: any, index: number) => (
            <div
              key={`${v.id}-${v.value}`}
              className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-full pl-1 pr-3 py-1 text-sm"
            >
              <div
                className={`w-6 h-6 rounded-full ${getAvatarColor(index)} flex items-center justify-center text-white text-xs font-semibold`}
              >
                {getInitials(v.value)}
              </div>
              <span className="text-gray-800">{v.value}</span>
              <button
                type="button"
                onClick={(e) => handleRemove(v, e)}
                className="hover:bg-blue-100 rounded-full p-0.5"
              >
                <X className="w-3 h-3 text-gray-600" />
              </button>
            </div>
          ))}
        </div>
      );
    }

    if (!multiple && value && !Array.isArray(value)) {
      return (
        <div className="flex items-center gap-2">
          {value.icon && <span>{value.icon}</span>}
          <span className="text-gray-700">{value.label || value.value}</span>
        </div>
      );
    }

    return <span className="text-gray-500">{placeholder}</span>;
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div
          tabIndex={0}
          className="flex w-full items-center justify-between rounded-md border border-[#e2e8f0] bg-white px-3 py-1 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer min-h-[32px]"
          onClick={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setOpen(true);
            }
          }}
        >
          <div className="flex flex-1 flex-wrap gap-2 items-center overflow-auto max-h-[35px]">
            {renderSelection()}
          </div>
          {/* Chevron Icon mimicking Select */}
          <svg
            width="15"
            height="15"
            viewBox="0 0 15 15"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4 opacity-50 ml-2 flex-shrink-0"
          >
            <path
              d="M4.93179 5.43179C4.75605 5.60753 4.75605 5.89245 4.93179 6.06819C5.10753 6.24392 5.39245 6.24392 5.56819 6.06819L7.49999 4.13638L9.43179 6.06819C9.60753 6.24392 9.89245 6.24392 10.0682 6.06819C10.2439 5.89245 10.2439 5.60753 10.0682 5.43179L7.81819 3.18179C7.73379 3.0974 7.61933 3.04999 7.49999 3.04999C7.38064 3.04999 7.26618 3.0974 7.18179 3.18179L4.93179 5.43179ZM10.0682 9.56819C10.2439 9.39245 10.2439 9.10753 10.0682 8.93179C9.89245 8.75606 9.60753 8.75606 9.43179 8.93179L7.49999 10.8636L5.56819 8.93179C5.39245 8.75606 5.10753 8.75606 4.93179 8.93179C4.75605 9.10753 4.75605 9.39245 4.93179 9.56819L7.18179 11.8182C7.26618 11.9026 7.38064 11.95 7.49999 11.95C7.61933 11.95 7.73379 11.9026 7.81819 11.8182L10.0682 9.56819Z"
              fill="currentColor"
              fillRule="evenodd"
              clipRule="evenodd"
            ></path>
          </svg>
        </div>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={4}
        className="p-0 w-[var(--radix-popover-trigger-width)]"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          inputRef.current?.focus();
        }}
        onInteractOutside={(e) => {
          if (e.target instanceof Element && e.target.hasAttribute("data-radix-focus-guard")) {
            e.preventDefault();
          }
        }}
      >
        <Command shouldFilter={false} className="w-full">
          {/* Search Input Moved Inside Dropdown */}
          <CommandInput
            ref={inputRef}
            value={searchQuery}
            className="h-9 border-b focus:ring-0"
            onValueChange={setSearchQuery}
            placeholder={placeholder || "Search..."}
          />
          <CommandList className="max-h-[300px] overflow-y-auto">
            {searchResults.length === 0 && !isLoading ? (
              <CommandEmpty>No results found.</CommandEmpty>
            ) : (
              <>
                {searchResults.map((opt, index) => (
                  <CommandItem
                    key={`${opt.id}-${opt.value}`}
                    value={opt.value + " " + opt.label}
                    onSelect={() => handleSelect(opt)}
                    className="flex items-center gap-3 cursor-pointer"
                  >
                    {opt.icon ? (
                      <div className="w-8 h-8 flex items-center justify-center shrink-0">
                        {opt.icon}
                      </div>
                    ) : (
                      <div className={`w-8 h-8 rounded-full ${getAvatarColor(index)} flex items-center justify-center text-white text-sm font-semibold flex-shrink-0`}>
                        {getInitials(opt.value)}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-gray-900">{opt.label}</div>
                      <div className="text-sm text-gray-500 truncate">{opt.value}</div>
                    </div>
                    {isSelected(opt) && <Check className="w-4 h-4 text-blue-600 flex-shrink-0" />}
                  </CommandItem>
                ))}

                {isLoading && (
                  <div className="flex items-center justify-center py-2">
                    <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                  </div>
                )}

                <div ref={observerTarget} style={{ height: "1px" }} />
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}