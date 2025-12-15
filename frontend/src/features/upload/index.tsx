import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import ContactUploadWizard from './components/ContactUploadWizard'
import { useParams } from '@tanstack/react-router'

export const index = () => {
    const { identifier } = useParams({ strict: false })
    return (
        <>
            <PageHeader showBackButton backTo={`/${identifier}/contacts/`}>Upload Contacts</PageHeader>
            <Main className='pt-3 pl-2 pr-1 lg:pl-0 lg:pr-2 bg-white h-screen'>
                <ContactUploadWizard />
            </Main>
        </>
    )
}
