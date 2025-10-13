import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
  

  return (
    <div className='rounded-lg border p-4 shadow-sm'>
      <div className='flex flex-col items-start gap-3 sm:flex-row sm:items-center'>
        <Input
         
          placeholder='Lot #'
          value={lot.number}
          onChange={(e) => updateLot(lot.id, 'number', e.target.value)}
          className='min-w-[60px] flex-1'
        />

        <Select
          value={lot.home_design_id ? String(lot.home_design_id) : ''}
          onValueChange={(value) =>
            updateLot(lot.id, "home_design_id", value === "null" ? '' : value)
          }
        >
          <SelectTrigger className="min-w-[160px] flex-1">
            <SelectValue placeholder="Select Home Design" />
          </SelectTrigger>
          <SelectContent className="z-[9999]">
            {homeDesigns.map((design:any) => (
              <SelectItem key={design.id} value={String(design.id)}>
                {design.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>


        <Input
         type="number"
          placeholder='Square feet'
          value={lot.sqft}
          onChange={(e) => updateLot(lot.id, 'sqft', e.target.value)}
          className='min-w-[100px] flex-1'
        />

        <Input
         type="number"
          placeholder='Enter Price'
          value={lot.price}
          onChange={(e) => updateLot(lot.id, 'price', e.target.value)}
          className='min-w-[100px] flex-1'
        />
      </div>
     { id !==0 &&  <div className='flex items-start justify-end mt-2'>
        <Button
          variant='ghost'
          onClick={() => removeLot(lot.id)}
          className='flex-shrink-0 text-red-500 hover:bg-red-50 hover:text-red-600'
        >
          Remove
        </Button>
      </div> }
    </div>
  )
}
