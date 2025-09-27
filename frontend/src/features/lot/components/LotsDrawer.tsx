import { useState } from 'react'
import { PlusCircle, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Drawer } from './Drawer'
import { Lot } from './LotItem'
import LotsList from './LotListItems'

export default function LotsDrawer() {
  const [open, setOpen] = useState(false)
  const [lots, setLots] = useState<Lot[]>([
    { id: Date.now(), number: '', phase: '', sqft: '', price: '' },
  ])

  const addLot = () =>
    setLots([
      ...lots,
      { id: Date.now(), number: '', phase: '', sqft: '', price: '' },
    ])
  const removeLot = (id: number) =>
    setLots((prev) => prev.filter((lot) => lot.id !== id))
  const updateLot = (id: number, field: keyof Lot, value: string) =>
    setLots((prev) =>
      prev.map((lot) => (lot.id === id ? { ...lot, [field]: value } : lot))
    )

  const handleSave = () => {
    console.log('Saving lots:', lots)
    setOpen(false)
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <PlusCircle className='h-4 w-4' /> Add lot
      </Button>

      <Drawer open={open} onClose={() => setOpen(false)}>
        {/* Close button for small devices */}
        <button
          onClick={() => setOpen(false)}
          className='absolute top-4 right-4 rounded p-1 hover:bg-gray-100 sm:hidden'
        >
          <X className='h-5 w-5' />
        </button>

        {/* Header */}
        <div className='mb-4'>
          <h2 className='border-b border-gray-200 pb-2 text-[18px] font-semibold text-[#111322]'>
            Create Lots
          </h2>
        </div>

        {/* Scrollable lots */}
        <div className='flex-1 space-y-4 overflow-y-auto'>
          <LotsList lots={lots} updateLot={updateLot} removeLot={removeLot} />
        </div>

        {/* Buttons right after list */}
        <div className='mt-4 flex items-center gap-3'>
          <Button variant='outline' onClick={addLot}>
            <PlusCircle className='h-4 w-4' /> Add
          </Button>
          <Button onClick={handleSave} className='ml-auto'>
            Save
          </Button>
        </div>
      </Drawer>
    </>
  )
}
