import React, { useEffect, useState, useCallback } from 'react'
import { ColumnDef } from '@tanstack/react-table'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { CommonTable } from '@/components/common-table/CommonTable'
import Pagination from '@/components/pagination/pagination'
import { getDocumentColumns, DocumentItem } from './EmailTemplatesColumns'
import TableToolbar from './TableToolbar'

const DocumentListView: React.FC = () => {
    const [loading, setLoading] = useState(true)
    const [documents, setDocuments] = useState<DocumentItem[]>([])
    const [search, setSearch] = useState('')
    const [page, setPage] = useState(1)
    const [perPage] = useState(10)

    useEffect(() => {
        setLoading(true)
        const timeout = setTimeout(() => {
        const staticData: DocumentItem[] = [
            { id: 1, title: 'Appointment confirmed', updatedOn: '27/01/2024', updatedBy: 'Daniel Cruz' },
            { id: 2, title: 'Email Template Edit', updatedOn: '12/09/2025', updatedBy: 'Sofia Dimitriou' },
            { id: 3, title: 'Project Kickoff Reminder', updatedOn: '28/05/2025', updatedBy: 'Lucas Andrade' },
            { id: 3, title: 'Status Update Needed', updatedOn: '28/05/2025', updatedBy: 'Arjun Mehra' },
        ]
        setDocuments(staticData)
        setLoading(false)
        }, 600)
        return () => clearTimeout(timeout)
    }, [])

    const handleDelete = useCallback((id: number) => {
        setDocuments((prev) => prev.filter((d) => d.id !== id))
    }, [])

    const handleSearch = useCallback((query: string) => {
        setSearch(query.toLowerCase())
    }, [])

    const handleAdd = () => {
        alert('Add new document')
    }

    const filteredDocuments = documents.filter(
        (d) =>
        d.title.toLowerCase().includes(search) ||
        d.updatedBy.toLowerCase().includes(search)
    )

    const paginatedData = filteredDocuments.slice((page - 1) * perPage, page * perPage)
    const documentColumns = React.useMemo(
        () => getDocumentColumns(handleDelete) as ColumnDef<DocumentItem, any>[],
        [handleDelete]
    )

    return (
    <>
        {/* 🔍 Toolbar (Search + Add button) */}
        <TableToolbar search={search} onSearch={handleSearch} onAdd={handleAdd} />

        {/* 🧾 Table */}
        {loading ? (
            <div className="p-6">
                <Skeleton className="h-40 w-full" />
            </div>
        ) : filteredDocuments.length === 0 ? (
            <Card>
                <p className="py-6 text-center text-gray-500">No document records found</p>
            </Card>
        ) : (
            <div className='pl-0 lg:pl-3 pr-0 md:pr-4 pt-3'>
                <CommonTable columns={documentColumns} data={paginatedData} disableRowClick />
            </div>
        )}

        {filteredDocuments.length > 0 && (
            <Pagination
                page={page}
                total={filteredDocuments.length}
                pageSize={perPage}
                lastSize={Math.ceil(filteredDocuments.length / perPage)}
                onPageChange={setPage}
            />
        )}
    </>
  )
}

export default DocumentListView