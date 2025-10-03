// pages/HomeDesignsPage.tsx
'use client'

import React, { useState } from 'react'
import { useParams } from '@tanstack/react-router'
import { PageHeader } from '@/components/ui/page-header'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Main } from '@/components/layout/main'
import EmployeesProvider from '@/features/employees/context/employees-context'
import HomeDesignsForm from '../HomeDesignsForm'
import FileManagement from '../components/FileManagement/FileManagement'

// pages/HomeDesignsPage.tsx

function Index(): React.ReactElement {
  const { identifier, homeDesignId } = useParams({ strict: false })
  const isEditMode = !!homeDesignId
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  const handleRefreshTable = () => {
    setRefreshTrigger((prev) => prev + 1)
  }

  return (
    <EmployeesProvider>
      <PageHeader
        showBackButton
        hideSidebar
        backTo={`/${identifier}/home-designs/`}
      >
        <p className='text-lg font-semibold'>
          {isEditMode ? 'Edit Home Design' : 'Add New Home Designs'}
        </p>
      </PageHeader>
      <Main className='px-4 py-4'>
        {isEditMode ? (
          <Tabs defaultValue='homeDesign'>
            <div className='w-full'>
              <TabsList className='grid w-full grid-cols-2 border-b bg-white sm:grid-cols-3 lg:grid-cols-6 shadow-none p-0 rounded-bl-none rounded-br-none'>
                <TabsTrigger
                  value='homeDesign'
                  className='rounded-none border-0 px-0 py-4 text-[14px] font-normal text-gray-700 focus-visible:ring-0 data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:bg-[var(--Surfaces---surface-subtle,#F9F9FF)] data-[state=active]:text-blue-600'
                >
                  Home Design
                </TabsTrigger>

                <TabsTrigger
                  value='fileManagement'
                  className='rounded-none border-0 px-0 py-4 text-[14px] font-normal text-gray-700 focus-visible:ring-0 data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:bg-[var(--Surfaces---surface-subtle,#F9F9FF)] data-[state=active]:text-blue-600'
                >
                  File Management
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent className='mt-4' value='homeDesign'>
              <HomeDesignsForm
                isEditMode={isEditMode}
                homeDesignId={homeDesignId}
              />
            </TabsContent>

            <TabsContent value='fileManagement'>
              <div className='mt-4'>
                <FileManagement
                  homeDesignId={Number(homeDesignId)}
                  refreshTrigger={refreshTrigger}
                  onSuccess={handleRefreshTable}
                />
              </div>
            </TabsContent>
          </Tabs>
        ) : (
          <div className='py-6'>
            <HomeDesignsForm
              isEditMode={isEditMode}
              homeDesignId={homeDesignId}
            />
          </div>
        )}
      </Main>
    </EmployeesProvider>
  )
}

export default Index
