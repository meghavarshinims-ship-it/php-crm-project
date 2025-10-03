import { useParams,useSearch } from '@tanstack/react-router'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import FileManagement from './file-management'
import Form from './form'
import LotList from './lot/LotList'
import { useState, useEffect } from 'react';


export default function UpdateCommunity() {
  const { id } = useParams({
    from: '/$identifier/_authenticated/community/$id/',
  })
  const { tab }: any = useSearch({ from: '/$identifier/_authenticated/community/$id/' })

    const [activeTab, setActiveTab] = useState('subdivision');

  // Optional: reset tab if switching between add/edit
  useEffect(() => {
    if(!tab) return;
    setActiveTab(tab);
  }, [tab]);

  return (
    <div className='bg-white rounded-md '>
      <Tabs value={activeTab} onValueChange={setActiveTab}  className='w-full '>
        <TabsList className='grid w-full grid-cols-2 border-b bg-white sm:grid-cols-3 lg:grid-cols-6 shadow-none py-0 rounded-bl-none rounded-br-none'>
          <TabsTrigger
            value='subdivision'
            className="font-funnel relative flex items-center py-4 text-gray-600 data-[state=active]:text-blue-600 data-[state=active]:after:absolute data-[state=active]:after:bottom-0 data-[state=active]:after:left-0 data-[state=active]:after:h-[2px] data-[state=active]:after:w-full data-[state=active]:after:bg-blue-600 data-[state=active]:after:content-[''] data-[state=active]:shadow-none"
          >
            {id == 'add' ? 'Add Community' : 'Edit Community'}
          </TabsTrigger>
        
          {id !== 'add' && <TabsTrigger
            value='file-management'
            className="font-funnel relative flex items-center py-4 text-gray-600 data-[state=active]:text-blue-600 data-[state=active]:after:absolute data-[state=active]:after:bottom-0 data-[state=active]:after:left-0 data-[state=active]:after:h-[2px] data-[state=active]:after:w-full data-[state=active]:after:bg-blue-600 data-[state=active]:after:content-[''] data-[state=active]:shadow-none"
          >
            Gallery
          </TabsTrigger> }

           {id !== 'add' && <TabsTrigger
            value='lot'
            className="font-funnel relative flex items-center py-4 text-gray-600 data-[state=active]:text-blue-600 data-[state=active]:after:absolute data-[state=active]:after:bottom-0 data-[state=active]:after:left-0 data-[state=active]:after:h-[2px] data-[state=active]:after:w-full data-[state=active]:after:bg-blue-600 data-[state=active]:after:content-[''] data-[state=active]:shadow-none"
          >
            Lot
          </TabsTrigger> }

        </TabsList>

        <TabsContent value='subdivision'>
          <Form id={id}/>
        </TabsContent>

         {id !== 'add' &&  <TabsContent value='file-management'>
          <FileManagement />
        </TabsContent> }

         {id !== 'add' &&  <TabsContent value='lot'>
          <LotList/>
        </TabsContent> }

      </Tabs>
    </div>
  )
}
