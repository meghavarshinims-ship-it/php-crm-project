import React from 'react'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import { useParams } from '@tanstack/react-router'
import ModelHomesForm from './ModelHomesForm'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import FileManagement from './file-management'

function AddModalHomePage(): React.ReactElement {
    const { id ,identifier } = useParams({ strict: false })

    const title = id ? 'Edit Model Homes' : 'Add New Model Homes';
   
    
    return (
            <>
            <PageHeader showBackButton hideSidebar backTo={`/${identifier}/model-homes/`}>
                <p className="text-lg font-semibold">{title}</p>
            </PageHeader>

            <Main className="pt-6 px-4 py-4">

            <Tabs defaultValue='form' className='w-full'>
            <TabsList className='grid w-full grid-cols-2 border-b bg-white sm:grid-cols-3 lg:grid-cols-6 shadow-none p-0 rounded-bl-none rounded-br-none'>


         <TabsTrigger
            value='form'
            className="rounded-none border-0 px-0 py-4 text-[14px] font-normal text-gray-700 focus-visible:ring-0 data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:bg-[var(--Surfaces---surface-subtle,#F9F9FF)] data-[state=active]:text-blue-600"
          >
            {title}
          </TabsTrigger>

        { id &&  <TabsTrigger
            value='gallery'
            className="rounded-none border-0 px-0 py-4 text-[14px] font-normal text-gray-700 focus-visible:ring-0 data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:bg-[var(--Surfaces---surface-subtle,#F9F9FF)] data-[state=active]:text-blue-600"
          >
            Gallery
          </TabsTrigger> }

               </TabsList>

                <TabsContent value='form' className='pt-4'>
                <ModelHomesForm />
                </TabsContent>

              { id &&   <TabsContent value='gallery' className='pt-4'>
                <FileManagement/>
                </TabsContent>
              }

           
                </Tabs>
            </Main>
            </>
 
    )
}

export default AddModalHomePage
