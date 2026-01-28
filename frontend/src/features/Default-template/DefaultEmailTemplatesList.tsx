"use client"

import React, { useState, useMemo, useEffect } from "react"
import { ColumnDef } from "@tanstack/react-table"
import { useDefaultEmailTemplates, useDeleteDefaultEmailTemplate } from "./useDefaultEmailTemplates"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { CommonTable } from "@/components/common-table/CommonTable"
import Pagination from "@/components/pagination/pagination"
import TableToolbar from "./TableToolbar"
import AddEditDefaultTemplateDialog from "./AddEditDefaultTemplateDialog"
import { getDefaultTemplateColumns, DefaultTemplateItem } from "./DefaultEmailTemplatesColumns"
import ConfirmDeleteDialog from "./ConfirmDeleteDialog"
import TemplatePreviewDialog from "./TemplatePreviewDialog"
import { PageHeader } from "@/components/ui/page-header"
import { Main } from "@/components/layout/main"

const ITEMS_PER_PAGE = 6 // for client-side pagination fallback

const DefaultEmailTemplatesList: React.FC = () => {
    const [page, setPage] = useState(1)
    const [search, setSearch] = useState("")
    const [editData, setEditData] = useState<DefaultTemplateItem | null>(null)
    const [viewData, setViewData] = useState<DefaultTemplateItem | null>(null)
    const [deleteId, setDeleteId] = useState<number | null>(null)

    // Fetch templates (React Query)
    const { data, isLoading, isError, refetch } = useDefaultEmailTemplates()
    const deleteTemplate = useDeleteDefaultEmailTemplate()

    // Extract templates and metadata (fallback if no pagination in API)
    const allTemplates = data?.data || data || [] // support both array or {data: []}
    const hasServerPagination = !!data?.meta

    const total = hasServerPagination ? data?.meta?.total || 0 : allTemplates.length
    const perPage = hasServerPagination ? data?.meta?.per_page || 10 : ITEMS_PER_PAGE
    const lastPage = hasServerPagination
        ? data?.meta?.last_page || 1
        : Math.ceil(allTemplates.length / ITEMS_PER_PAGE)

    // Filter templates by search (client-side)
    const [filteredTemplates, setFilteredTemplates] = useState<DefaultTemplateItem[]>([])
    useEffect(() => {
        if (allTemplates?.length) {
            const filtered = allTemplates.filter((t: DefaultTemplateItem) =>
                t.template_name.toLowerCase().includes(search.toLowerCase())
            )
            setFilteredTemplates(filtered)
            setPage(1)
        }
    }, [search, allTemplates])

    // Paginate client-side if backend doesn't provide meta
    const paginatedTemplates = useMemo(() => {
        if (hasServerPagination) return allTemplates
        const start = (page - 1) * ITEMS_PER_PAGE
        return filteredTemplates.slice(start, start + ITEMS_PER_PAGE)
    }, [filteredTemplates, page, hasServerPagination, allTemplates])

    // Handle search
    const handleSearch = (query: string) => {
        setSearch(query.toLowerCase())
    }

    // Handle delete
    const handleDeleteConfirm = async () => {
        if (!deleteId) return
        try {
            await deleteTemplate.mutateAsync(deleteId)
            setDeleteId(null)
            refetch()
        } catch (err) {
            console.error("Failed to delete template:", err)
        }
    }

    // Table columns
    const columns = useMemo<ColumnDef<DefaultTemplateItem, any>[]>(
        () =>
            getDefaultTemplateColumns(
                (template) => setViewData(template),
                (template) => setEditData(template),
                (id) => setDeleteId(id)
            ),
        []
    )

    // Final templates to display
    const displayTemplates = hasServerPagination ? allTemplates : paginatedTemplates

    return (
        <>
            <PageHeader className="border-b">Default Templates</PageHeader>
            <Main className='pt-0 pl-0 pr-0 lg:pl-0 lg:pr-1 h-screen bg-white'>
                <div className="px-4 pt-2 bg-white rounded-md">
                    <TableToolbar search={search} onSearch={handleSearch} />

                    <div className="mt-4">
                        {isLoading ? (
                            <Skeleton className="h-40 w-full" />
                        ) : isError ? (
                            <Card className="p-4 text-center text-red-500">Failed to load templates.</Card>
                        ) : displayTemplates.length === 0 ? (
                            <Card className="p-4 text-center text-gray-500">No templates found</Card>
                        ) : (
                            <CommonTable columns={columns} data={displayTemplates} disableRowClick />
                        )}
                    </div>

                    {/* Add/Edit Template Dialog */}
                    <AddEditDefaultTemplateDialog
                        isEdit={!!editData}
                        editData={editData}
                        onClose={() => {
                            setEditData(null)
                            refetch()
                        }}
                    />

                    {/* View Template Preview */}
                    <TemplatePreviewDialog
                        open={!!viewData}
                        onClose={() => setViewData(null)}
                        title={viewData?.template_name}
                        htmlContent={viewData?.content}
                    />

                    {/* Confirm Delete */}
                    <ConfirmDeleteDialog
                        open={!!deleteId}
                        onClose={() => setDeleteId(null)}
                        onConfirm={handleDeleteConfirm}
                        title="Delete Template"
                        description="Are you sure you want to permanently delete this template?"
                        loading={deleteTemplate.isPending}
                    />
                </div>

                {/* Pagination */}
                {displayTemplates.length > 0 && (
                    <Pagination
                        page={page}
                        total={total}
                        pageSize={perPage}
                        lastSize={lastPage}
                        onPageChange={setPage}
                    />
                )}
            </Main>
        </>
    )
}

export default DefaultEmailTemplatesList
