import LotItem, { Lot } from "./LotItem";

interface LotsListProps {
  lots: Lot[];
  updateLot: (id: number, field: keyof Lot, value: string) => void;
  removeLot: (id: number) => void;
}
export default function LotsList({ lots, updateLot, removeLot }: LotsListProps) {
  return (
    <div className="flex-1 overflow-y-auto space-y-4 pr-2">
      {lots.map((lot,index) => (
        <LotItem key={lot.id} id={index} lot={lot} updateLot={updateLot} removeLot={removeLot} />
      ))}
    </div>
  );
}
