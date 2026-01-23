import { useState } from "react"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import DateRangeDropdown from "./daysRange"
import ContactTagDropdown from "./contactTagOptions"

export function ContactFilterRow() {
  const [value, setValue] = useState<"contact" | "tag" | "segment">("contact")

  const cardBase =
    "flex gap-3 rounded-md border p-4 cursor-pointer transition-all duration-200"

  const activeCard = "border-blue-500 bg-blue-50"
  const inactiveCard = "border-gray-200 opacity-60 hover:border-blue-300"

  return (
    <div className="space-y-3">
      <RadioGroup
        value={value}
        onValueChange={(v) =>
          setValue(v as "contact" | "tag" | "segment")
        }
        className="grid grid-cols-3 gap-3"
      >
        {/* ================= Choose Contact ================= */}
        <label
          className={`${cardBase} ${
            value === "contact" ? activeCard : inactiveCard
          }`}
        >
          <RadioGroupItem value="contact" className="mt-1" />

          <div className="flex-1 space-y-2">
            {/* Top Row */}
            <div className="flex items-center justify-between">
              <span className="text-lg font-semibold text-gray-900">
                Choose Contact
              </span>
              <span className="text-base text-gray-500">
                210&nbsp;Selected
              </span>
            </div>

            {/* Bottom Row */}
            <div className="flex items-center justify-between">
              <DateRangeDropdown />

              <button
                type="button"
                className="text-sm text-red-500 hover:underline"
              >
                Clear all
              </button>
            </div>
          </div>
        </label>

        {/* ================= Contact Tag ================= */}
        <label
          className={`${cardBase} ${
            value === "tag" ? activeCard : inactiveCard
          }`}
        >
          <RadioGroupItem value="tag" className="mt-1" />

          <div className="flex-1 space-y-2">
            {/* Top Row */}
            <div className="flex items-center justify-between">
              <span className="text-lg font-semibold text-gray-900">
                Contact Tag
              </span>
              <span className="text-base text-gray-400">
                0&nbsp;Selected
              </span>
            </div>

            {/* Bottom Row */}
            <div className="flex items-center justify-between">
              <ContactTagDropdown />
              <span className="text-xs text-transparent">—</span>
            </div>
          </div>
        </label>

        {/* ================= Pre Segment ================= */}
        <label
          className={`${cardBase} ${
            value === "segment" ? activeCard : inactiveCard
          }`}
        >
          <RadioGroupItem value="segment" className="mt-1" />

          <div className="flex-1 space-y-2">
            {/* Top Row */}
            <div className="flex items-center justify-between">
              <span className="text-lg font-semibold text-gray-900">
                Pre Segment
              </span>
              <span className="text-base text-gray-400">
                0&nbsp;Selected
              </span>
            </div>

            {/* Bottom Row */}
            <div className="flex items-center justify-between">
              <ContactTagDropdown />
              <span className="text-xs text-transparent">—</span>
            </div>
          </div>
        </label>
      </RadioGroup>
    </div>
  )
}
