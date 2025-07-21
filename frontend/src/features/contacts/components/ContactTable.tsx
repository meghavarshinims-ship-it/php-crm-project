import { useState } from 'react'
import { Contact } from '@/components/common-table/types/tableTypes'
import { getContactColumns } from '@/components/common-table/columns/contactColumns'
import { CommonTable } from '@/components/common-table/CommonTable'
import { data as contactData } from './constants/contactDetails'
import { Card, CardContent } from '@/components/ui/card'
import TableToolbar from './ContactTable/TableToolbar'
import ShowAllTagsDialog from './ContactTable/dialogs/ShowAllTagsDialog'
import DeleteConfirmDialog from './ContactTable/dialogs/DeleteConfirmDialog'
import { useNavigate, useParams } from '@tanstack/react-router'


export default function ContactTable() {
    const [selectedRows, setSelectedRows] = useState<Record<number, boolean>>({})
    const [openShowAllTags, setOpenShowAllTags] = useState(false)
    const [tagsData, setTagsData] = useState<string[]>([])
    const [openDelete, setOpenDelete] = useState(false)
    const navigate = useNavigate()
    const { identifier } = useParams({ strict: false })

    const allSelected = contactData.length > 0 && contactData.every(d => selectedRows[d.id])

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

    return (
        <Card className="w-full rounded-xl shadow-sm py-[-1px]">
            <CardContent className="p-0">
                <TableToolbar selectedRowsData={selectedRows} />
                <CommonTable<Contact> columns={columns} data={contactData} />
            </CardContent>
            <ShowAllTagsDialog open={openShowAllTags} setOpen={setOpenShowAllTags} tagsData={tagsData} />
            <DeleteConfirmDialog open={openDelete} setOpen={setOpenDelete} />
        </Card>
    )
}
