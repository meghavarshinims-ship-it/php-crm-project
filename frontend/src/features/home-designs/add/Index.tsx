// pages/HomeDesignsPage.tsx
'use client'

import React from 'react'
import { useParams } from '@tanstack/react-router'
import { PageHeader } from '@/components/ui/page-header'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Main } from '@/components/layout/main'
import EmployeesProvider from '@/features/employees/context/employees-context'
import HomeDesignsForm from '../HomeDesignsForm'
//import FileManagement from '../components/FileManagement/FileManagement'
import FileManagement from '@/features/community/$id/file-management'
import { useTranslation } from 'react-i18next'


// pages/HomeDesignsPage.tsx

function Index(): React.ReactElement {
  const { t } = useTranslation()
  const { identifier, homeDesignId } = useParams({ strict: false })
  const isEditMode = !!homeDesignId

  return (
    <EmployeesProvider>
      <PageHeader
        className='border-b'
        showBackButton
        backTo={`/${identifier}/home-designs/`}
      >
        <p className='text-lg font-semibold'>
          {isEditMode ? t('homeDesign.edit_home_design') : t('homeDesign.add_home_design')}
        </p>
      </PageHeader>
      <Main className='px-4 py-4 bg-white'>
        <div className='px-2 md:px-2 pr-4 lg:pr-0 lg:px-4 pb-0 block sm:hidden mb-4'>
            <h1 className="text-lg md:text-lg lg:text-xl font-bold ">{isEditMode ? t('homeDesign.edit_home_design') : t('homeDesign.add_home_design')}</h1>
        </div>
        {isEditMode ? (
          <Tabs defaultValue='homeDesign'>
            <div className='w-full'>
              <TabsList className='grid w-full grid-cols-2 border-b bg-white sm:grid-cols-3 lg:grid-cols-6 shadow-none p-0 rounded-bl-none rounded-br-none'>
                <TabsTrigger
                  value='homeDesign'
                  className='rounded-none border-0 px-0 py-4 text-[14px] font-normal text-gray-700 focus-visible:ring-0 data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:bg-[var(--Surfaces---surface-subtle,#F9F9FF)] data-[state=active]:text-blue-600'
                >
                  {t('homeDesign.home_design')}
                </TabsTrigger>

                <TabsTrigger
                  value='fileManagement'
                  className='rounded-none border-0 px-0 py-4 text-[14px] font-normal text-gray-700 focus-visible:ring-0 data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:bg-[var(--Surfaces---surface-subtle,#F9F9FF)] data-[state=active]:text-blue-600'
                >
                  {t('homeDesign.gallery')}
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
              <div className='mt-0'>
                <FileManagement
                 id={homeDesignId}
                 type="home_design"
                />
              </div>
            </TabsContent>
          </Tabs>
        ) : (
          <div className='py-0'>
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
