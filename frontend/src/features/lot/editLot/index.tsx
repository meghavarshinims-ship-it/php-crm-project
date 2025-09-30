import React from 'react'
import { PageHeader } from '@/components/ui/page-header'
import { useParams } from '@tanstack/react-router'
import { Main } from '@/components/layout/main'
import EditView from '../components/editView'
import { useSearch } from '@tanstack/react-router'

function Index(): React.ReactElement {
  const { identifier } = useParams({ strict: false })

  const { community_id }: any = useSearch({ from: '/$identifier/_authenticated/lot/editLot' })
  
  
  
  return (
   <>
   
   <PageHeader showBackButton hideSidebar backTo={`/${identifier}/community/${community_id}`}>
           <p className="text-lg font-semibold">Update Lot</p>
         </PageHeader>

    <Main className="pt-6 px-4 py-4 bg-gray-100">
      <EditView/>
    </Main>

   </>
  )
}

export default Index