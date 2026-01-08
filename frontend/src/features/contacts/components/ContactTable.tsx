import { useCallback, useEffect, useMemo, useState } from 'react'
import { Contact } from '@/components/common-table/types/tableTypes'
import { getContactColumns } from '@/components/common-table/columns/contactColumns'
import { CommonTable } from '@/components/common-table/CommonTable'
import { Card, CardContent } from '@/components/ui/card'
import TableToolbar from './ContactTable/TableToolbar'
import ShowAllTagsDialog from './ContactTable/dialogs/ShowAllTagsDialog'
import DeleteConfirmDialog from './ContactTable/dialogs/DeleteConfirmDialog'
import { useNavigate, useParams } from '@tanstack/react-router'
import { getContacts, getContactsMetaData } from '@/api/contact'
import { useContactStore } from '@/stores/contactStore'
import { getParams } from './ContactTable/TableToolbar/toolBar'
import { RawContact, FormattedContact } from '@/types/contact'
import { transformContactData } from './ContactTable/table'
import { DataTableNewPagination } from './ContactTable/TableToolbar/DataTableNewPagination'
import { getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table'
import { Skeleton } from '@/components/ui/skeleton'
import { usePermissionStore } from '@/stores/permissionStore'
import { EmptyCardState } from './EmptyCard/EmptyState'
import showEmptyIcon from "@/assets/Contact/tableListEmpty.svg"
import { useQueryClient, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

export function ContactTableSkeleton() {
    return (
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
    const [sorting, setSorting] = useState({
        sortBy: 'created_at',
        sortOrder: 'asc',
    });
    const searchedValue = useContactStore(state => state.searchedValue)
    const industryType = usePermissionStore((state) => state.industryType)
    const [cursor, setCursor] = useState<string | null>(null);
    const [offset, setOffset] = useState(0);
    const [searchInput, setSearchInput] = useState('')
    const advancedFilter = useContactStore((state) => state.advancedFilters)
    const queryClient = useQueryClient();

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
    }), [
        searchedValue,
        selectedFilters?.value,
        selectedStatus,
        selectedFilters?.label,
        advancedFiltersKey,
    ]);

    // ✅ Memoize buildParams
    const buildParams = useCallback((currentFilters: any, cursorValue?: string | null) => {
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
        }

        return params;
    }, []);

    // ✅ Single source of truth: React Query for data fetching
    const { data: contactsData, isLoading: isContactsLoading } = useQuery({
        queryKey: ["contacts", "data", cursor, filters, i18n.language],
        queryFn: async () => {
            const params = buildParams(filters, cursor);
            params.lang = i18n.language; 
            const res = await getContacts(params);
            const transformed = transformContactData(res as unknown as RawContact[]);
            return transformed;
        },
        staleTime: 1000 * 30,
        refetchOnWindowFocus: false,
    });

    // ✅ Update store when data changes
    useEffect(() => {
        if (contactsData) {
            setContactData(contactsData);
        }
    }, [contactsData, setContactData, i18n.language]);

    // ✅ Reset pagination when filters change
    useEffect(() => {
        setCursor(null);
        setOffset(0);
    }, [
        searchedValue,
        selectedFilters?.value,
        selectedStatus,
        selectedFilters?.label,
        advancedFiltersKey,
    ]);

    // ✅ Invalidate when contact details change
    useEffect(() => {
        if (isAnyThingChangedInContactDetails) {
            queryClient.invalidateQueries({ queryKey: ["contacts"] });
        }
    }, [isAnyThingChangedInContactDetails, queryClient]);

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
        try {
            const newOrder = currentOrder === 'asc' ? 'desc' : 'asc';
            setSorting({ sortBy: field, sortOrder: newOrder });

            const response = await getContacts({
                order_by_field: field,
                order_by: newOrder,
                lang: i18n.language,
            });

            const data: FormattedContact[] = transformContactData(
                response as unknown as RawContact[]
            );

            setContactData(data);
            setCursor(null);
            setSearchInput('')
        } catch (error) {
            console.error('Error fetching sorted contacts:', error);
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
        [sorting, selectedRows, allSelected, identifier, i18n.language]
    )

    const table = useReactTable({
        data: contactData,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
    })

    useEffect(() => {
        if (!selectedRows || contactData.length < 0) return
        const selectedContacts = contactData.filter((contact) => selectedRows[contact.id]);
        setSelectedRowsState(selectedContacts);
    }, [selectedRows, contactData, setSelectedRowsState, i18n.language]);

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
                    <TableToolbar selectedRowsData={selectedRows} setSelectedRows={setSelectedRows} searchValue={searchInput}   setSearchValue={setSearchInput} />
                    {isContactsLoading ? (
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
                fetchMeta={async (filters) => {
                    const params = buildParams(filters, cursor);
                    params.lang = i18n.language;
                    return await getContactsMetaData(params);
                }}
                fetchPage={async (cursor, filters) => {
                    // ✅ Return raw data only, don't fetch here
                    // The useQuery above handles the actual fetching
                    const params = buildParams(filters, cursor);
                    params.lang = i18n.language;
                    return await getContacts(params);
                }}
                moduleKey="contacts"
                filters={filters}
            />
        </>
    )
}