import { useState, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useTranslation } from 'react-i18next'
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select"
import { OptionHomeDesign } from '../../types'

 interface Lot {
  id: number
  number: string
  phase: string
  sqft: string
  price: string
  home_design_id:string | null
}

interface LotItemProps {
  lot: Lot
  id:number
  updateLot: (id: number, field: keyof Lot, value: string) => void
  removeLot: (id: number) => void
   homeDesigns: OptionHomeDesign[];
}

export default function LotItem({ lot, updateLot, removeLot,id,homeDesigns }: LotItemProps) {
  const { t } = useTranslation()

  const [search, setSearch] = useState('')

  // Filter home designs based on search
  const filteredDesigns = useMemo(() => {
    return homeDesigns.filter(d =>
      d.name.toLowerCase().includes(search.toLowerCase())
    )
  }, [homeDesigns, search])

  return (
    <div className='rounded-lg border p-4 shadow-sm'>
      <div className='flex flex-col items-start gap-3 sm:flex-row sm:items-center'>
        <Input
          placeholder={t('community.lot.lotItem.lotPlaceholder')}
          value={lot.number}
          maxLength={10}
          onChange={(e) => {
          const value = e.target.value
          if (/^(?!0)[a-zA-Z0-9]{0,10}$/.test(value)) {
            updateLot(lot.id, 'number', value)
          }
        }}
        />

        <Select
          value={lot.home_design_id ? String(lot.home_design_id) : ''}
          onValueChange={(value) =>
            updateLot(lot.id, "home_design_id", value === "null" ? '' : value)
          }
        >
          <SelectTrigger className="min-w-[190px] flex-1">
            <SelectValue placeholder={t('community.lot.lotItem.selectHomeDesign')} />
          </SelectTrigger>
          <SelectContent className="z-[9999]">
             <div className='p-2'>
            <Input
                    placeholder={t('community.lot.lotItem.searchHomeDesigns')}
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value)
                      }}
                    className='w-full rounded border p-1 text-sm'
              />
              </div>

            {filteredDesigns.map((design:any) => (
              <SelectItem key={design.id} value={String(design.id)}>
                {design.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>


        <Input
         type="number"
          placeholder={t('community.lot.lotItem.squareFeet')}
          value={lot.sqft}
          maxLength={10}
          onChange={(e) => {
          const value = e.target.value;
          if (/^\d*\.?\d*$/.test(value) && value.length <= 8) {
            updateLot(lot.id, 'sqft', value);
          }
        }}

          className='min-w-[105px] flex-1'
        />

        <Input
         type="number"
          placeholder={t('community.lot.lotItem.enterPrice')}
          value={lot.price}
          maxLength={10}
          onChange={(e) => {
            const value = e.target.value;
            // Allow digits and at most one decimal point, max length 8
            if (/^\d*\.?\d*$/.test(value) && value.length <= 8) {
              updateLot(lot.id, 'price', value);
            }
          }}
          className='min-w-[100px] flex-1'
        />
      </div>
     { id !==0 &&  <div className='flex items-start justify-end mt-2'>
        <Button
          variant='ghost'
          onClick={() => removeLot(lot.id)}
          className='flex-shrink-0 text-red-500 hover:bg-red-50 hover:text-red-600'
        >
          {t('community.lot.lotItem.remove')}
        </Button>
      </div> }
    </div>
  )
}
