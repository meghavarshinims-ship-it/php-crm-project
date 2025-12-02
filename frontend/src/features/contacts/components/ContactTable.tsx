import { useCallback, useEffect, useMemo, useState } from 'react'
import { Contact } from '@/components/common-table/types/tableTypes'
import { getContactColumns } from '@/components/common-table/columns/contactColumns'
import { CommonTable } from '@/components/common-table/CommonTable'
import { Card, CardContent } from '@/components/ui/card'
import TableToolbar from './ContactTable/TableToolbar'
import ShowAllTagsDialog from './ContactTable/dialogs/ShowAllTagsDialog'
import DeleteConfirmDialog from './ContactTable/dialogs/DeleteConfirmDialog'
import { useNavigate, useParams } from '@tanstack/react-router'
import { getContacts, getContactsByPage, getContactsMetaData } from '@/api/contact'
import { useContactStore } from '@/stores/contactStore'
import { getParams } from './ContactTable/TableToolbar/toolBar'
import { RawContact, FormattedContact } from '@/types/contact'
import { transformContactData } from './ContactTable/table'
import { DataTableNewPagination, MetaShape } from '@/components/common-table/pagination/DataTableNewPagination'
import { getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table'
import { Skeleton } from '@/components/ui/skeleton'
import { usePermissionStore } from '@/stores/permissionStore'
import { EmptyCardState } from './EmptyCard/EmptyState'
import showEmptyIcon from "@/assets/Contact/tableListEmpty.svg"
import { useQueryClient } from '@tanstack/react-query'

export function ContactTableSkeleton() {
    return (
        <div className="space-y-4 animate-pulse">
            {/* Toolbar */}
            <div className="flex justify-between items-center">
                <div className="h-8 w-48 bg-gray-200 rounded" />
                <div className="flex gap-2">
                    <div className="h-8 w-20 bg-gray-200 rounded" />
                    <div className="h-8 w-20 bg-gray-200 rounded" />
                </div>
            </div>

            {/* Table */}
            <div className="border rounded-lg overflow-hidden">
                {/* Header */}
                <div className="flex justify-between bg-gray-50 p-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <div key={i} className="h-4 w-28 bg-gray-200 rounded" />
                    ))}
                </div>

                {/* Rows */}
                {Array.from({ length: 6 }).map((_, rowIdx) => (
                    <div
                        key={rowIdx}
                        className="flex justify-between items-center p-3 border-t"
                    >
                        {Array.from({ length: 5 }).map((_, colIdx) => (
                            <div
                                key={colIdx}
                                className="h-4 w-28 bg-gray-200 rounded"
                            />
                        ))}
                    </div>
                ))}
            </div>

            {/* Pagination */}
            <div className="flex justify-between items-center mt-3">
                <div className="h-4 w-32 bg-gray-200 rounded" />
                <div className="flex gap-2">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div
                            key={i}
                            className="h-8 w-8 bg-gray-200 rounded-md"
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}

function ContactTableContentSkeleton() {
    return (
        <div className="divide-y">
            {[...Array(6)].map((_, row) => (
                <div key={row} className="grid grid-cols-6 gap-4 px-6 py-4">
                    {[...Array(6)].map((_, col) => (
                        <Skeleton key={col} className="h-4 w-24" />
                    ))}
                </div>
            ))}
        </div>
    );
}

