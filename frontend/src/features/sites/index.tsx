import { Main } from '@/components/layout/main'
import EmployeesProvider from '@/features/employees/context/employees-context'
import EdificeCard from './sites'
import { PageHeader } from '@/components/ui/page-header'
export default function Sites() {
    return (
        <EmployeesProvider>
            <PageHeader>
                Websites
            </PageHeader>
            <p className='text-xs font-normal text-[#64748B]'>Build Websites to showcase your products and build trusted brand</p>
            {/* </Card> */}
            <Main className='pt-3 pl-3 bg-white grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3'>
                <EdificeCard />
            </Main>
        </EmployeesProvider>
    )
}
