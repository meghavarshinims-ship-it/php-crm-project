import * as React from "react";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Command, CommandInput, CommandList, CommandEmpty, CommandItem } from "@/components/ui/command";
import { Check, X, Loader2 } from "lucide-react";
import './ContactDropDown.css'

export type EmailOption = {
  id: number;
  value: string;
  label: string;
};

export interface SearchableDropdownProps {
  options?: EmailOption[];
  value: EmailOption | EmailOption[] | null;
  onChange: (opt: EmailOption | EmailOption[] | null) => void;
  placeholder?: string;
  multiple?: boolean;
  onSearch?: (query: string) => Promise<EmailOption[]>;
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
  const [searchResults, setSearchResults] = React.useState<EmailOption[]>(propOptions);
  const [isLoading, setIsLoading] = React.useState(false);
  // const triggerRef = React.useRef<HTMLButtonElement>(null);

  const [isFocused, setIsFocused] = React.useState(false);

  const hasValue = multiple
    ? Array.isArray(value) && value.length > 0
    : !!value;

  const debouncedSearch = useDebounce(searchQuery, debounceMs);

  // Handle API search with debounce
  React.useEffect(() => {
    if (!onSearch) {
      // If no API search, just filter local options
      const filtered = propOptions.filter((opt) =>
        opt.label.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        opt.value.toLowerCase().includes(debouncedSearch.toLowerCase())
      );
      setSearchResults(filtered);
      return;
    }

    // API search
    if (debouncedSearch.trim().length === 0) {
      setSearchResults(propOptions);
      return;
    }

    setIsLoading(true);
    onSearch(debouncedSearch)
      .then((results: any) => {
        const data = results.contacts.data.map((c: any) => ({
          id: c.id,
          value: c.email,
          label: c.display_text || `${c.name}`,
        }));
        setSearchResults(data);
      })
      .catch((error) => {
        console.error("Search error:", error);
        setSearchResults([]);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [debouncedSearch, onSearch, propOptions]);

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
    setSearchQuery("");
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

  // const renderChips = () => {
  //   if (multiple && Array.isArray(value) && value.length > 0) {
  //     return (
  //       <div className="flex flex-wrap gap-2">
  //         {value.map((v, index) => (
  //           <div
  //             key={`${v.id}-${v.value}`}
  //             className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-full px-3 py-1 text-sm"
  //           >
  //             <div className={`w-6 h-6 rounded-full ${getAvatarColor(index)} flex items-center justify-center text-white text-xs font-semibold`}>
  //               {getInitials(v.value)}
  //             </div>
  //             <span className="text-gray-800">{v.value}</span>
  //             <button
  //               type="button"
  //               onClick={(e) => handleRemove(v, e)}
  //               className="hover:bg-blue-100 rounded-full p-0.5"
  //             >
  //               <X className="w-3 h-3 text-gray-600" />
  //             </button>
  //           </div>
  //         ))}
  //       </div>
  //     );
  //   }

  //   if (!multiple && value) {
  //     const v = value as EmailOption;
  //     return (
  //       <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-full px-3 py-1 text-sm">
  //         <div className={`w-6 h-6 rounded-full ${getAvatarColor(0)} flex items-center justify-center text-white text-xs font-semibold`}>
  //           {getInitials(v.label)}
  //         </div>
  //         <span className="text-gray-800">{v.value}</span>
  //         <button
  //           type="button"
  //           onClick={(e) => handleRemove(v, e)}
  //           className="hover:bg-blue-100 rounded-full p-0.5"
  //         >
  //           <X className="w-3 h-3 text-gray-600" />
  //         </button>
  //       </div>
  //     );
  //   }

  //   return null;
  // };

  // const hasValue = multiple
  //   ? Array.isArray(value) && value.length > 0
  //   : value !== null;


  const renderChips = () => {
    if (multiple && Array.isArray(value) && value.length > 0) {
      return (
        <div className="flex flex-wrap gap-2 items-center">
          {value.map((v: any, index: number) => (
            <div
              key={`${v.id}-${v.value}`}
              className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-full px-3 py-1 text-sm"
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

    // if (!multiple && value) {
    //   const v = value;
    //   return (
    //     <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-full px-3 py-1 text-sm">
    //       <div
    //         className={`w-6 h-6 rounded-full ${getAvatarColor(0)} flex items-center justify-center text-white text-xs font-semibold`}
    //       >
    //         {getInitials(v.label)}
    //       </div>
    //       <span className="text-gray-800">{v.value}</span>
    //       <button
    //         type="button"
    //         onClick={(e) => handleRemove(v, e)}
    //         className="hover:bg-blue-100 rounded-full p-0.5"
    //       >
    //         <X className="w-3 h-3 text-gray-600" />
    //       </button>
    //     </div>
    //   );
    // }

    return null;
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Command shouldFilter={false}>
        <PopoverTrigger asChild>
          <div className="flex-1 flex flex-wrap gap-2 items-center text-left w-full">
            {hasValue ? renderChips() : <span className="text-gray-500">{placeholder}</span>}
            <CommandInput
              value={searchQuery}
              className="w-full [&_[data-slot=command-input-wrapper]>svg]:hidden"
              onValueChange={setSearchQuery}
            />
          </div>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          sideOffset={4}
          className="p-0 w-[var(--radix-popover-trigger-width)]"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
          }}
        >
          <CommandList>
            {isLoading ? (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
              </div>
            ) : searchResults.length === 0 ? (
              <CommandEmpty>No results found.</CommandEmpty>
            ) : (
              searchResults.map((opt, index) => (
                <CommandItem
                  key={`${opt.id}-${opt.value}`}
                  onSelect={() => handleSelect(opt)}
                  className="flex items-center gap-3 cursor-pointer"
                >
                  <div className={`w-8 h-8 rounded-full ${getAvatarColor(index)} flex items-center justify-center text-white text-sm font-semibold flex-shrink-0`}>
                    {getInitials(opt.label)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-gray-900">{opt.label}</div>
                    <div className="text-sm text-gray-500 truncate">{opt.value}</div>
                  </div>
                  {isSelected(opt) && <Check className="w-4 h-4 text-blue-600 flex-shrink-0" />}
                </CommandItem>
              ))
            )}
          </CommandList>
        </PopoverContent>
      </Command>
    </Popover >
  );
}