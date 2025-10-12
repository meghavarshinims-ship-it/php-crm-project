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
        <TabsList className='grid w-full grid-cols-2 border-b bg-white sm:grid-cols-3 lg:grid-cols-6 shadow-none py-0 rounded-bl-none rounded-br-none px-0'>
          <TabsTrigger
            value='subdivision'
            className="rounded-none border-0 px-0 py-4 text-[14px] font-normal text-gray-700 focus-visible:ring-0 data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:bg-[var(--Surfaces---surface-subtle,#F9F9FF)] data-[state=active]:text-blue-600"
          >
            {id == 'add' ? 'Add Community' : 'Edit Community'}
          </TabsTrigger>
        
          {id !== 'add' && <TabsTrigger
            value='file-management'
            className="rounded-none border-0 px-0 py-4 text-[14px] font-normal text-gray-700 focus-visible:ring-0 data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:bg-[var(--Surfaces---surface-subtle,#F9F9FF)] data-[state=active]:text-blue-600"
          >
           Community Gallery
          </TabsTrigger> }

           {id !== 'add' && <TabsTrigger
            value='lot'
            className="rounded-none border-0 px-0 py-4 text-[14px] font-normal text-gray-700 focus-visible:ring-0 data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:bg-[var(--Surfaces---surface-subtle,#F9F9FF)] data-[state=active]:text-blue-600"
          >
            Homes
          </TabsTrigger> }

        </TabsList>

        <TabsContent value='subdivision'>
          <Form id={id}/>
        </TabsContent>

         {id !== 'add' &&  <TabsContent value='file-management'>
          <FileManagement id={id} type="community" />
        </TabsContent> }

         {id !== 'add' &&  <TabsContent value='lot'>
          <LotList/>
        </TabsContent> }

      </Tabs>
    </div>
  )
}
