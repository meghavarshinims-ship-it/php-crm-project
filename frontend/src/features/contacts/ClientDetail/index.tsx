import Clientdetailform from './ClientDetailform';
import ClientAdditionalInfo from './ClientAdditionalInfo';
import ClientActivity from './ClientActivity';
import { useContactStore } from '@/stores/contactStore';

function ClientDetail() {
  const selectedContacts = useContactStore((state) => state.selectedRows)
  console.log(selectedContacts)

  return (
    <div className='flex flex-col items-center justify-center overflow-hidden'>
      <div className="grid grid-cols-14 gap-4 p-4 text-sm h-screen overflow-hidden mt-3">
        <div className="col-span-4 h-full overflow-hidden">
          <Clientdetailform />
        </div>

        <div className="col-span-6 h-full overflow-hidden flex flex-col">
          <ClientAdditionalInfo />
        </div>

        <div className="col-span-4 h-full overflow-hidden flex flex-col space-y-4">
          <ClientActivity />
        </div>
      </div>
    </div>
  );
}

export default ClientDetail;