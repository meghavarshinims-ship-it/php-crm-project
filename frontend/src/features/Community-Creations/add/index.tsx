import React from 'react'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { useParams } from '@tanstack/react-router'
import CommunityPage from '../components/communityPage'


function AddCommunityPage(): React.ReactElement {
    const { identifier } = useParams({ strict: false })

    return (
        <EmployeesProvider>
            <PageHeader showBackButton hideSidebar backTo={`/${identifier}/Community-Creations`}>
                <p className="text-lg font-semibold">Add New Community</p>
            </PageHeader>

            <Main className="pt-6 px-4 py-4">
                <CommunityPage type="add" />
            </Main>
        </EmployeesProvider>
    )
}

export default AddCommunityPage
