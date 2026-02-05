import React from 'react'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { useParams } from '@tanstack/react-router'

function Index({ component, title }: { component: React.ReactElement, title: string }): React.ReactElement {
    const { identifier } = useParams({ strict: false })

    return (
        <EmployeesProvider>
            <PageHeader className='border-b' showBackButton backTo={`/${identifier}/opportunities/`}>
                <p className="text-xs md:text-lg font-semibold">{title}</p>
            </PageHeader>

            <Main className="bg-white overflow-hidden min-h-screen pr-0">
                <div className='pl-4 pb-4 block sm:hidden'>
                    <h1 className="text-lg md:text-lg lg:text-xl font-bold">{title} </h1>
                </div>
                {component}
            </Main>
        </EmployeesProvider>
    )
}

export default Index
