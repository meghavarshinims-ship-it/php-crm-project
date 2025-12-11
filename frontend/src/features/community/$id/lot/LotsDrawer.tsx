import { useState } from 'react'
import { PlusCircle, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslation } from 'react-i18next'
import { Drawer } from '@/features/lot/components/Drawer'
import LotsList from './LotListItems'
import { createLot } from '@/api/lot'
import { toast } from '@/lib/toast-utils'
import { useParams } from '@tanstack/react-router'
import { OptionHomeDesign } from '../../types'

interface LotsDrawerProps {
   setAddOption: React.Dispatch<React.SetStateAction<number | undefined>>;
    homeDesigns: OptionHomeDesign[];
     setPage:(p: number) => void;
}

 interface Lot {
  id: number
  number: string
  phase: string
  sqft: string
  price: string
  home_design_id:string | null
}



export default function LotsDrawer({setAddOption,setPage,homeDesigns}:LotsDrawerProps) {
  const { t } = useTranslation()

   const { id } = useParams({
        from: '/$identifier/_authenticated/community/$id/',
      })

   const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [lots, setLots] = useState<Lot[]>([
    { id: Date.now(), number: '', phase: '', sqft: '', price: '',home_design_id:'' },
  ])


  const emptyInfo = { id: Date.now(), number: '', phase: '', sqft: '', price: '',home_design_id:'' }


  const addLot = () =>
    setLots([
      ...lots,
      emptyInfo,
    ])
  const removeLot = (id: number) =>
    setLots((prev) => prev.filter((lot) => lot.id !== id))
  const updateLot = (id: number, field: keyof Lot, value: string) =>
    setLots((prev) =>
      prev.map((lot) => (lot.id === id ? { ...lot, [field]: value } : lot))
    )

  const handleSave = async () => {


     const missingLots: string[] = [];
        const duplicateLots: string[] = [];

        const seen = new Map<string, number>(); // track lot numbers and their first index

      lots.forEach((lot, index) => {
        const num = lot.number?.trim();

        // Check missing
        if (!num || num.length === 0) {
          missingLots.push(`#${index + 1}`);
        } else {
          // Check duplicates
          if (seen.has(num)) {
            // push both first and current indexes if duplicate
            const firstIndex = seen.get(num)!;
            if (!duplicateLots.includes(`#${firstIndex + 1}`))
              duplicateLots.push(`#${firstIndex + 1}`);
            duplicateLots.push(`#${index + 1}`);
          } else {
            seen.set(num, index);
          }
        }
      });

      // 🧩 Validation messages
      if (missingLots.length > 0) {
        const message =
          missingLots.length === 1
            ? t('community.lot.enterLotNumberForLot', { lot: missingLots[0] })
            : t('community.lot.enterLotNumbersForLots', { lots: missingLots.join(", ") });
        toast.error(message, { duration: 3000 });
        return;
      }

      if (duplicateLots.length > 0) {
        const message =
          duplicateLots.length === 1
            ? t('community.lot.lotNumberAlreadyUsed', { position: duplicateLots[0] })
            : t('community.lot.duplicateLotNumbers', { positions: duplicateLots.join(", ") });
        toast.error(message, { duration: 3000 });
        return;
      }


        try {
      setLoading(true)
    const payload = {
      lots: lots.map(lotInfo => ({
        lot_number: lotInfo.number,
        community_id: id,
        lot_status_id: 1,
        phase: lotInfo.phase,
        base_price: lotInfo.price === '' ? 0 : lotInfo.price ,
        lot_size: lotInfo.sqft ==='' ? 0 : lotInfo.sqft,
        home_design_id:lotInfo.home_design_id ? lotInfo.home_design_id : null
      }))
    };
    const {data} = await createLot(payload)
    setPage(1)
    setAddOption(data[0]?.id)
    setOpen(false)
    setLots([emptyInfo])
    toast.success(t('community.lot.lotCreatedSuccessfully'), { duration: 3000 });

    } catch (error) {
       handleApiError(error, t('community.lot.failedToUpdateLot'));
  } finally{
    setLoading(false)
  }

  }


    const handleApiError = (error: any, message: string) => {
      
      if (error.response?.data?.message) {
        const cleanedMessage = error.response.data.message.replace(/\(and \d+ more error[s]?\)/, '').trim();
        if (cleanedMessage) {
          toast.error(cleanedMessage, { duration: 3000 });
        }
      } else if (error instanceof Error) {
      toast.error(`${message}: ${error.message}`, { duration: 3000 });
    } else {
      toast.error(`${message}: ${t('common.unknownError')}`, { duration: 3000 });
    }
  };

  return (
    <>
      <Button onClick={() => {
        setOpen(true)
        setLots([emptyInfo])
      }} className='h-10'>
        <PlusCircle className='h-4 w-4' /> {t('community.lot.addLot')}
      </Button>

      <Drawer open={open} onClose={() => setOpen(false)}>
        {/* Close button for small devices */}
        <button
          onClick={() => setOpen(false)}
          className='absolute top-4 right-4 rounded p-1 hover:bg-gray-100'
        >
          <X className='h-5 w-5' />
        </button>

        {/* Header */}
        <div className='mb-4'>
          <h2 className='border-b border-gray-200 pb-2 text-[18px] font-semibold text-[#111322]'>
            {t('community.lot.createLots')}
          </h2>
        </div>

        {/* Scrollable lots */}
        <div className='flex-1 space-y-4 overflow-y-auto'>
          <LotsList homeDesigns={homeDesigns} lots={lots} updateLot={updateLot} removeLot={removeLot} />
        </div>

        {/* Buttons right after list */}
        <div className='mt-4 flex items-center gap-3'>
          <Button variant='outline' onClick={addLot}>
            <PlusCircle className='h-4 w-4' /> {t('common.add')}
          </Button>
          <Button disabled={loading} onClick={handleSave} className='ml-auto'>
             {loading ? (
              <>
                {t('common.saving')}
              </>
            ) : (
              t('common.save')
            )}
          </Button>
        </div>
      </Drawer>
    </>
  )
}
