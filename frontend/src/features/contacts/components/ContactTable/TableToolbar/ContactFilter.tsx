import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { X } from 'lucide-react'
import { useContactStore } from '@/stores/contactStore'
import { getContacts } from '@/api/contact'
import { FormattedContact, RawContact } from '@/types/contact'
import { transformContactData } from '../table'

const getFilledFields = (obj: Record<string, any>) => {
  return Object.fromEntries(
    Object.entries(obj).filter(
      ([_, value]) =>
        value !== "" &&
        !(typeof value === "string" && value.trim() === "")
    )
  )
}

const prepareRequestParams = (obj: Record<string, any>) => {
      const params = new URLSearchParams()
      Object.entries(obj).forEach(([key, value]) => {
        params.append(key, value)
      })
      return params
}

const handleApplyFilter = async (advancedFilter: any) => {
  const obj = getFilledFields(advancedFilter)
  const params = prepareRequestParams(obj)
  try {
    const response = await getContacts(params)
    const data: FormattedContact[] = transformContactData(response as unknown as RawContact[]);
    useContactStore.setState({ contacts: data })
  } catch (error) {
    
  }

}

const handleResetFilter = (setAdvancedFilters: any) => {
  setAdvancedFilters({
    first_name: '',
    last_name: '',
    email: '',
    phone_no: '',
    logNotes: '',
    realtor: '',
  })
}

export function FilterBlock() {
  const [isOpen, setIsOpen] = useState(false)
  const advancedFilter = useContactStore((state) => state.advancedFilters)
  const setAdvancedFilters = useContactStore((state) => state.setAdvancedFilters)

  return (
    <>
      {/* Filter Toggle Button */}
      <Button variant="secondary" size="icon" onClick={() => setIsOpen(true)}>
        <svg
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M13.2709 4.08331C13.2709 4.32494 13.075 4.52081 12.8334 4.52081H1.16671C0.925083 4.52081 0.729208 4.32494 0.729208 4.08331C0.729208 3.84169 0.925083 3.64581 1.16671 3.64581H12.8334C13.075 3.64581 13.2709 3.84169 13.2709 4.08331Z"
            fill="#535862"
          />
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M11.5209 7C11.5209 7.24162 11.325 7.4375 11.0834 7.4375H2.91671C2.67508 7.4375 2.47921 7.24162 2.47921 7C2.47921 6.75838 2.67508 6.5625 2.91671 6.5625H11.0834C11.325 6.5625 11.5209 6.75838 11.5209 7Z"
            fill="#535862"
          />
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M9.77087 9.91669C9.77087 10.1583 9.575 10.3542 9.33337 10.3542H4.66671C4.42508 10.3542 4.22921 10.1583 4.22921 9.91669C4.22921 9.67506 4.42508 9.47919 4.66671 9.47919H9.33337C9.575 9.47919 9.77087 9.67506 9.77087 9.91669Z"
            fill="#535862"
          />
        </svg>
      </Button>

      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-[90]"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Right Off-Canvas Panel */}
      <div
        className={`fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-xl transform transition-transform duration-300 z-[100] ${isOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">Advanced Filter</h2>
          <button onClick={() => {
            handleResetFilter(setAdvancedFilters)
            setIsOpen(false)
          }}>
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4 overflow-y-auto max-h-[calc(100vh-100px)] pb-32">
          <div>
            <label className="text-sm font-medium">First Name</label>
            <input
              className="w-full mt-1 border rounded px-3 py-2 text-sm"
              placeholder="Enter First Name"
              value={advancedFilter.first_name}
              onChange={(e) => { setAdvancedFilters({ ...advancedFilter, first_name: e.target.value }) }}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Last Name</label>
            <input
              className="w-full mt-1 border rounded px-3 py-2 text-sm"
              placeholder="Enter Last Name"
              value={advancedFilter.last_name}
              onChange={(e) => { setAdvancedFilters({ ...advancedFilter, last_name: e.target.value }) }}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Email Address</label>
            <input
              className="w-full mt-1 border rounded px-3 py-2 text-sm"
              placeholder="Enter Email Address"
              value={advancedFilter.email}
              onChange={(e) => { setAdvancedFilters({ ...advancedFilter, email: e.target.value }) }}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Phone No</label>
            <input
              className="w-full mt-1 border rounded px-3 py-2 text-sm"
              placeholder="Enter Phone No"
              value={advancedFilter.phone_no}
              onChange={(e) => { setAdvancedFilters({ ...advancedFilter, phone_no: e.target.value }) }}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Logs/ Notes</label>
            <input
              className="w-full mt-1 border rounded px-3 py-2 text-sm"
              placeholder="Enter Logs/ Notes"
              value={advancedFilter.logNotes}
              onChange={(e) => { setAdvancedFilters({ ...advancedFilter, logNotes: e.target.value }) }}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Realtor</label>
            <input
              className="w-full mt-1 border rounded px-3 py-2 text-sm"
              placeholder="Enter Realtor"
              value={advancedFilter.realtor}
              onChange={(e) => { setAdvancedFilters({ ...advancedFilter, realtor: e.target.value }) }}
            />
          </div>
          {/* Add other fields here as needed */}
        </div>

        {/* Fixed Footer at Bottom */}
        <div className="absolute bottom-0 w-full max-w-md bg-white border-t p-4 flex justify-end items-center gap-2">
          <Button variant="outline" onClick={()=> handleResetFilter(setAdvancedFilters)}>Reset</Button>
          <Button onClick={() => handleApplyFilter(advancedFilter)}>Apply</Button>
        </div>
      </div>
    </>
  )
}
