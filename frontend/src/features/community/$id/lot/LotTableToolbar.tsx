import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import LotsDrawer from './LotsDrawer'
import { getLotStatus,getContacts } from '@/api/lot'
import { Input } from '@/components/ui/input';

type Props = {
  onApplyFilter?: (filters: {
    status: string
    buyerName: string
  }) => void;
    setAddOption: React.Dispatch<React.SetStateAction<number | undefined>>;
}

interface Option {
  label: string;
  value: string;
}


const LotTableToolbar = React.memo(({ onApplyFilter, setAddOption }: Props) => {
  const [filters, setFilters] = useState({
    status: '',
    buyerName: '',
  })

  const [buyers, setBuyers] = useState<Option[]>([]);
  const [searchBuyer, setBuyerSearch] = useState('')

  const [lotStatusOptions, setLotStatusOptions] = useState<Option[]>([]);

  useEffect(() => {
    fetchLotStatus();
  }, [])

    const fetchLotStatus = async () => {
        try {
        const data = await getLotStatus();
            const formattedOptions = [
            { label: "Choose Status", value: null }, 
            ...data.map((item: any) => ({
              label: item.name,
              value: String(item.id),
            })),
          ];
      setLotStatusOptions(formattedOptions);
      
        } catch (error) {
          console.error(`Error fetching status`, error)
        }
      }


        const fetchContacts = async () => {
        try {
        const data = await getContacts(searchBuyer);
            const formattedOptions = [
            { label: "Choose Buyer", value: null }, 
            ...data.map((item: any) => ({
              label: `${item.first_name}${item.last_name ? ' ' + item.last_name : ''}`,
              value: String(item.id),
            })),
          ];
          setBuyers(formattedOptions)
    
        } catch (error) {
          console.error(`Error fetching contacts`, error)
        }
      };

        useEffect(() => {
          fetchContacts()
      },[searchBuyer])
      

  return (
    <div className='flex w-full gap-4 bg-white px-0 flex-row items-end justify-between flex-wrap mb-3'>
    
      <div className='flex w-full flex-col gap-4 sm:flex-row sm:items-end sm:justify-start sm:flex-wrap lg:w-auto'>
        <div className='flex w-full flex-col gap-1 sm:w-auto'>
         <label className='text-sm font-medium'>Status</label>
          <Select 
          value={filters.status} 
          onValueChange={(value) =>
            setFilters((prev) => ({
              ...prev,
              status: value, 
            }))
          }
          >
          <SelectTrigger className='w-full sm:w-[200px]'>
            <SelectValue placeholder="Choose Status" />
          </SelectTrigger>
          <SelectContent>
            {lotStatusOptions?.map(option => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
          </Select>

        </div>


          <div className='flex w-full flex-col gap-1 sm:w-[200px]'>
          <label className='text-sm font-medium'>Buyer Name</label>
              

           <Select
                    value={filters.buyerName} 
            onValueChange={(value) =>
              setFilters((prev) => ({
                ...prev,
                buyerName: value, 
              }))
            }
                  >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Choose Buyer" />
            </SelectTrigger>
  
            <SelectContent>
              {/* Search input inside dropdown */}
              <div className="p-2">
                <Input
                  placeholder="Search Buyers..."
                  value={searchBuyer}
                  onChange={(e) => setBuyerSearch(e.target.value)}
                  className="mb-2 w-full"
                />
              </div>
  
              {/* Filtered options */}
              {buyers.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>


        </div>

        <div className='flex w-full flex-col gap-1 sm:w-auto'>
          <label className='invisible text-sm font-medium'>Apply</label>
          <Button
            className='w-full sm:w-[120px]'
            onClick={() => onApplyFilter?.(filters)}
          >
            Apply Filter
          </Button>
        </div>
        <div className='flex-shrink-0'>
        <LotsDrawer setAddOption={setAddOption}/>
      </div>
      </div>
    </div>
  )
})

export default LotTableToolbar
