import { useEffect, useState } from 'react'
import { Contact } from '@/components/common-table/types/tableTypes'
import { getContactColumns } from '@/components/common-table/columns/contactColumns'
import { CommonTable, CustomFooter } from '@/components/common-table/CommonTable'
import { Card, CardContent } from '@/components/ui/card'
import TableToolbar from './ContactTable/TableToolbar'
import ShowAllTagsDialog from './ContactTable/dialogs/ShowAllTagsDialog'
import DeleteConfirmDialog from './ContactTable/dialogs/DeleteConfirmDialog'
import { useNavigate, useParams } from '@tanstack/react-router'
import { getContacts } from '@/api/contact'
import { useContactStore } from '@/stores/contactStore'
import { getParams } from './ContactTable/TableToolbar/toolBar'
import { RawContact, FormattedContact } from '@/types/contact'
import { transformContactData } from './ContactTable/table'
import { DataTableNewPagination } from '@/components/common-table/pagination/DataTableNewPagination'
import { getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table'


export default function ContactTable() {
    // const [contactData, setContactData] = useState<FormattedContact[]>([])
    const [selectedRows, setSelectedRows] = useState<Record<number, boolean>>({})
    const [openShowAllTags, setOpenShowAllTags] = useState(false)
    const [tagsData, setTagsData] = useState<{ id: number, name: string }[]>([])
    const [openDelete, setOpenDelete] = useState(false)
    const navigate = useNavigate()
    const { identifier } = useParams({ strict: false })
    const contactData = useContactStore((state) => state.contacts)
    const setContactData = useContactStore((state) => state.setContacts)
    const selectedFilters = useContactStore((state) => state.selectedFilters)
    const selectedStatus = useContactStore((state) => state.selectedStatus)
    const setSelectedRowsState = useContactStore((state) => state.setSelectedRows)
    const allSelected = contactData.length > 0 && contactData.every(d => selectedRows[d.id])
    const [isLoading, setIsLoading] = useState(true);


    const toggleSelectAll = () => {
        const newState = allSelected
            ? {}
            : Object.fromEntries(contactData.map(d => [d.id, true])) as Record<number, boolean>
        setSelectedRows(newState)
    }

    const toggleRow = (row: Contact) => {
        setSelectedRows((prev) => {
            const newRows = { ...prev }
            if (newRows[row.id]) delete newRows[row.id]
            else newRows[row.id] = true
            return newRows
        })
    }

    const columns = getContactColumns({ selectedRows, toggleRow, toggleSelectAll, allSelected, setOpenShowAllTags, setTagsData, setOpenDelete, navigate: (path: string) => navigate({ to: path }), identifier })

    const table = useReactTable({
        data: contactData,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
    })
    const fetchContacts = async (obj?: any) => {
        try {
            setIsLoading(true);
            const response = await getContacts(obj)
            if (Array.isArray(response)) {
                const data: FormattedContact[] = transformContactData(response as unknown as RawContact[]);
                setContactData(data)
            }
        } catch (error) {
            console.log('Error fetching contacts:', error)
        } finally {
            setIsLoading(false);
        }
    }

    useEffect(() => {
        if (selectedFilters?.label === 'Change Status') return
        if (selectedFilters === null && selectedStatus !== null) {
            fetchContacts()
        } else {
            const paramsName = getParams(selectedFilters?.label || '', selectedFilters?.value[0] || '');
            const selectedValue = Array.isArray(selectedFilters?.value)
                ? selectedFilters.value.join(',')
                : selectedFilters?.value

            fetchContacts({ [paramsName]: selectedValue });
        }
    }, [selectedFilters, selectedStatus])

    useEffect(() => {
        if (!selectedRows || contactData.length < 0) return
        const selectedContacts = contactData.filter((contact) => selectedRows[contact.id]);
        setSelectedRowsState(selectedContacts);
    }, [selectedRows, contactData]);

    useEffect(() => {
        fetchContacts()
    }, [])

    return (
        <>
            <Card className="w-full rounded-xl shadow-sm py-[-1px]">
                <CardContent className="p-0">
                    <TableToolbar selectedRowsData={selectedRows} />
                    {contactData.length === 0 ? <div className="text-center text-muted-foreground h-[150px] flex items-center justify-center">
                        {isLoading ? (
                            <div className="text-center">
                                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900 mx-auto"></div>
                                <p className="mt-2 text-gray-600 text-sm">Loading contact data...</p>
                            </div>
                        ) : (
                            <p className="text-sm mt-2">No contacts found.</p>
                        )}
                    </div> : <CommonTable<Contact> columns={columns} data={contactData} />}
                </CardContent>
                <ShowAllTagsDialog open={openShowAllTags} setOpen={setOpenShowAllTags} tagsData={tagsData} />
                <DeleteConfirmDialog open={openDelete} setOpen={setOpenDelete} />
            </Card>
            {contactData.length > 0 && <DataTableNewPagination table={table} children={<CustomFooter />} />}
        </>
    )
}
