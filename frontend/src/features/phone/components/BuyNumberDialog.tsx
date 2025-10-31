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
import { X, ShoppingBag, Filter, RefreshCcw, Lock } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { Label } from "@/components/ui/label";
import { getCountries } from "@/api/contact";
import { getUserLocation } from "@/api/Employee";

const numbers = [
  {
    num: "+46 76 679 82 41",
    type: "Mobile",
    address: "None",
    price: "$3.00",
  },
  {
    num: "+46 76 691 00 97",
    type: "Mobile",
    address: "None",
    price: "$3.00",
  },
  {
    num: "+46 72 642 29 37",
    type: "Mobile",
    address: "None",
    price: "$3.00",
  },
  {
    num: "+46 76 479 70 58",
    type: "Mobile",
    address: "None",
    price: "$3.00",
  },
  {
    num: "+46 73 172 77 19",
    type: "Mobile",
    address: "None",
    price: "$3.00",
  },
  {
    num: "+46 76 479 43 18",
    type: "Mobile",
    address: "None",
    price: "$3.00",
  },
  {
    num: "+46 76 479 42 14",
    type: "Mobile",
    address: "None",
    price: "$3.00",
  },
];

export default function BuyNumberDialog({
  children,
}: {
  children: React.ReactNode;
}) {
  const [selected, setSelected] = useState("");
const [countryOptions, setCountryOptions] = useState<{ label: string; value: string }[]>([])
  const [selectedCountry, setSelectedCountry] = useState<string>("")

  useEffect(() => {
    const fetchStaticOptions = async () => {
      try {
        const countriesRes = await getCountries()
        setCountryOptions(
            countriesRes.map((c: { id: number | string; name: string }) => ({
                label: c.name,
                value: String(c.id),
            }))
        )
      } catch (err) {
        console.error("Failed to load countries:", err)
      }
    }

    getUserLocation().then((res) => {
      setSelectedCountry(String(res?.country?.id))
    })

    fetchStaticOptions()
  }, [])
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
          {/* Country Select + Filters */}
          <div className="mb-5">
            <Label className="block font-medium text-sm mb-3">
              Select Country And Choose Number
            </Label>

            <div className="flex gap-3 flex-wrap">
              <Select
                    value={selectedCountry}
                    onValueChange={(val) => setSelectedCountry(val)}
                    >
                    <SelectTrigger className="w-64 bg-white">
                        <SelectValue placeholder="Select Country" />
                    </SelectTrigger>
                    <SelectContent>
                        {countryOptions.map((country) => (
                        <SelectItem key={country.value} value={country.value}>
                            {country.label}
                        </SelectItem>
                        ))}
                    </SelectContent>
                    </Select>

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
      <TableHead className="w-44 font-semibold text-center">Address Requirement</TableHead>
      <TableHead className="w-24 font-semibold text-center">Monthly Price</TableHead>
    </TableRow>
  </TableHeader>

  <TableBody>
    {numbers.map((item) => {
      const isSelected = selected === item.num;
      return (
        <TableRow
          key={item.num}
          className={`cursor-pointer ${
            isSelected ? "bg-muted/50" : ""
          }`}
          onClick={() => setSelected(item.num)}
        >
          <TableCell className="w-10">
            <input
              type="radio"
              name="number"
              value={item.num}
              checked={isSelected}
              onChange={() => setSelected(item.num)}
              className="h-4 w-4"
            />
          </TableCell>

          <TableCell className="w-44 whitespace-nowrap">
            {item.num}
          </TableCell>

          <TableCell className="w-28 text-center">
            <div className="flex items-center justify-center">
              <div className="w-6 h-6 bg-green-100 rounded flex items-center justify-center">
                <svg
                  className="w-3 h-3 text-green-600"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836..." />
                </svg>
              </div>
            </div>
          </TableCell>

          <TableCell className="w-24 text-center">
            <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
              {item.type}
            </span>
          </TableCell>

          <TableCell className="w-44 text-center text-muted-foreground">
            {item.address}
          </TableCell>

          <TableCell className="w-24 text-center font-semibold whitespace-nowrap">
            {item.price}
          </TableCell>
        </TableRow>
      );
    })}
  </TableBody>
</Table>

            </div>


        </div>

        {/* Footer */}
        <DialogFooter className="px-6 py-4 border-t sticky bottom-0 bg-white flex items-center justify-between sm:justify-between">
          <div className="text-sm text-muted-foreground">
            <span className="font-semibold">{selected ? "1" : "0"}</span> Number
            selected
          </div>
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