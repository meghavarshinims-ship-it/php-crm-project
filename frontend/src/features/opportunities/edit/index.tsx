import React from 'react'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { useParams } from '@tanstack/react-router'
import { useOpportunitiesStore } from '@/stores/opportunitiesStore'

function Index({ component, title }: { component: React.ReactElement, title: string }): React.ReactElement {
    const { identifier } = useParams({ strict: false });
    const setEditOpportunityActiveTab = useOpportunitiesStore((state) => state.setEditOpportunityActiveTab)

    return (
        <EmployeesProvider>
            <PageHeader showBackButton backTo={`/${identifier}/opportunities/`} onclick={() => setEditOpportunityActiveTab('opportunity details')}>
                <p className="text-xs lg:text-lg font-semibold">{title}</p>
            </PageHeader>

            <Main className="bg-white">
                {component}
            </Main>
        </EmployeesProvider>
    )
}

export default Index
