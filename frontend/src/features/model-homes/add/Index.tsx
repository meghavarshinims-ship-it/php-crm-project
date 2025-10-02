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
            <TabsList className='grid w-full grid-cols-2 border-b bg-white sm:grid-cols-3 lg:grid-cols-6'>


         <TabsTrigger
            value='form'
            className="font-funnel relative flex items-center p-2 px-4 py-3 text-gray-600 data-[state=active]:text-blue-600 data-[state=active]:after:absolute data-[state=active]:after:bottom-0 data-[state=active]:after:left-0 data-[state=active]:after:h-[2px] data-[state=active]:after:w-full data-[state=active]:after:bg-blue-600 data-[state=active]:after:content-['']"
          >
            {title}
          </TabsTrigger>

        { id &&  <TabsTrigger
            value='gallery'
            className="font-funnel relative flex items-center p-2 px-4 py-3 text-gray-600 data-[state=active]:text-blue-600 data-[state=active]:after:absolute data-[state=active]:after:bottom-0 data-[state=active]:after:left-0 data-[state=active]:after:h-[2px] data-[state=active]:after:w-full data-[state=active]:after:bg-blue-600 data-[state=active]:after:content-['']"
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
