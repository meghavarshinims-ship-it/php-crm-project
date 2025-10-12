import LotItem from "./LotItem";
import { OptionHomeDesign } from '../../types'

 interface Lot {
  id: number
  number: string
  phase: string
  sqft: string
  price: string
  home_design_id:string | null
}

interface LotsListProps {
  lots: Lot[];
  updateLot: (id: number, field: keyof Lot, value: string) => void;
  removeLot: (id: number) => void;
  homeDesigns: OptionHomeDesign[];
}
export default function LotsList({ lots, updateLot, removeLot,homeDesigns }: LotsListProps) {

  return (
    <div className="flex-1 overflow-y-auto space-y-4 pr-2">
      {lots.map((lot,index) => (
        <LotItem key={lot.id} id={index} lot={lot} homeDesigns={homeDesigns} updateLot={updateLot} removeLot={removeLot} />
      ))}
    </div>
  );
}
