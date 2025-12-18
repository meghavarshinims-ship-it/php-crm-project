import { Table } from '@tanstack/react-table'
import { Button } from '@/components/ui/button'
import previousArrow from '@/assets/previousArrow.svg'
import nextArrow from '@/assets/nextArrow.svg'
import { useEffect } from 'react';
import { getContactsMetaData, getContactsByPage } from '@/api/contact';
import { FormattedContact, RawContact } from '@/types/contact';
import { useContactStore } from '@/stores/contactStore';
import { transformContactData } from '@/features/contacts/components/ContactTable/table';
import { useTranslation } from 'react-i18next';
interface Props<T> {
    table: Table<T>;
    children?: React.ReactNode
    metaData?: any
}

export function DataTablePagination<T>({ table, children }: Props<T>) {
    const { t } = useTranslation()
    const page = useContactStore((state) => state.page)
    const setPage = useContactStore((state) => state.setPage)
    const setMetaData = useContactStore((state) => state.setMetaData)
    const metaData = useContactStore((state) => state.metaData)
    useEffect(() => {
        getContactsMetaData().then((res) => {
            setMetaData({
                'meta': res.meta,
                'links': res.links
            })
        })
        getContactsByPage(page).then((res) => {
            const data: FormattedContact[] = transformContactData(res as unknown as RawContact[]);
            useContactStore.setState({ contacts: data })
        })
    }, [page])

    return (
        <div className="flex items-center justify-between px-4 py-3 border-t text-sm">
            <Button
                variant="outline"
                className="border-[1.5px] border-[#E2E4E9] w-[100px] md:w-auto"
                size="lg"
                disabled={page === 1}
                onClick={() => {
                    if (page > 1) {
                        table.setPageIndex(page - 2); // TanStack is 0-based
                        setPage(page - 1)
                    }
                }}
            >
                <img src={previousArrow} alt="prev" className="mr-2" />
                {t('common.previous')}
            </Button>

            {children || (
                <span>
                    {t('common.page')} {page ?? table.getState().pagination.pageIndex + 1} of {metaData.meta?.last_page ?? table.getPageCount()}
                </span>
            )}

            <Button
                variant="outline"
                className="border-[1.5px] border-[#E2E4E9] w-[100px] md:w-auto"
                size="lg"
                disabled={metaData.meta?.last_page === page}
                onClick={() => {
                    if (page < metaData.meta?.last_page) {
                        table.setPageIndex(page); // current_page + 1 - 1 => metaData.meta.current_page (1-based), so index = same
                        setPage(page + 1)
                    }
                }}
            >
                {t('common.next')}
                <img src={nextArrow} alt="next" className="ml-2" />
            </Button>

        </div>
    )
}
