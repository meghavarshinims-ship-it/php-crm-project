import { Card, CardContent } from '@/components/ui/card'
import { CommonTable } from '@/components/common-table/CommonTable'
import { Opportunity, Pipeline } from '@/types/opportunities'
import TableToolbar from './TableToolbar'
import { getPipelineColumns } from '@/components/common-table/columns/opportunitiesColumns'
import { useCallback, useEffect, useMemo, useState, useRef } from 'react'
import { useOpportunitiesStore } from '@/stores/opportunitiesStore'
import { getCurrentEmployee, getOpportunityByPage, getPipelineByPage } from '@/api/Opportunity'
import { getOpportunitiesColumnsFromConfig } from './ManageFieldsPanel'
import { DataTableNewPagination } from '@/components/common-table/pagination/DataTableNewPagination'
import { getCoreRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table'
// import { EmptyCardState } from '@/features/contacts/components/EmptyCard/EmptyState'
// import showEmptyIconPipeline from "@/assets/Opportunity/tableListEmptyPipeline.svg"
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next'
import { apiKeyMap } from './FiltersPanel'

export function ListViewSkeleton() {
    return (
        <div className="space-y-4 animate-pulse">
            {/* Toolbar */}
            {/* <div className="flex justify-between items-center">
                <div className="h-6 w-40 bg-gray-200 rounded" />
                <div className="h-6 w-20 bg-gray-200 rounded" />
            </div> */}

            {/* Table */}
            <div className="border rounded-lg overflow-hidden">
                {/* Table Header */}
                <div className="flex justify-between bg-gray-50 p-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <div
                            key={i}
                            className="h-4 w-24 bg-gray-200 rounded"
                        />
                    ))}
                </div>

                {/* Table Rows */}
                {Array.from({ length: 8 }).map((_, rowIdx) => (
                    <div
                        key={rowIdx}
                        className="flex justify-between items-center p-4 border-t"
                    >
                        {Array.from({ length: 5 }).map((_, colIdx) => (
                            <div
                                key={colIdx}
                                className="h-4 w-24 bg-gray-200 rounded"
                            />
                        ))}
                    </div>
                ))}
            </div>

            {/* Pagination */}
            {/* <div className="flex justify-between items-center mt-3">
                <div className="h-4 w-32 bg-gray-200 rounded" />
                <div className="flex gap-2">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div
                            key={i}
                            className="h-8 w-8 bg-gray-200 rounded-md"
                        />
                    ))}
                </div>
            </div> */}
        </div>
    );
}

function filterFields(data: any) {
    const excludeKeys = [
        "last_stage_change_date",
        "last_status_change_date",
        "created_on",
        "updated_on",
    ];

    return data.filter((item: any) => !excludeKeys.includes(item.field));
}

