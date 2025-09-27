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
import { FileManagementForm } from '../components/FileManagement/FileManagementForm'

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
      <Main className='px-4 py-4 pt-0'>
        {isEditMode ? (
          <Tabs defaultValue='homeDesign'>
            <div className='w-full border-b-1'>
              <TabsList className='border-gray-transparent border-0 bg-transparent p-0'>
                <TabsTrigger
                  value='homeDesign'
                  className='mr-4 w-[200px] rounded-none border-0 px-0 py-4 text-[14px] font-normal text-gray-700 focus-visible:ring-0 data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:bg-[var(--Surfaces---surface-subtle,#F9F9FF)] data-[state=active]:text-blue-600'
                >
                  Home Design
                </TabsTrigger>

                <TabsTrigger
                  value='fileManagement'
                  className='mr-4 w-[200px] rounded-none border-0 px-0 py-4 text-[14px] font-normal text-gray-700 focus-visible:ring-0 data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:bg-[var(--Surfaces---surface-subtle,#F9F9FF)] data-[state=active]:text-blue-600'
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
                <FileManagementForm
                  homeDesignId={Number(homeDesignId)}
                  onSuccess={handleRefreshTable}
                />
                <div className='mt-4 border-t border-gray-200'>
                  <h3 className='py-4 text-[16px] font-semibold normal-case'>
                    Uploaded Files
                  </h3>
                  <FileManagement
                    homeDesignId={Number(homeDesignId)}
                    refreshTrigger={refreshTrigger}
                  />
                </div>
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
