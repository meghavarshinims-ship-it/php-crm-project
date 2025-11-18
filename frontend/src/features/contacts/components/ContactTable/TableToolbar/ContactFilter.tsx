import { useState } from 'react'
import { Button } from '@/components/ui/button'
import clearSvg from '@/assets/clearFilter.svg'
import { useContactStore } from '@/stores/contactStore'
import { getContacts } from '@/api/contact'
import { FormattedContact, RawContact } from '@/types/contact'
import { transformContactData } from '../table'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { usePermissionStore } from '@/stores/permissionStore'
import { handleSearchContact } from '../TableToolbar'
import { Input } from "@/components/ui/input"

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
  handleSearchContact('')
}

const checkAnyFieldFilled = (obj: Record<string, any>) => {
  return Object.values(obj).some((value) => value !== "")
}

export function FilterBlock() {
  const [isOpen, setIsOpen] = useState(false)
  const advancedFilter = useContactStore((state) => state.advancedFilters)
  const setAdvancedFilters = useContactStore((state) => state.setAdvancedFilters)
  const industryType = usePermissionStore((state) => state.industryType)

  return (
    <>
      {/* Filter Toggle Button */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="secondary" size="icon" onClick={() => setIsOpen(true)} className='bg-white border-[1.5px] border-gray-300 hover:bg-gray-300'>
            <svg width="15" height="11" viewBox="0 0 15 11" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M3 5.5H12M1 1H14M6 10H9" stroke="#111322" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Filters</p>
        </TooltipContent>
      </Tooltip>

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
            <img src={clearSvg} alt="" className='h-5 w-5 ' />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4 overflow-y-auto max-h-[calc(100vh-100px)] pb-32">
          <div>
            <label className="text-sm font-medium">First Name</label>
            <Input
              className="w-full mt-1 border rounded px-3 py-2 text-sm"
              placeholder="Enter First Name"
              value={advancedFilter.first_name}
              onChange={(e) => { setAdvancedFilters({ ...advancedFilter, first_name: e.target.value }) }}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Last Name</label>
            <Input
              className="w-full mt-1 border rounded px-3 py-2 text-sm"
              placeholder="Enter Last Name"
              value={advancedFilter.last_name}
              onChange={(e) => { setAdvancedFilters({ ...advancedFilter, last_name: e.target.value }) }}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Email Address</label>
            <Input
              className="w-full mt-1 border rounded px-3 py-2 text-sm"
              placeholder="Enter Email Address"
              value={advancedFilter.email}
              onChange={(e) => { setAdvancedFilters({ ...advancedFilter, email: e.target.value }) }}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Phone No</label>
            <Input
              className="w-full mt-1 border rounded px-3 py-2 text-sm"
              placeholder="Enter Phone No"
              value={advancedFilter.phone_no}
              onChange={(e) => { 
                const onlyNumbers = e.target.value.replace(/[^0-9]/g, '').slice(0, 15);
                setAdvancedFilters({ ...advancedFilter, phone_no: onlyNumbers}) 
              }}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Logs/ Notes</label>
            <Input
              className="w-full mt-1 border rounded px-3 py-2 text-sm"
              placeholder="Enter Logs/ Notes"
              value={advancedFilter.logNotes}
              onChange={(e) => { setAdvancedFilters({ ...advancedFilter, logNotes: e.target.value }) }}
            />
          </div>
          {industryType === 'homeBuilder' && (
            <div>
              <label className="text-sm font-medium">Realtor</label>
              <Input
                className="w-full mt-1 border rounded px-3 py-2 text-sm"
                placeholder="Enter Realtor"
                value={advancedFilter.realtor}
                onChange={(e) => { setAdvancedFilters({ ...advancedFilter, realtor: e.target.value }) }}
              />
            </div>
          )}
          {/* Add other fields here as needed */}
        </div>

        {/* Fixed Footer at Bottom */}
        <div className="absolute bottom-0 w-full max-w-md bg-white border-t p-4 flex justify-end items-center gap-2">
          <Button variant="outline" onClick={() => { handleResetFilter(setAdvancedFilters); handleApplyFilter(advancedFilter) }} className='h-[44px] w-[144px] text-sm'>Reset</Button>
          <Button onClick={() => handleApplyFilter(advancedFilter)} className='h-[44px] w-[144px] text-sm bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]' disabled={!checkAnyFieldFilled(advancedFilter)}>Apply</Button>
        </div>
      </div>
    </>
  )
}
