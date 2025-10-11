import React, { useState, useEffect } from 'react'
import LotsDrawer from './LotsDrawer'
import { getLotStatus } from '@/api/lot'
import { Input } from '@/components/ui/input';
import { SingleSelectDropdown } from '@/components/common-table/selectDropDown/SingleSelectDropdown';
import { Search } from 'lucide-react'
import { OptionHomeDesign} from '../../types';

type Props = {
     filters: Filters;
  setFilters: React.Dispatch<React.SetStateAction<Filters>>;
    setAddOption: React.Dispatch<React.SetStateAction<number | undefined>>;
    homeDesigns: OptionHomeDesign[];
}
interface Filters {
  status: string;
  buyerName: string;
}

interface OptionLot {
  label: string;
  value: string;
}


const LotTableToolbar = React.memo(({ filters ,setFilters, setAddOption,homeDesigns }: Props) => {



  const [lotStatusOptions, setLotStatusOptions] = useState<OptionLot[]>([]);

  useEffect(() => {
    fetchLotStatus();
  }, [])

    const fetchLotStatus = async () => {
        try {
        const data = await getLotStatus();
        const formattedOptions = data.map((item: any) => ({
          label: item.name,
          value: String(item.id),
        }));

      setLotStatusOptions(formattedOptions);
      
        } catch (error) {
          console.error(`Error fetching status`, error)
        }
      }


  

  return (
    <div className='flex w-full gap-4 bg-white px-0 flex-row items-end justify-between flex-wrap mb-3'>
    
      <div className='flex w-full flex-col gap-4 sm:flex-row sm:items-end sm:justify-start sm:flex-wrap lg:w-auto'>
      
      
      <div className='flex w-full flex-col gap-1 sm:w-auto'>
            <div className='relative w-72'>
            <span className='absolute top-1/2 left-3 -translate-y-1/2 text-gray-400'>
            {/* Search Icon */}
            <Search className='h-4 w-4' />
          </span>
          <Input
            className='pl-10 pr-4 h-10 border border-gray-300 rounded-sm w-full text-sm'
            placeholder='Search Buyer'
            type='text'
           onChange={(e) => {
             setFilters((prev:any) => ({
                ...prev,
                buyerName: e.target.value, 
              }))
           }}
            value={filters.buyerName}
          />
        </div>
         
        </div>

      
        <div className='flex w-full flex-col gap-1 sm:w-auto'>
     
         <SingleSelectDropdown
          label="Status"
          placeholder="Status"
          options={lotStatusOptions}
          onChange={(opt) => {
            setFilters((prev:any) => ({
              ...prev,
              status: opt?.value, 
            }))
          } }
          
          clearTrigger={true}
        />

        </div>


          

        
        <div className='flex-shrink-0'>
        <LotsDrawer homeDesigns={homeDesigns} setAddOption={setAddOption}/>
      </div>
      </div>
    </div>
  )
})

export default LotTableToolbar
