import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
import { useParams } from "@tanstack/react-router"
import BulkActionsPage from "./components/BulkActionsPage"

const Index = () => {
   const { identifier } = useParams({ strict: false })
    return (
        <>
            <PageHeader showBackButton backTo={`/${identifier}/contacts/`}>
                <p>Bulk Actions</p>
                <p className="text-xs text-gray-600">View detailed statistics and progress information for your bulk action request</p>
            </PageHeader>
            <Main className='pt-3 pl-2 pr-1 lg:pl-0 lg:pr-2 bg-white h-screen'>
                <BulkActionsPage />
            </Main>
        </>
    )
}

export default Index