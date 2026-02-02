import { useCallback, useEffect, useMemo, useState, useRef } from 'react'
import { Contact } from '@/components/common-table/types/tableTypes'
import { getContactColumns } from '@/components/common-table/columns/contactColumns'
import { CommonTable } from '@/components/common-table/CommonTable'
import { Card, CardContent } from '@/components/ui/card'
import TableToolbar from './ContactTable/TableToolbar'
import ShowAllTagsDialog from './ContactTable/dialogs/ShowAllTagsDialog'
import DeleteConfirmDialog from './ContactTable/dialogs/DeleteConfirmDialog'
import { useNavigate, useParams } from '@tanstack/react-router'
import { getContacts } from '@/api/contact'
import { useContactStore } from '@/stores/contactStore'
import { getParams } from './ContactTable/TableToolbar/toolBar'
import { transformContactData } from './ContactTable/table'
import { DataTableNewPagination } from './ContactTable/TableToolbar/DataTableNewPagination'
import { getCoreRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table'
import { Skeleton } from '@/components/ui/skeleton'
import { usePermissionStore } from '@/stores/permissionStore'
import { EmptyCardState } from './EmptyCard/EmptyState'
import showEmptyIcon from "@/assets/Contact/tableListEmpty.svg"
import { useQueryClient, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ContactsApiResponse } from '@/api/contact';

export function ContactTableSkeleton() {
    return (
        <Card className="w-full rounded-none shadow-none border-none ">
            <CardContent className="pl-1 md:pl-3 pr-0">
                <div className="space-y-4 animate-pulse">
                    <div className="flex justify-between items-center">
                        <div className="h-8 w-48 bg-gray-200 rounded" />
                        <div className="flex gap-2">
                            <div className="h-8 w-20 bg-gray-200 rounded" />
                            <div className="h-8 w-20 bg-gray-200 rounded" />
                        </div>
                    </div>
                    <div className="border rounded-lg overflow-hidden">
                        <div className="flex justify-between bg-gray-50 p-3">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <div key={i} className="h-4 w-28 bg-gray-200 rounded" />
                            ))}
                        </div>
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
            </CardContent>
        </Card>
    );
}

function ContactTableContentSkeleton() {
    return (
        <div className="divide-y">
            {[...Array(6)].map((_, row) => (
                <div key={row} className="grid grid-cols-6 gap-4 px-6 py-4">
                    {[...Array(6)].map((_, col) => (
                        <Skeleton key={col} className="h-4 w-24 bg-gray-200 rounded" />
                    ))}
                </div>
            ))}
        </div>
    );
}

