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
import { X, ShoppingBag, Filter, RefreshCcw, Lock, ChevronDown, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { getAvailableNumbers } from "@/api/availablePhoneNo";
// import SmsIcon from "@/assets/phoneNumber/chatting.svg";
// import MmsIcon from "@/assets/phoneNumber/phone-call.svg";
// import CallIcon from "@/assets/phoneNumber/mms.svg"; 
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
 
export default function BuyNumberDialog({
  children,
}: {
  children: React.ReactNode;
}) {
  const [selected, setSelected] = useState("");
  const [countryOptions, setCountryOptions] = useState<{ label: string; value: string }[]>([]);
  const [selectedCountry, setSelectedCountry] = useState<string>("");
  const [openCountrySelect, setOpenCountrySelect] = useState(false);
  const [numbers, setNumbers] = useState([]);
 
  const handleCountryChange = async (val: string) => {
    if (val !== selectedCountry) {
      setSelectedCountry(val);
      try {
        const res = await getAvailableNumbers(val);
        setNumbers(res || []);
      } catch (err) {
        console.error("Failed to load numbers:", err);
      }
    }
  };
 
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const countriesRes = await getCountries();
        setCountryOptions(
          countriesRes.map((c: { id: number | string; name: string }) => ({
            label: c.name,
            value: String(c.id),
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
  }, []);
 
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
 
      <DialogContent className="max-w-4xl sm:max-w-4xl rounded-lg p-0 overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b sticky top-0 bg-white z-10">
          <div className="flex items-start justify-between">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl font-semibold mb-1">
                <Lock className="w-5 h-5" /> Buy your Number
              </DialogTitle>
              <p className="text-sm text-muted-foreground">
                You need to complete few easy steps to get started with new
                number.{" "}
                <a href="#" className="text-blue-600 hover:underline">
                  Learn More
                </a>
              </p>
            </DialogHeader>
 
            <DialogClose className="absolute right-6 top-6 rounded-sm opacity-70 hover:opacity-100">
              <X className="h-5 w-5" />
            </DialogClose>
          </div>
        </div>
 
        {/* Scrollable Body */}
        <div className="max-h-[400px] overflow-y-auto px-6 py-5 bg-muted/30">
          <div className="mb-5">
            <Label className="block font-medium text-sm mb-3">
              Select Country And Choose Number
            </Label>
 
            <div className="flex gap-3 flex-wrap">
              {/* ✅ Searchable Country Select */}
              <Popover open={openCountrySelect} onOpenChange={setOpenCountrySelect}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    className="w-64 justify-between bg-white"
                  >
                    {selectedCountry
                      ? countryOptions.find((c) => c.value === selectedCountry)?.label
                      : "Select Country"}
                    <ChevronDown className="h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
 
                <PopoverContent className="p-0 w-64">
  <Command className="rounded-lg border shadow-md">
    <CommandInput
      placeholder="Search country..."
      className="h-9"
    />
    <CommandEmpty>No country found.</CommandEmpty>
 
    {/* Set fixed height + scrollable list */}
    <div className="max-h-60 overflow-y-auto">
      <CommandGroup>
        {countryOptions.map((country) => (
          <CommandItem
            key={country.value}
            value={country.label}
            onSelect={() => {
              handleCountryChange(country.value);
              setOpenCountrySelect(false);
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
      </CommandGroup>
    </div>
  </Command>
</PopoverContent>
              </Popover>
 
              <Button variant="outline" className="gap-2 bg-white">
                <Filter className="h-4 w-4" /> Filter
              </Button>
              <Button className="gap-2 bg-blue-600 hover:bg-blue-700 text-white">
                <RefreshCcw className="h-4 w-4" /> Refresh Results
              </Button>
            </div>
          </div>
 
          {/* Table */}
          <div className="border rounded-lg overflow-hidden bg-white">
            <Table className="table-fixed w-full">
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead className="w-10"></TableHead>
                  <TableHead className="w-44 font-semibold">Numbers</TableHead>
                  <TableHead className="w-28 font-semibold text-center">Capabilities</TableHead>
                  <TableHead className="w-24 font-semibold text-center">Type</TableHead>
                  <TableHead className="w-24 font-semibold text-center">Monthly Price</TableHead>
                </TableRow>
              </TableHeader>
 
              <TableBody>
  {numbers.length === 0 ? (
    <TableRow>
      <TableCell
        colSpan={5}
        className="text-center py-10 text-muted-foreground"
      >
        No numbers found
      </TableCell>
    </TableRow>
  ) : (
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
 
          <TableCell className="w-28 text-center">
            {/* {item.sms && <SmsIcon  />}
            {item.mms && <MmsIcon />}
            {item.voice && <CallIcon />} */}
          </TableCell>
 
          <TableCell className="w-24 text-center">
            <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
              {item.type}
            </span>
          </TableCell>
 
          <TableCell className="w-24 text-center font-semibold whitespace-nowrap">
            {item.price}
          </TableCell>
        </TableRow>
      );
    })
  )}
</TableBody>
            </Table>
          </div>
        </div>
 
        {/* Footer */}
        <DialogFooter className="px-6 py-4 border-t sticky bottom-0 bg-white flex items-center justify-between sm:justify-between">
          <div className="text-sm text-muted-foreground"></div>
          <Button
            disabled={!selected}
            className="gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300"
          >
            <ShoppingBag className="h-4 w-4" /> Proceed to Buy
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
 
 