export const ListView = ({ tabsValue, setViewValue }: any) => {
    const [selectedRows, setSelectedRows] = useState<Record<number, boolean>>({})
    const opportunitiesData = useOpportunitiesStore((state) => state.opportunities)
    const setOpportunities = useOpportunitiesStore((state) => state.setOpportunities)
    const reorderedOpportunitiesTableHeaders = useOpportunitiesStore((state) => state.reorderedOpportunitiesTableHeaders)
    const setReorderedOpportunitiesTableHeaders = useOpportunitiesStore((state) => state.setReorderedOpportunitiesTableHeaders)
    const setPipelineData = useOpportunitiesStore((state) => state.setPipelineData)
    const pipelineData = useOpportunitiesStore((state) => state.pipelineData)
    const selectedPipeline = useOpportunitiesStore((state) => state.selectedPipeline)
    const searchedValue = useOpportunitiesStore((state) => state.searchedValue)
    const activeFilters = useOpportunitiesStore((state) => state.activeFilters)

    console.log("ListView: Rendered. activeFilters:", activeFilters);

    const allSelected = (tabsValue === "opportunities" ? opportunitiesData : pipelineData).every((d: any) => selectedRows[d.id])
    const [loading, setLoading] = useState(true);
    const [reloadFlag, setReloadFlag] = useState(0);
    const { i18n, t } = useTranslation();
    // Page and metadata state
    const [page, setPage] = useState(1);

    const [isPaginationLoading, setIsPaginationLoading] = useState(false);
    const [cursors, setCursors] = useState<Record<number, string>>({});
    const [pipelineCursors, setPipelineCursors] = useState<Record<number, string>>({});

    const queryClient = useQueryClient();

    // ✅ Track if this is initial load
    const isInitialLoad = useRef(true);
    const previousFilters = useRef({
        searchedValue: JSON.stringify(searchedValue),
        selectedPipeline,
        activeFilters: JSON.stringify(activeFilters)
    });



    // ✅ Memoize filters to prevent unnecessary re-renders
    const oppFilters = useMemo(() => {
        console.log("ListView: oppFilters memo updating. activeFilters:", activeFilters);
        return {
            search: searchedValue,
            selectedPipeline: selectedPipeline !== 0 ? selectedPipeline : undefined,
            ...activeFilters // Include activeFilters
        };
    }, [searchedValue, selectedPipeline, activeFilters]);

    // ...

    // ✅ Improved buildParams functions with proper search handling
    const buildOpportunityParams = useCallback((currentFilters: any) => {
        let params: any = {};

        // Handle pipeline filter
        if (currentFilters?.selectedPipeline) {
            params.pipline_id = currentFilters.selectedPipeline;
        }

        // Handle active filters (using apiKeyMap)
        Object.keys(apiKeyMap).forEach((label) => {
            // currentFilters might contain keys like "Owner", "Status" directly because we spread them in oppFilters
            if (currentFilters[label] && currentFilters[label].length > 0) {
                const apiKey = apiKeyMap[label];
                params[apiKey] = currentFilters[label];
            }
        });

        // Handle search - check if search is an object with properties
        if (currentFilters?.search) {
            if (typeof currentFilters.search === 'object') {
                // If it's an object, spread all its properties into params
                Object.entries(currentFilters.search).forEach(([key, value]) => {
                    if (value !== undefined && value !== null && value !== '') {
                        params[key] = value;
                    }
                });
            } else if (typeof currentFilters.search === 'string' && currentFilters.search.trim() !== '') {
                // If it's a string, use it as opportunity_name
                params.opportunity_name = currentFilters.search;
            }
        }

        // Handle limit
        if (currentFilters?.limit) {
            params.limit = currentFilters.limit;
        }

        return params;
    }, []);

    const pipFilters = useMemo(() => ({
        search: searchedValue,
        selectedPipeline: selectedPipeline !== 0 ? selectedPipeline : undefined,
    }), [searchedValue, selectedPipeline]);

    const toggleSelectAll = () => {
        const newState = allSelected
            ? {}
            : Object.fromEntries((tabsValue === "opportunities" ? opportunitiesData : pipelineData).map((d: any) => [d.id, true])) as Record<number, boolean>
        setSelectedRows(newState)
    }

    const refreshData = () => setReloadFlag((prev) => prev + 1);

    const toggleRow = (e: React.MouseEvent, row: Opportunity | Pipeline) => {
        e.stopPropagation();
        setSelectedRows((prev) => {
            const newRows = { ...prev };
            if (newRows[row.id]) {
                delete newRows[row.id];
            } else {
                newRows[row.id] = true;
            }
            return newRows;
        });
    };



    const buildPipelineParams = useCallback((currentFilters: any) => {
        let params: any = { count: true };

        // Handle pipeline filter
        if (currentFilters?.selectedPipeline) {
            params.pipline_id = currentFilters.selectedPipeline;
        }

        // Handle search - check if search is an object with properties
        if (currentFilters?.search) {
            if (typeof currentFilters.search === 'object') {
                // If it's an object, spread all its properties into params
                Object.entries(currentFilters.search).forEach(([key, value]) => {
                    if (value !== undefined && value !== null && value !== '') {
                        params[key] = value;
                    }
                });
            } else if (typeof currentFilters.search === 'string' && currentFilters.search.trim() !== '') {
                // If it's a string, use it as name for pipeline
                params.name = currentFilters.search;
            }
        }

        // Handle limit
        if (currentFilters?.limit) {
            params.limit = currentFilters.limit;
        }

        return params;
    }, []);

    const fetchCurrentEmployeeDetails = async () => {
        try {
            const rawUserData = localStorage.getItem('user_data');
            const userData = rawUserData ? JSON.parse(rawUserData) : { id: 0 };
            const response = await getCurrentEmployee(userData.id);
            const formattedArray = filterFields(response?.opportunity_listing_settings?.listing)
            setReorderedOpportunitiesTableHeaders(formattedArray)
        } catch (error) {
            console.error('Failed to fetch employee details:', error);
        }
    }

    // ✅ Only fetch on initial load
    useEffect(() => {
        // ✅ Only fetch on initial load
        const initializeData = async () => {
            setLoading(true);
            try {
                await fetchCurrentEmployeeDetails();
            } finally {
                setLoading(false);
                isInitialLoad.current = false;
            }
        };

        initializeData();
    }, []);

    // ✅ Handle filter changes - reset to page 1 and invalidate queries
    useEffect(() => {
        // Skip on initial load
        if (isInitialLoad.current) return;

        // Check if filters actually changed (stringify for deep comparison)
        const currentSearchString = JSON.stringify(searchedValue);
        const currentActiveFilters = JSON.stringify(activeFilters);

        console.log("ListView: useEffect checking filters.", {
            prevSearch: previousFilters.current.searchedValue,
            currSearch: currentSearchString,
            prevActive: previousFilters.current.activeFilters,
            currActive: currentActiveFilters
        });

        const filtersChanged =
            previousFilters.current.searchedValue !== currentSearchString ||
            previousFilters.current.selectedPipeline !== selectedPipeline ||
            previousFilters.current.activeFilters !== currentActiveFilters;

        if (filtersChanged) {
            console.log("ListView: Filters changed! Invalidating queries.");
            previousFilters.current = {
                searchedValue: currentSearchString,
                selectedPipeline,
                activeFilters: currentActiveFilters
            };
            setPage(1);
            setCursors({});
            setPipelineCursors({});
            queryClient.invalidateQueries({
                queryKey: tabsValue === "opportunities" ? ["opportunities"] : ["pipeline"]
            });
        }
    }, [searchedValue, selectedPipeline, activeFilters, queryClient, tabsValue]);

    // ✅ Handle reload flag separately (for manual refresh)
    useEffect(() => {
        if (reloadFlag > 0 && !isInitialLoad.current) {
            queryClient.invalidateQueries({
                queryKey: tabsValue === "opportunities" ? ["opportunities"] : ["pipeline"]
            });
            // Also invalidate the 'pipelines' query used by the parent OpportunitiesTable
            queryClient.invalidateQueries({ queryKey: ["pipelines"] });
        }
    }, [reloadFlag, queryClient, tabsValue]);

    const opportunitiesColumns = getOpportunitiesColumnsFromConfig({ selectedRows, toggleRow, allSelected, toggleSelectAll }, reorderedOpportunitiesTableHeaders)
    const pipelineColumns = getPipelineColumns({ selectedRows, toggleRow, allSelected, toggleSelectAll, refreshData })

    const oppTable = useReactTable({
        data: opportunitiesData,
        columns: opportunitiesColumns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        manualPagination: true,
    })

    const pipTable = useReactTable({
        data: pipelineData,
        columns: pipelineColumns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        manualPagination: true,
    })

    if (loading) {
        return <ListViewSkeleton />
    }

    return (
        <div className='relative pl-3 pr-3'>
            {tabsValue === "opportunities" ? (
                <>
                    <Card className="w-full rounded-none shadow-none border-none py-[-1px]">
                        <CardContent className="p-0">
                            {isPaginationLoading ? (
                                <ListViewSkeleton />
                            ) : (
                                <CommonTable<Opportunity>
                                    columns={opportunitiesColumns}
                                    data={opportunitiesData}
                                    emptyState={
                                        <div className="text-center text-muted-foreground h-[150px] flex items-center justify-center">
                                            <p className="text-[16px]">{t("opportunity.add_opportunity.no_opportunities_found")}</p>
                                        </div>
                                    }
                                />
                            )}
                        </CardContent>
                    </Card>
                    <DataTableNewPagination
                        table={oppTable}
                        page={page}
                        setPage={setPage}
                        onLoadingChange={setIsPaginationLoading}
                        usePageMeta={true}
                        fetchPage={async (p: number, currentFilters) => {
                            try {
                                const params = buildOpportunityParams(currentFilters);
                                if (p > 1 && cursors[p]) {
                                    params.cursor = cursors[p];
                                }
                                const res: any = await getOpportunityByPage(p, params, i18n.language);
                                const data = res.data || [];
                                setOpportunities(data);

                                if (res.next_cursor) {
                                    setCursors(prev => {
                                        if (p === 1) return { [p + 1]: res.next_cursor };
                                        return { ...prev, [p + 1]: res.next_cursor };
                                    });
                                }

                                // Construct meta from response (handling flat structure vs nested meta)
                                const meta = res.meta || {
                                    total: res.total,
                                    per_page: res.per_page,
                                    current_page: res.current_page || p,
                                    last_page: res.last_page || Math.ceil(res.total / res.per_page),
                                    next_cursor: res.next_cursor,
                                    has_more: res.has_more
                                };

                                return {
                                    data: data,
                                    meta: meta,
                                    links: res.links
                                };
                            } catch (error) {
                                console.error('Error fetching opportunities page:', error);
                                return { data: [], meta: { total: 0, per_page: 25, last_page: 1, current_page: 1 }, links: null };
                            }
                        }}
                        moduleKey="opportunities"
                        filters={oppFilters}
                    />
                </>
            ) : (
                <>
                    <Card className="w-full rounded-xl shadow-sm py-[-1px] mr-[30px]">
                        <CardContent className="p-0">
                            <TableToolbar type="pipeline" setViewValue={setViewValue} />
                            {isPaginationLoading ? (
                                <ListViewSkeleton />
                            ) : (
                                <>
                                    <div className="common-table-row-cursor-removed">
                                        <CommonTable<Pipeline>
                                            columns={pipelineColumns}
                                            data={pipelineData}
                                            emptyState={
                                                <div className="text-center text-muted-foreground h-[150px] flex items-center justify-center">
                                                    <p className="text-[16px]">{t("opportunity.switch_tab.no_pipelines_found")}</p>
                                                </div>
                                            }
                                        />
                                    </div>
                                    <style>
                                        {`
                                            .common-table-row-cursor-removed tr {
                                                cursor: default !important;
                                            }
                                        `}
                                    </style>
                                </>
                            )}
                        </CardContent>
                    </Card>
                    <DataTableNewPagination
                        table={pipTable}
                        page={page}
                        setPage={setPage}
                        onLoadingChange={setIsPaginationLoading}
                        usePageMeta={true}
                        fetchPage={async (p: number, currentFilters) => {
                            try {
                                const params = buildPipelineParams(currentFilters);
                                if (p > 1 && pipelineCursors[p]) {
                                    params.cursor = pipelineCursors[p];
                                }
                                const res: any = await getPipelineByPage(p, params);
                                const data = res.data || [];
                                setPipelineData(data);

                                if (res.next_cursor) {
                                    setPipelineCursors(prev => {
                                        if (p === 1) return { [p + 1]: res.next_cursor };
                                        return { ...prev, [p + 1]: res.next_cursor };
                                    });
                                }

                                // Construct meta from response (handling flat structure vs nested meta)
                                const meta = res.meta || {
                                    total: res.total,
                                    per_page: res.per_page,
                                    current_page: res.current_page || p,
                                    last_page: res.last_page || Math.ceil(res.total / res.per_page),
                                    next_cursor: res.next_cursor,
                                    has_more: res.has_more
                                };

                                return {
                                    data: data,
                                    meta: meta,
                                    links: res.links
                                };
                            } catch (error) {
                                console.error('Error fetching pipeline page:', error);
                                return { data: [], meta: { total: 0, per_page: 25, last_page: 1, current_page: 1 }, links: null };
                            }
                        }}
                        moduleKey="pipeline"
                        filters={pipFilters}
                    />
                </>
            )}
        </div>
    )
}