export default function ContactTable() {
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
    const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)
    const allSelected = contactData.length > 0 && contactData.every(d => selectedRows[d.id])
    const [sorting, setSorting] = useState({
        sortBy: 'created_at',
        sortOrder: 'desc',
    });
    const searchedValue = useContactStore(state => state.searchedValue)
    const industryType = usePermissionStore((state) => state.industryType)
    const cursor = useContactStore((state) => state.cursor)
    const setCursor = useContactStore((state) => state.setCursor)
    const offset = useContactStore((state) => state.offset)
    const setOffset = useContactStore((state) => state.setOffset)
    const [searchInput, setSearchInput] = useState(searchedValue)
    const isFirstRender = useRef(true)
    const lastFiltersRef = useRef<string | null>(null)
    const advancedFilter = useContactStore((state) => state.advancedFilters)
    const queryClient = useQueryClient();
    const limit = useContactStore((state) => state.limit)
    const setLimit = useContactStore((state) => state.setLimit)

    // ✅ Create a stable serialized version of advanced filters
    const advancedFiltersKey = useMemo(() =>
        JSON.stringify(advancedFilter || {}),
        [advancedFilter]
    );
    const { t, i18n } = useTranslation();
    // ✅ Simplified filters object with stable reference
    const filters = useMemo(() => ({
        search: searchedValue,
        selectedFilters: selectedFilters?.value,
        selectedStatus: selectedStatus,
        filterLabel: selectedFilters?.label,
        advancedFilters: advancedFilter,
        limit: limit,
    }), [
        searchedValue,
        selectedFilters?.value,
        selectedStatus,
        selectedFilters?.label,
        advancedFiltersKey,
        limit,
    ]);

    // ✅ Memoize buildParams
    const buildParams = useCallback((currentFilters: any, cursorValue?: string | null, pageValue?: number) => {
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

        if (cursorValue) {
            params.cursor = cursorValue;
        } else if (pageValue && pageValue > 1) {
            params.page = pageValue;
        }

        if (currentFilters?.limit) {
            params.limit = currentFilters.limit;
        }

        return params;
    }, []);

    // Calculate page from offset
    const currentPage = Math.floor(offset / limit) + 1;

    const {
        data,
        isLoading,
        isFetching,
    } = useQuery<ContactsApiResponse>({
        // Include currentPage in queryKey so it refetches when offset changes even if cursor is null
        queryKey: ["contacts", cursor, filters, sorting, i18n.language, currentPage],
        queryFn: async () => {
            const params = buildParams(filters, cursor, currentPage);
            params.lang = i18n.language;
            params.order_by_field = sorting.sortBy;
            params.order_by = sorting.sortOrder;
            return await getContacts(params);
        },
        placeholderData: previousData => previousData,
    });

    const contactRows = useMemo(
        () => transformContactData(data?.data ?? []),
        [data]
    );

    const meta = data?.meta;

    useEffect(() => {
        if (contactRows) {
            setContactData(contactRows);
        }
    }, [contactRows]);

    // ✅ Robust Reset pagination when filters change
    useEffect(() => {
        const currentFiltersKey = JSON.stringify({
            search: searchedValue,
            selectedFilters: selectedFilters?.value,
            selectedStatus: selectedStatus,
            filterLabel: selectedFilters?.label,
            advancedFilters: advancedFiltersKey,
        });

        // Skip first render and initialize ref
        if (isFirstRender.current) {
            isFirstRender.current = false;
            lastFiltersRef.current = currentFiltersKey;
            return;
        }

        // Only reset if filters actually changed
        if (lastFiltersRef.current !== currentFiltersKey) {
            setCursor(null);
            setOffset(0);
            lastFiltersRef.current = currentFiltersKey;
        }
    }, [
        searchedValue,
        selectedFilters,
        selectedStatus,
        advancedFiltersKey,
        setCursor,
        setOffset
    ]);

    // ✅ Invalidate when contact details change
    useEffect(() => {
        if (isAnyThingChangedInContactDetails) {
            queryClient.invalidateQueries({ queryKey: ["contacts"] });
        }
    }, [isAnyThingChangedInContactDetails, queryClient]);

    // ✅ Reset store when navigating away from contacts module
    const resetState = useContactStore(state => state.resetState)
    useEffect(() => {
        return () => {
            // Check if we are navigating COMPLETELY away from the contacts module
            // We ignore sub-pages like /contacts/edit/ or /contacts/clientDetail
            const isLeavingModule = !window.location.pathname.includes('/contacts');
            if (isLeavingModule) {
                resetState();
            }
        };
    }, [resetState]);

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

    const handleSort = (
        field: string,
        _currentOrder: 'asc' | 'desc',
    ) => {
        let newOrder: 'asc' | 'desc' = 'asc';

        if (field === sorting.sortBy) {
            newOrder = sorting.sortOrder === 'asc' ? 'desc' : 'asc';
        } else {
            if (field === 'created_at' || field === 'last_contacted_at') {
                newOrder = 'desc';
            } else {
                newOrder = 'asc';
            }
        }

        setSorting({ sortBy: field, sortOrder: newOrder });
        setCursor(null);
        setOffset(0);
        queryClient.invalidateQueries({ queryKey: ["contacts"] });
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
        [sorting, selectedRows, allSelected, identifier, i18n.language]
    )

    const table = useReactTable({
        data: contactData,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        manualPagination: true,
    })

    useEffect(() => {
        if (!selectedRows || contactData.length < 0) return
        const selectedContacts = contactData.filter((contact) => selectedRows[contact.id]);
        setSelectedRowsState(selectedContacts);
    }, [selectedRows, contactData, setSelectedRowsState, i18n.language]);

    if (isLoading && !contactData.length) {
        return <ContactTableSkeleton />;
    }

    return (
        <>
            <Card className="w-full rounded-none shadow-none border-none py-[-1px]">
                <CardContent className="pl-1 md:pl-3 pr-0">
                    <TableToolbar selectedRowsData={selectedRows} setSelectedRows={setSelectedRows} searchValue={searchInput} setSearchValue={setSearchInput} />
                    {/* FIRST LOAD */}
                    {isLoading && !contactData.length && (
                        <ContactTableSkeleton />
                    )}

                    {/* PAGINATION / SORT LOADING */}
                    {isFetching && contactData.length > 0 ? (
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
                        !isLoading && (
                            <div className="pr-2 md:pr-3">
                                <CommonTable<Contact>
                                    columns={columns}
                                    data={contactData}
                                    toggleRow={toggleRow}
                                    emptyState={industryType === 'homeBuilder' ? (
                                        <EmptyCardState
                                            imageSrc={showEmptyIcon}
                                            title={t("contact.no_buyer_found")}
                                        />
                                    ) : (
                                        <EmptyCardState
                                            imageSrc={showEmptyIcon}
                                            title={t("contact.details.contact_not_found")}
                                        />
                                    )}
                                />
                            </div>
                        )
                    )}
                </CardContent>
                <ShowAllTagsDialog open={openShowAllTags} setOpen={setOpenShowAllTags} tagsData={tagsData} />
                <DeleteConfirmDialog open={openDelete} setOpen={setOpenDelete} />
            </Card>

            <DataTableNewPagination
                table={table}
                cursor={cursor}
                setCursor={setCursor}
                offset={offset}
                setOffset={setOffset}
                meta={meta}          // ✅ PASS META DIRECTLY
                isLoading={isLoading}
                limit={limit}
                setLimit={setLimit}
            />
        </>
    )
}