export default function ContactTable() {
    const [selectedRows, setSelectedRows] = useState<Record<number, boolean>>({})
    const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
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
    const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)
    const allSelected = contactData.length > 0 && contactData.every(d => selectedRows[d.id])
    const [isLoading, setIsLoading] = useState(true);
    const setPage = useContactStore((state) => state.setPage);
    const [sorting, setSorting] = useState({
        sortBy: 'created_at',
        sortOrder: 'asc',
    });
    const searchedValue = useContactStore(state => state.searchedValue)
    const industryType = usePermissionStore((state) => state.industryType)
    const [searchLoading, setSearchLoading] = useState(false)
    const page = useContactStore((s) => s.page);
    const setMetaData = useContactStore((s) => s.setMetaData);
    const advancedFilter = useContactStore((state) => state.advancedFilters)

    const queryClient = useQueryClient();

    // const filters = useMemo(() => ({
    //     search: searchedValue,
    //     selectedFilters: selectedFilters?.value,
    //     selectedStatus: selectedStatus,
    //     filterLabel: selectedFilters?.label,
    // }), [searchedValue, selectedFilters?.value, selectedStatus, selectedFilters?.label]);

    // useEffect(() => {
    //     queryClient.invalidateQueries({
    //         queryKey: ["contacts"]
    //     });
    // }, [searchedValue, selectedFilters?.value, selectedStatus, selectedFilters?.label])
    const filters = useMemo(() => ({
        search: searchedValue,
        selectedFilters: selectedFilters?.value,
        selectedStatus: selectedStatus,
        filterLabel: selectedFilters?.label,
        // ✅ Add advanced filters
        advancedFilters: advancedFilter,
    }), [
        searchedValue,
        selectedFilters?.value,
        selectedStatus,
        selectedFilters?.label,
        advancedFilter?.first_name,
        advancedFilter?.last_name,
        advancedFilter?.email,
        advancedFilter?.phone_no,
        advancedFilter?.logNotes,
        advancedFilter?.realtor,
    ]);

    // ✅ Update invalidate effect to include advanced filters
    useEffect(() => {
        queryClient.invalidateQueries({
            queryKey: ["contacts"]
        });
    }, [
        searchedValue,
        selectedFilters?.value,
        selectedStatus,
        selectedFilters?.label,
        advancedFilter?.first_name,
        advancedFilter?.last_name,
        advancedFilter?.email,
        advancedFilter?.phone_no,
        advancedFilter?.logNotes,
        advancedFilter?.realtor,
    ]);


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

    const handleSort = async (
        field: string,
        currentOrder: 'asc' | 'desc',
        setSorting: (value: { sortBy: string; sortOrder: 'asc' | 'desc' }) => void,
    ) => {
        setSearchLoading(true);

        try {
            const newOrder = currentOrder === 'asc' ? 'desc' : 'asc';
            setSorting({ sortBy: field, sortOrder: newOrder });

            const response = await getContacts({
                order_by_field: field,
                order_by: newOrder,
            });

            const data: FormattedContact[] = transformContactData(
                response as unknown as RawContact[]
            );

            setContactData(data);
            setPage(1);
        } catch (error) {
            console.error('Error fetching sorted contacts:', error);
        } finally {
            setSearchLoading(false);
        }
    };

    const columns = useMemo(
        () =>
            getContactColumns({
                selectedRows,
                toggleRow,
                toggleSelectAll,
                allSelected,
                setOpenShowAllTags,
                setTagsData,
                setOpenDelete,
                navigate: (path: string) => navigate({ to: path }),
                identifier,
                handleSort,
                sorting,
                setSorting
            }),
        [sorting, selectedRows, allSelected, identifier]
    )

    const table = useReactTable({
        data: contactData,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
    })

    // ✅ Memoize buildParams to prevent recreation
    const buildParams = useCallback((currentFilters: any) => {
        let params: any = {};

        if (currentFilters?.search) {
            params.search = currentFilters.search;
        }

        if (currentFilters?.selectedFilters && currentFilters?.filterLabel) {
            const paramsName = getParams(currentFilters.filterLabel, currentFilters.selectedFilters[0] || '');
            const selectedValue = Array.isArray(currentFilters.selectedFilters)
                ? currentFilters.selectedFilters.join(',')
                : currentFilters.selectedFilters;
            params[paramsName] = selectedValue;
        }

        if (currentFilters?.advancedFilters) {
            Object.entries(currentFilters.advancedFilters).forEach(([key, value]) => {
                if (value && value !== '') {
                    params[key] = value;
                }
            });
        }

        return params;
    }, []);

    useEffect(() => {
        if (!selectedRows || contactData.length < 0) return
        const selectedContacts = contactData.filter((contact) => selectedRows[contact.id]);
        setSelectedRowsState(selectedContacts);
    }, [selectedRows, contactData]);

    useEffect(() => {
        if (isAnyThingChangedInContactDetails) {
            queryClient.invalidateQueries({ queryKey: ["contacts"] });
        }
    }, [isAnyThingChangedInContactDetails])

    useEffect(() => {
        setIsLoading(false);
        setHasLoadedOnce(true);
    }, [])

    if (isLoading && !hasLoadedOnce) {
        return <ContactTableSkeleton />;
    }

    return (
        <>
            <Card className="w-full rounded-none shadow-none border-none py-[-1px]">
                <CardContent className="pl-1 md:pl-3 pr-0">
                    <TableToolbar selectedRowsData={selectedRows} setSelectedRows={setSelectedRows} />
                    {/* {contactData.length === 0 && !searchLoading ? (
                        <div className="flex flex-col items-center justify-center py-4">
                            {industryType === 'homeBuilder' ? (
                                <EmptyCardState
                                    imageSrc={showEmptyIcon}
                                    title="No buyer found"
                                />
                            ) : (
                                <EmptyCardState
                                    imageSrc={showEmptyIcon}
                                    title="No contact found"
                                />
                            )}
                        </div>
                    ) :  */}
                    {searchLoading ? (
                        <div className="border rounded-md">
                            <div className="bg-[#F3F4F8] h-[50px] border-b">
                                <div className="grid grid-cols-6 gap-4 px-6 py-3">
                                    {[...Array(6)].map((_, i) => (
                                        <Skeleton key={i} className="h-4 w-20" />
                                    ))}
                                </div>
                            </div>
                            <ContactTableContentSkeleton />
                        </div>
                    ) : (
                        <div className='pr-3'>
                            <CommonTable<Contact> columns={columns} data={contactData} toggleRow={toggleRow} emptyState={industryType === 'homeBuilder' ? (
                                <EmptyCardState
                                    imageSrc={showEmptyIcon}
                                    title="No buyer found"
                                />
                            ) : (
                                <EmptyCardState
                                    imageSrc={showEmptyIcon}
                                    title="No contact found"
                                />
                            )} />
                        </div>
                    )} 
                </CardContent>
                <ShowAllTagsDialog open={openShowAllTags} setOpen={setOpenShowAllTags} tagsData={tagsData} />
                <DeleteConfirmDialog open={openDelete} setOpen={setOpenDelete} />
            </Card>

            <DataTableNewPagination
                table={table}
                page={page}
                setPage={(p) => {
                    setPage(p);
                    queryClient.invalidateQueries({
                        queryKey: ["contacts", "page", p, filters],
                    });
                    const lastPage = useContactStore.getState().metaData?.meta?.last_page ?? 1;
                    if (p < lastPage) {
                        queryClient.prefetchQuery({
                            queryKey: ["contacts", "page", p + 1, filters],
                            queryFn: () => {
                                const params = buildParams(filters);
                                return getContactsByPage(p + 1, params);
                            },
                        });
                    }
                }}
                fetchMeta={async (currentFilters) => {
                    const params = buildParams(currentFilters);
                    const res = await getContactsMetaData(params);
                    if (res?.meta) {
                        setMetaData({ meta: res.meta, links: res.links });
                    }
                    return res as MetaShape;
                }}
                fetchPage={async (p: number, currentFilters) => {
                    setSearchLoading(true);
                    try {
                        const params = buildParams(currentFilters);
                        const res = await getContactsByPage(p, params);
                        const data: FormattedContact[] = transformContactData(
                            res as unknown as RawContact[]
                        );
                        setContactData(data);
                        return res as unknown as any[];
                    } finally {
                        setSearchLoading(false);
                    }
                }}
                moduleKey="contacts"
                filters={filters}
            />
        </>
    )
}