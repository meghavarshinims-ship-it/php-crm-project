"use client";
 
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { X, ShoppingBag, Lock, ChevronDown, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from 'sonner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
 
import { useEffect, useState } from "react";
import { Label } from "@/components/ui/label";
import { getCountries } from "@/api/contact";
import { getUserLocation } from "@/api/Employee";
import { getAvailableNumbers, getAvailableNumbersByState, purchasePhoneNumber } from "@/api/availablePhoneNo";
import chattingIcon from "@/assets/phoneNumber/chatting.svg";
import mmsIcon from "@/assets/phoneNumber/mms.svg";
import callIcon from "@/assets/phoneNumber/phone-call.svg";
// Searchable Select
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { getStatesByCountry } from "./apiStates";
import { useTranslation } from "react-i18next";
 
export default function BuyNumberDialog({
  children,
  onSuccess, // ✅ add this prop
}: {
  children: React.ReactNode;
  onSuccess?: () => void; // ✅ optional callback prop
}) {
  const { t,i18n } = useTranslation();
  const [selected, setSelected] = useState("");
  const [, setSelectedPhone] = useState<string>("");
  const [numbers, setNumbers] = useState([]);
  const [open, setOpen] = useState(false);
  const [openCountrySelect, setOpenCountrySelect] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState<string>("");
  const [countryOptions, setCountryOptions] = useState<{ label: string; value: string }[]>([]);

  const [loadingNumbers, setLoadingNumbers] = useState(false);
  const [showStateUI, setShowStateUI] = useState(false);
  // STATE DROPDOWN STATES
  const [openStateSelect, setOpenStateSelect] = useState(false);
  const [selectedState, setSelectedState] = useState("");
  const [stateSearchTerm, setStateSearchTerm] = useState("");
  const [stateOptions, setStateOptions] = useState<
    { label: string; value: string }[]
  >([]);

  const filteredStates = stateOptions.filter((state) =>
    state.label.toLowerCase().includes(stateSearchTerm.toLowerCase())
  );
  const [countries, setCountries] = useState<any[]>([]);
  const [userCountryId, setUserCountryId] = useState<string>("");

  useEffect(() => {
    getUserLocation().then((res) => {
      const cid = String(res?.country?.id);
      setUserCountryId(cid);       // cache it
      setSelectedCountry(cid);     // set initially
    });
  }, []);

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const countriesRes = await getCountries(i18n.language);
        setCountries(countriesRes); // ⭐ store actual API response here

        setCountryOptions(
          countriesRes.map((c: any) => ({
            label: c.name,
            value: String(c.id),
            is_region_support: c.is_region_support, // ⭐ add this
          }))
        );
      } catch (err) {
        console.error("Failed to load countries:", err);
      }
    };
 
    getUserLocation().then((res) => {
      setSelectedCountry(String(res?.country?.id));
    });
 
    fetchOptions();
  }, [i18n.language]);

  const handleProceedToBuy = async () => {
    if (!selected) return;
    setSelectedPhone(selected);
    try {
      const res = await purchasePhoneNumber(selected);
      toast.success(res.message, { duration: 3000 });
      setOpen(false);

      // ✅ Trigger table reload from parent
      onSuccess?.();
    } catch (err) {
      console.error("Failed to load numbers:", err);
    }
  };

  const handleCountryChange = async (val: string) => {
    if (val !== selectedCountry) {
      setSelectedCountry(val);
      setLoadingNumbers(true); // START LOADING

      // Find selected country
      const selected = countries.find((c) => c.id === Number(val));

      if (!selected) {
        console.error("Country not found");
        setLoadingNumbers(false);
        return;
      }
      console.log("Selected country details:", selected);

      // If is_region_support = 1 → Show state UI
      if (selected.is_region_support === 1) {
        console.log("Region support enabled → show state UI");
        setShowStateUI(true);
        setNumbers([]);        // clear old numbers
        setLoadingNumbers(false);
        return;
      }

      // If is_region_support = 0 → Call API
      try {
        setShowStateUI(false);      // ⭐ Hide state UI
        setSelectedState("");       // ⭐ Clear old state selection

        const res = await getAvailableNumbers(val);
        setNumbers(res || []);

        console.log("SelectedCountry:", val)
        console.log("Phone NUmbers:", res)
      } catch (err) {
        console.error("Failed to load numbers:", err);
      } finally {
        setLoadingNumbers(false); // STOP LOADING
      }
    }
  };

  const handleCountryStateChange = async (country_id: string, state_id: string) => {
    if (!country_id || !state_id) return;

    setLoadingNumbers(true);

    try {
      const res = await getAvailableNumbersByState(country_id, state_id);
      setNumbers(res || []);
    } catch (err) {
      console.error("Failed to load numbers:", err);
    } finally {
      setLoadingNumbers(false);
    }
  };

  return (
    <Dialog open={open} 
      onOpenChange={(isOpen) => {
        setOpen(isOpen);

        // Reset selected state and selected number when dialog closes
        if (!isOpen) {
          // RESET ON CLOSE
          setSelected("");
          setNumbers([]);
          setShowStateUI(false);
          setSelectedState("");
          setStateOptions([]);
          setStateSearchTerm("");
          setSelectedCountry("");

          return;
        }
        // ⭐ Use cached country ID instead of calling API again
        setSelectedCountry(userCountryId);
      }}
    >
      <DialogTrigger asChild>{children}</DialogTrigger>
 
      <DialogContent className="rounded-lg p-0 overflow-hidden w-[95vw] md:max-w-[85%] lg:max-w-[900px] xl:max-w-[1024px]">
        {/* Header */}
        <div className="px-3 sm:px-6 pt-6 pb-4 border-b sticky top-0 bg-white z-10">
          <div className="flex items-start justify-between">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-[16px] sm:text-xl font-semibold">
                <Lock className="w-5 h-5" /> {t("phone.buy_number")}
              </DialogTitle>
              <p className="text-sm text-muted-foreground text-left">
              {t("phone.buy_desc")}{" "}
                <a href="https://help.leadconnectorhq.com/support/solutions/articles/48001239675-how-to-purchase-a-phone-number-for-your-business" className="text-blue-600 hover:underline">
                {t("phone.learn_more")}
                </a>
              </p>
            </DialogHeader>
 
            <DialogClose className="absolute right-4 top-6 rounded-sm opacity-70 hover:opacity-100">
              <X className="h-5 w-5" />
            </DialogClose>
          </div>
        </div>
 
        {/* Scrollable Body */}
        <div className="px-3 lg:px-6 py-0 bg-muted/30">
          <div className="flex flex-col md:flex-row gap-2 items-center">
            <div className="mb-2 md:mb-5 w-full sm:w-auto">
              <Label className="block font-medium text-sm mb-1">
               {t("phone.select_country")}
              </Label>
  
              <div className="flex gap-3 flex-wrap">
                {/* ✅ Searchable Country Select */}
                <Popover open={openCountrySelect} onOpenChange={setOpenCountrySelect}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      className="w-full sm:w-64 justify-between bg-white max-w-[260px]"
                    >
                      {selectedCountry
                        ? countryOptions.find((c) => c.value === selectedCountry)?.label
                        : "Select Country"}
                      <ChevronDown className="h-4 w-4 opacity-50" />
                    </Button>
                  </PopoverTrigger>
  
                  <PopoverContent className="p-0 w-full sm:w-64 max-w-[260px]">
                  <Command>
                    <CommandInput
                      placeholder= {t("phone.placeholder_country")}
                      className="h-9"
                    />
                    <CommandEmpty>{t("phone.no_country")}</CommandEmpty>
                
                    {/* Set fixed height + scrollable list */}
                    
                      <CommandGroup>
                        <div
                          className="max-h-56 overflow-y-auto custom-scroll"
                          style={{ overscrollBehavior: "contain", pointerEvents: "auto" }}
                          onWheel={(e) => e.stopPropagation()}
                        >
                            {countryOptions.map((country) => (
                              <CommandItem
                                key={country.value}
                                value={country.label}
                                // onSelect={() => {
                                //   handleCountryChange(country.value);
                                //   setOpenCountrySelect(false);
                                // }}
                                onSelect={async () => {
                                  setSelectedCountry(country.value);
                                  setOpenCountrySelect(false);
                                  handleCountryChange(country.value);
                                  try {
                                    // Load states
                                    const statesRes = await getStatesByCountry(country.value);

                                    setStateOptions(
                                      statesRes.map((s: any) => ({
                                        label: s.name,
                                        value: String(s.id),
                                      }))
                                    );

                                    setSelectedState("");
                                  } catch (err) {
                                    console.error(t("phone.failed_load"), err);
                                  }
                                }}

                                className="cursor-pointer"
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    selectedCountry === country.value ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                {country.label}
                              </CommandItem>
                            ))}
                        </div>
                      </CommandGroup>
                  </Command>
                  <style>
                    {`
                      .custom-scroll::-webkit-scrollbar {
                        width: 6px;
                      }
                      .custom-scroll::-webkit-scrollbar-thumb {
                        background-color: rgba(0, 0, 0, 0.2);
                        border-radius: 3px;
                      }
                      .custom-scroll {
                        scrollbar-width: thin;
                        scrollbar-color: rgba(0, 0, 0, 0.2) transparent;
                      }
                    `}
                  </style>
                </PopoverContent>
                </Popover>
              </div>
            </div>

            {/* STATE SELECT */}
            {showStateUI && (
              <div className="mb-3 md:mb-5 w-full sm:w-auto">
                <Label className="block font-medium text-sm mb-1">{t("phone.select_state")}</Label>
                
                <div className="flex gap-3 flex-wrap">
                  <Popover open={openStateSelect} onOpenChange={setOpenStateSelect}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        className="w-full sm:w-64 justify-between bg-white max-w-[260px]"
                      >
                        {selectedState
                          ? stateOptions.find((s) => s.value === selectedState)?.label
                          : "Select State"}
                        <ChevronDown className="h-4 w-4 opacity-50" />
                      </Button>
                    </PopoverTrigger>

                    <PopoverContent className="p-0 w-full sm:w-64 max-w-[260px]">
                      <Command>
                        <CommandInput placeholder="Search state..." className="h-9" value={stateSearchTerm} onValueChange={(value) => setStateSearchTerm(value)}/>

                        <CommandEmpty>{t("phone.no_state")}</CommandEmpty>
                        <CommandGroup>
                          <div
                            className="max-h-56 overflow-y-auto custom-scroll"
                            style={{ overscrollBehavior: "contain", pointerEvents: "auto" }}
                            onWheel={(e) => e.stopPropagation()}
                          >
                            {filteredStates.map((state) => (
                                <CommandItem
                                  key={state.value}
                                  value={state.label}
                                  onSelect={() => {
                                    setSelectedState(state.value);
                                    setOpenStateSelect(false);
                                    // ⭐ Call new function with selected country + selected state
                                    handleCountryStateChange(selectedCountry, state.value);
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      selectedState === state.value ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  {state.label}
                                </CommandItem>
                            ))}
                          </div>
                        </CommandGroup>
                        
                      </Command>
                      <style>
                        {`
                          .custom-scroll::-webkit-scrollbar {
                            width: 6px;
                          }
                          .custom-scroll::-webkit-scrollbar-thumb {
                            background-color: rgba(0, 0, 0, 0.2);
                            border-radius: 3px;
                          }
                          .custom-scroll {
                            scrollbar-width: thin;
                            scrollbar-color: rgba(0, 0, 0, 0.2) transparent;
                          }
                        `}
                      </style>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            )}
            
          </div>

          {/* Table */}
          <div className="max-h-[400px] overflow-y-auto px-0 py-0 bg-muted/30">
            <div className="border rounded-lg overflow-hidden bg-white max-w-[80vw]">
              <div className="overflow-x-auto max-w-[80vw]">
                  <Table className="table-fixed w-full">
                      <TableHeader>
                        <TableRow className="bg-muted/50 hover:bg-muted/50">
                          <TableHead className="w-10"></TableHead>
                          <TableHead className="w-44 font-semibold">{t("phone.numbers")}</TableHead>
                          <TableHead className="w-28 font-semibold text-left">{t("phone.capabilities")}</TableHead>
                          <TableHead className="w-24 font-semibold text-center">{t("phone.type")}</TableHead>
                          <TableHead className="w-24 font-semibold text-center">{t("phone.region")}</TableHead>
                          <TableHead className="w-28 font-semibold text-center">{t("phone.monthly_price")}</TableHead>
                        </TableRow>
                      </TableHeader>
        
                      <TableBody>
                        {/* LOADING SKELETON */}
                        {loadingNumbers && (
                          <>
                            {Array.from({ length: 5 }).map((_, i) => (
                              <TableRow key={i}>
                                <TableCell className="w-10">
                                  <div className="h-4 w-4 bg-gray-200 animate-pulse rounded"></div>
                                </TableCell>

                                <TableCell>
                                  <div className="h-4 w-32 bg-gray-200 animate-pulse rounded"></div>
                                </TableCell>

                                <TableCell>
                                  <div className="h-4 w-20 bg-gray-200 animate-pulse rounded"></div>
                                </TableCell>

                                <TableCell>
                                  <div className="h-4 w-16 bg-gray-200 animate-pulse rounded mx-auto"></div>
                                </TableCell>

                                <TableCell>
                                  <div className="h-4 w-16 bg-gray-200 animate-pulse rounded mx-auto"></div>
                                </TableCell>

                                <TableCell>
                                  <div className="h-4 w-16 bg-gray-200 animate-pulse rounded mx-auto"></div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </>
                        )}

                        {/* NO DATA */}
                        {!loadingNumbers && numbers.length === 0 && (
                          <TableRow>
                            <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                            {t("phone.no_numbers")}
                            </TableCell>
                          </TableRow>
                        )}
                        
                        {/* DATA */}
                        {!loadingNumbers &&
                          numbers.length > 0 &&
                          numbers.map((item: any) => {
                            const isSelected = selected === item.phoneNumber;
                            return (
                              <TableRow
                                key={item.phoneNumber}
                                className={`cursor-pointer ${isSelected ? "bg-muted/50" : ""}`}
                                onClick={() => setSelected(item.phoneNumber)}
                              >
                                <TableCell className="w-10">
                                  <input
                                    type="radio"
                                    name="number"
                                    value={item.phoneNumber}
                                    checked={isSelected}
                                    onChange={() => setSelected(item.phoneNumber)}
                                    className="h-4 w-4"
                                  />
                                </TableCell>
                      
                                <TableCell className="w-44 whitespace-nowrap">
                                  {item.phoneNumber}
                                </TableCell>
                      
                                <TableCell className="w-28 text-center flex gap-2">
                                  {item.sms && <img src={chattingIcon} alt="SMS" className="w-4 h-4" />}
                                  {item.mms && <img src={mmsIcon} alt="MMS" className="w-4 h-4" />}
                                  {item.voice && <img src={callIcon} alt="Voice" className="w-4 h-4" />}
                                </TableCell>
                      
                                <TableCell className="w-24 text-center">
                                  <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                                    {item.type}
                                  </span>
                                </TableCell>

                                <TableCell className="w-24 text-center font-semibold whitespace-nowrap">
                                  {item.region_name}
                                </TableCell>
                      
                                <TableCell className="w-28 text-center font-semibold whitespace-nowrap">
                                  {item.price}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                      </TableBody>
                  </Table>
              </div>
              
            </div>
            </div>
        </div>
 
        {/* Footer */}
        <DialogFooter className="px-4 lg:px-6 py-4 border-t sticky bottom-0 bg-white flex items-end sm:items-center justify-between sm:justify-between">
          <div className="text-sm text-muted-foreground"></div>
          <Button
            disabled={!selected} onClick={() => handleProceedToBuy()}
            className="gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300"
          >
            <ShoppingBag className="h-4 w-4" />  {t("phone.proceed")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}