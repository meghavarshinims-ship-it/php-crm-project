import { Button } from '@/components/ui/button';
import { Mail, Phone, MessageSquareMore, Folder, Tag } from 'lucide-react';


function ClientDetail() {


  return (
    <div className="grid grid-cols-12 gap-4 p-4 text-sm h-screen overflow-hidden">
      <div className="col-span-3 h-full overflow-hidden">
        <div className="rounded-xl border p-4 shadow-sm h-full flex flex-col">
          {/* Header Section - Fixed */}
          <div className="flex items-center gap-4 flex-shrink-0">
            <img src="/images/clientdetail/clientprofile.jpg" alt="avatar" className="w-12 h-12 rounded-full object-cover" />
            <div>
              <h2 className="font-semibold text-base">Jerry Helfer</h2>
              <div className="flex gap-1 text-[10px] mt-1 flex-wrap">
                <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded-md">Accounting</span>
                <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded-md">BioTech</span>
                <span className="bg-red-100 text-red-800 px-2 py-0.5 rounded-md">Design</span>
              </div>
            </div>
          </div>

          <div className="mt-4 flex justify-between text-gray-600 flex-shrink-0">
            {[Mail, Phone, MessageSquareMore, Folder, Tag].map((Icon, i) => (
              <div key={i} className='bg-[#F5F5F2] p-1 rounded-md'>
                <Icon className="w-4 h-4 cursor-pointer" />
              </div>
            ))}
            <div className='bg-[#F5F5F2] p-1 rounded-md'>
              <div className="w-4 h-4 bg-green-500 rounded cursor-pointer"> <img src="/images/clientdetail/whatsapp.svg" alt="whatsapp" /></div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto mt-4">

          </div>
        </div>
      </div>

      <div className="col-span-6 h-full overflow-hidden flex flex-col">
        <div className="flex items-center gap-2 flex-shrink-0 mb-4">
          <Button className="flex-1">Call</Button>
          <Button variant="outline" className="flex-1">Chat</Button>
          <Button variant="outline" className="flex-1">SMS</Button>
          <Button variant="outline" className="flex-1">Email</Button>
          <Button className="flex-1">Dial Now</Button>
        </div>
        <div className="border rounded-xl p-4 flex-1 overflow-y-auto">
          <h3 className="font-semibold text-sm mb-2">Communication History</h3>
          <div className="text-center text-gray-500 text-sm">
            No communication history available
          </div>
        </div>
      </div>

      <div className="col-span-3 h-full overflow-hidden flex flex-col space-y-4">
        <div className="border rounded-xl p-4 shadow-sm flex-shrink-0">
          <h3 className="font-semibold text-sm">Appointments</h3>
          <div className="text-center text-gray-500 text-xs mt-2">
            No appointments scheduled
          </div>
        </div>
        <div className="border rounded-xl p-4 shadow-sm flex-shrink-0">
          <h3 className="font-semibold text-sm mb-2">Recent Activities</h3>
          <div className="text-center text-gray-500 text-xs">
            No recent activities
          </div>
        </div>
        <div className="border rounded-xl p-4 shadow-sm flex-1 overflow-y-auto">
          <h3 className="font-semibold text-sm mb-2">Property History</h3>
          <div className="text-center text-gray-500 text-xs">
            No property history available
          </div>
        </div>
      </div>
    </div>
  );
}

export default ClientDetail;