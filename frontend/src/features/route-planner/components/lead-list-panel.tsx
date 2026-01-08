import { Lead, RoutePlan, UserLocation } from '../types'
import { calculateEuclideanDistance } from '../utils/distance-calculator'
import { SearchBar } from './search-bar'
import { LeadCard } from './lead-card'
import { Button } from '@/components/ui/button'
import { RouteSummaryCard } from './route-summary-card'
import { RotateCcw, Calendar as CalendarIcon, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import { format, addDays, subDays } from 'date-fns'
import ViewScheduleModal from '@/features/calendar-event-v2/components/ViewScheduleModal'
import { useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { SavedRoutesList } from './saved-routes-list'
import { NearbyLead } from '../hooks/use-find-nearby'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

interface LeadListPanelProps {
  leads: Lead[]
  selectedLeads: string[]
  currentRoute: RoutePlan | null
  aiInsight: string | null
  onLeadSelect: (id: string) => void
  onFindNearby: (leadId: string) => void
  searchQuery: string
  onSearchChange: (query: string) => void
  onPlanRoute: () => void
  onReOptimize: () => void
  onReset: () => void
  onRouteReorder: (newOrder: string[]) => void
  isCalculating: boolean
  hoveredLeadId: string | null
  setHoveredLeadId: (id: string | null) => void
  userLocation: UserLocation | null
  timeFilter: 'all' | 'morning' | 'afternoon'
  sortBy: 'default' | 'time' | 'name'
  onTimeFilterChange: (filter: 'all' | 'morning' | 'afternoon') => void
  onSortChange: (sort: 'default' | 'time' | 'name') => void
  targetDate?: Date
  onDateChange?: (date: Date) => void
  isLoading?: boolean
  onLoadRoute?: (routeId: string | number) => void
  locationError?: string | null // New prop for location errors
  // Nearby props
  referenceLeadId?: string | null
  nearbyLeads?: NearbyLead[]
  showNearbyPanel?: boolean
  isSearchingNearby?: boolean
  onCloseNearbyPanel?: () => void
  onAddNearbyToRoute?: (leadIds: string[]) => void
}

// Sortable Lead Card Component
function SortableLeadCard({
  lead,
  isSelected,
  routePosition,
  onSelect,
  onFindNearby,
  onCalendarClick,
  isHovered,
  route,
  userLocation,
}: {
  lead: Lead
  isSelected: boolean
  routePosition?: number
  onSelect: () => void
  onFindNearby: () => void
  onCalendarClick: () => void
  isHovered: boolean
  route: RoutePlan | null
  userLocation: UserLocation | null
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: lead.id,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div ref={setNodeRef} style={style}>
      <LeadCard
        lead={lead}
        isSelected={isSelected}
        routePosition={routePosition}
        onSelect={onSelect}
        onFindNearby={onFindNearby}
        onCalendarClick={onCalendarClick}
        isHovered={isHovered}
        route={route}
        userLocation={userLocation}
        isDragging={isDragging}
        dragHandleProps={{ ...attributes, ...listeners }}
      />
    </div>
  )
}

export function LeadListPanel({
  leads,
  selectedLeads,
  currentRoute,
  aiInsight,
  onLeadSelect,
  onFindNearby,
  searchQuery,
  onSearchChange,
  onPlanRoute,
  onReOptimize,
  onReset,
  onRouteReorder,
  isCalculating,
  hoveredLeadId,
  setHoveredLeadId,
  userLocation,
  timeFilter,
  sortBy,
  onTimeFilterChange,
  onSortChange,
  targetDate = new Date(),
  onDateChange,
  isLoading = false,
  onLoadRoute,
  locationError, // Destructure new prop
  // Nearby props
  referenceLeadId,
  nearbyLeads = [],
  showNearbyPanel = false,
  onCloseNearbyPanel,
}: LeadListPanelProps) {
  const referenceLead = referenceLeadId ? leads.find(l => l.id === referenceLeadId) || null : null
  const [viewAppointmentId, setViewAppointmentId] = useState<string | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // Filter and sort leads
  let filteredLeads = leads

  // Apply time filter
  if (timeFilter !== 'all') {
    filteredLeads = filteredLeads.filter((lead) => {
      const timeStart = lead.timeAvailability?.start
      if (!timeStart) return true // Keep if data missing
      const [hours] = timeStart.split(':').map(Number)
      if (timeFilter === 'morning') return hours < 12
      if (timeFilter === 'afternoon') return hours >= 12
      return true
    })
  }

  // Apply sorting
  if (sortBy === 'time') {
    filteredLeads = [...filteredLeads].sort((a, b) => {
      return a.timeAvailability.start.localeCompare(b.timeAvailability.start)
    })
  } else if (sortBy === 'name') {
    filteredLeads = [...filteredLeads].sort((a, b) => {
      return a.name.localeCompare(b.name)
    })
  }

  // Determine which leads to display and in what order
  const displayLeads = showNearbyPanel
    ? nearbyLeads
    : currentRoute
      ? // If route exists, show leads in route order
      currentRoute.order
        .map((id) => filteredLeads.find((lead) => lead.id === id))
        .filter((lead): lead is Lead => lead !== undefined)
      : // Otherwise, show filtered/sorted leads
      filteredLeads

  // Get route position for each lead
  const getRoutePosition = (leadId: string): number | undefined => {
    if (!currentRoute) return undefined
    const index = currentRoute.order.indexOf(leadId)
    return index >= 0 ? index + 1 : undefined
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event

    if (over && active.id !== over.id && currentRoute) {
      const oldIndex = currentRoute.order.indexOf(active.id as string)
      const newIndex = currentRoute.order.indexOf(over.id as string)

      const newOrder = arrayMove(currentRoute.order, oldIndex, newIndex)
      onRouteReorder(newOrder)
    }
  }

  return (
    <div className='flex h-full w-full lg:w-[400px] xl:w-[450px] flex-col border-r border-b lg:border-b-0 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'>
      <Tabs defaultValue='appointments' className='flex-1 flex flex-col h-full'>
        {/* Header */}
        <div className='bg-gradient-to-br from-slate-50 via-white to-slate-50/50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/50 border-b border-slate-200 dark:border-slate-800 px-4 px-4 pt-4 pb-3  shadow-sm'>
          {/* Title Section */}
          <div className='mb-4'>
            {showNearbyPanel ? (
              <div className="flex flex-col gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-2 w-fit text-slate-500 hover:text-slate-900"
                  onClick={onCloseNearbyPanel}
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Back to Appointments
                </Button>
                <div>
                  <h1 className='text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2'>
                    Nearby Results
                    <span className="text-sm font-normal text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                      {nearbyLeads.length}
                    </span>
                  </h1>
                  <p className='text-xs text-slate-500 mt-1'>
                    Near {referenceLead?.name || 'Selected Location'}
                  </p>
                </div>
              </div>
            ) : (
              <div className='mb-2'>
                <h1 className='text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mb-3'>
                  {format(targetDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd') ? "Today's Appointments" : "Scheduled Appointments"}
                </h1>

                {/* Date Selector */}
                <div className='flex items-center gap-2 mt-2'>
                  <Button
                    variant='outline'
                    size='icon'
                    className='h-8 w-8 rounded-lg border-slate-200 dark:border-slate-700'
                    onClick={() => onDateChange?.(subDays(targetDate, 1))}
                  >
                    <ChevronLeft className='h-4 w-4' />
                  </Button>

                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant='outline'
                        className='h-8 px-3 flex items-center gap-2 border-slate-200 dark:border-slate-700 font-medium text-xs rounded-lg'
                      >
                        <CalendarIcon className='h-3.5 w-3.5 text-primary' />
                        {format(targetDate, 'MMM dd, yyyy')}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className='w-auto p-0' align='start'>
                      <Calendar
                        mode='single'
                        selected={targetDate}
                        onSelect={(date) => date && onDateChange?.(date)}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>

                  <Button
                    variant='outline'
                    size='icon'
                    className='h-8 w-8 rounded-lg border-slate-200 dark:border-slate-700'
                    onClick={() => onDateChange?.(addDays(targetDate, 1))}
                  >
                    <ChevronRight className='h-4 w-4' />
                  </Button>
                </div>
                <p className='text-xs text-slate-500 dark:text-slate-400 mt-3 font-medium'>
                  Organize your route effectively
                </p>
              </div>
            )}
          </div>

          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="appointments">Appointments</TabsTrigger>
            <TabsTrigger value="saved">Planned Routes</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="appointments" className="flex-1 flex flex-col min-h-0 m-0 data-[state=inactive]:hidden">
          {/* Search Bar - Moved inside tab content */}
          <div className='px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50'>
            <SearchBar
              value={searchQuery}
              onChange={onSearchChange}
              placeholder="Search contacts or addresses..."
            />
          </div>

          {/* Action Buttons */}
          <div className='px-4 py-3 border-b border-slate-100 dark:border-slate-800'>
            <div className='space-y-2'>
              <div className="relative group w-full">
                <Button
                  onClick={async () => {
                    // Trigger optimization first
                    onPlanRoute()

                    // Auto-save logic
                    // We need to wait for the route to be calculated, but onPlanRoute is likely void and triggers a state update.
                    // Ideally, we should receive the optimized route here, but standard pattern suggests we might need a useEffect or a callback.
                    // However, to keep it simple and given the constraints, let's assume onPlanRoute updates 'currentRoute' state.
                    // IMPORTANT: Getting the *newly* calculated route instantly here is tricky if onPlanRoute is async/state-based.
                    // A better approach is to assume the hook or parent handles the "plan and save" or we use a useEffect that watches 'currentRoute'.
                    // BUT, given the "Auto-Save" request, the clean way is to make the "Plan Route" button do both.

                    // Since onPlanRoute comes from useRoutePlanner hook usually, we should probably move this logic THERE
                    // or implement a layout effect.
                    // Attempting to implement "Fire and Forget" style auto-save here might be race-condition prone.
                    // Use a separate helper function if possible or just trigger it.

                    // Let's rely on the fact that if a route is created, we want to save it. 
                    // Actually, modifying `lead-list-panel` to do logic is less ideal than `use-route-planner`.
                    // Let's try to update this component to just call a passed `onPlanAndSave` or similar, 
                    // OR, implement the save call inside the `onPlanRoute` implementation which resides in... `RoutePlannerPage` or `use-route-planner`.

                    // Re-reading implementation plan: 
                    // "Modify onPlanRoute handler (passed from parent or hook) to trigger save logic..."
                    // "Remove separate Save Route UI"

                    // So simply Calling onPlanRoute() is what we do. The logic should be IN onPlanRoute implementation.
                    // But here I'm only modifying the UI component. I need to make sure the prop `onPlanRoute` DOES the saving.
                    // I will trust the plan and assume `onPlanRoute` will be updated in the parent/hook to handle saving.

                    // Wait, I updated `use-route-planner.ts` to EXPOSE `createSavedRoute`, but I didn't change `planRoute` inside it?
                    // Ah, I missed updating the `planRoute` FUNCTION in `use-route-planner.ts`. I only added the import. 
                    // I need to go back and update `use-route-planner.ts` to actually DO the saving.

                    // For now, in THIS component, I just remove the manual save button and dialog.
                    // The button click just calls `onPlanRoute`.
                  }}
                  disabled={selectedLeads.length === 0 || isCalculating || !!locationError || !userLocation}
                  className='w-full h-[38px] py-2 bg-gradient-to-r from-primary via-primary to-primary/90 hover:from-primary/90 hover:via-primary hover:to-primary shadow-md hover:shadow-lg transition-all duration-300 text-sm sm:text-base font-semibold rounded-[6px] border-0 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none'
                  size='lg'
                >
                  {isCalculating ? (
                    <span className='flex items-center gap-2.5'>
                      <span className='h-5 w-5 border-2.5 border-white border-t-transparent rounded-full animate-spin'></span>
                      <span>Calculating route...</span>
                    </span>
                  ) : (
                    <span className='flex items-center justify-center gap-2.5'>
                      <span>Plan Route</span>
                      {selectedLeads.length > 0 && (
                        <span className='px-2.5 py-0.5 bg-white/20 rounded-full text-sm font-bold'>
                          {selectedLeads.length}
                        </span>
                      )}
                    </span>
                  )}
                </Button>
                {/* Error Tooltip */}
                {!!locationError && (
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 bg-destructive text-destructive-foreground text-xs rounded-md shadow-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                    Location access required: {locationError}
                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-destructive"></div>
                  </div>
                )}
              </div>

              {selectedLeads.length === 0 && (
                <div className='flex items-center justify-center gap-2 pt-1'>
                  <div className='h-1 w-1 rounded-full bg-slate-400'></div>
                  <p className='text-xs text-slate-500 dark:text-slate-400 font-medium'>
                    Select leads to generate optimized path
                  </p>
                  <div className='h-1 w-1 rounded-full bg-slate-400'></div>
                </div>
              )}

              {selectedLeads.length > 0 && !isCalculating && (
                <div className='flex items-center justify-center gap-1.5 pt-1'>
                  <div className='h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse'></div>
                  <p className='text-xs text-emerald-600 dark:text-emerald-400 font-medium'>
                    {selectedLeads.length} {selectedLeads.length === 1 ? 'lead' : 'leads'} selected
                  </p>
                </div>
              )}

              {selectedLeads.length > 0 && (
                <Button
                  onClick={onReset}
                  variant='ghost'
                  size='sm'
                  className='w-full text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                >
                  <RotateCcw className='h-4 w-4 mr-1' />
                  Reset
                </Button>
              )}
            </div>
          </div>

          {/* Filters and Sort */}
          {!currentRoute && (
            <div className='border-b border-slate-200 dark:border-slate-800 bg-gradient-to-br from-slate-50/50 to-white dark:from-slate-900 dark:to-slate-800/50 px-4 sm:px-6 py-3 sm:py-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3'>
              {/* Filter Section */}
              <div className='flex items-center gap-2.5 sm:w-1/2'>
                {/* <div className='flex items-center justify-center h-8 w-8 rounded-lg bg-primary/10 dark:bg-primary/20 flex-shrink-0'>
                  <Filter className='h-4 w-4 text-primary' />
                </div> */}
                <div className='relative flex-1'>
                  <select
                    value={timeFilter}
                    onChange={(e) => onTimeFilterChange(e.target.value as 'all' | 'morning' | 'afternoon')}
                    className='w-full appearance-none bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 hover:border-primary/50 dark:hover:border-primary/50 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-lg px-3 py-2 pr-8 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer transition-all duration-200 shadow-sm hover:shadow-md focus:outline-none'
                  >
                    <option value='all'>All Times</option>
                    <option value='morning'>Morning</option>
                    <option value='afternoon'>Afternoon</option>
                  </select>
                  <div className='absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none'>
                    <svg className='h-4 w-4 text-slate-400' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                      <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M19 9l-7 7-7-7' />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Sort Section */}
              <div className='flex items-center gap-2.5 sm:w-1/2'>
                {/* <div className='flex items-center justify-center h-8 w-8 rounded-lg bg-primary/10 dark:bg-primary/20 flex-shrink-0'>
                  <ArrowUpDown className='h-4 w-4 text-primary' />
                </div> */}
                <div className='relative flex-1'>
                  <select
                    value={sortBy}
                    onChange={(e) => onSortChange(e.target.value as 'default' | 'time' | 'name')}
                    className='w-full appearance-none bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 hover:border-primary/50 dark:hover:border-primary/50 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-lg px-3 py-2 pr-8 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer transition-all duration-200 shadow-sm hover:shadow-md focus:outline-none'
                  >
                    <option value='default'>Default</option>
                    <option value='time'>Sort by Time</option>
                    <option value='name'>Sort by Name</option>
                  </select>
                  <div className='absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none'>
                    <svg className='h-4 w-4 text-slate-400' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                      <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M19 9l-7 7-7-7' />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Content - Scrollable */}
          <div className='flex-1 overflow-y-auto route-planner-scrollbar bg-slate-50/30 dark:bg-slate-900/30'>
            <div className='p-3 sm:p-4 lg:p-5 space-y-2 sm:space-y-3 max-h-[calc(100vh-400px)] overflow-y-auto'>
              {/* Combined Route Summary Card */}
              {currentRoute && (
                <RouteSummaryCard
                  route={currentRoute}
                  userLocation={userLocation}
                  leads={leads}
                  aiInsight={aiInsight}
                  onReOptimize={onReOptimize}
                />
              )}

              {/* Lead Cards */}
              {isLoading ? (
                <div className='py-20 flex flex-col items-center justify-center text-slate-400'>
                  <Loader2 className='h-8 w-8 animate-spin mb-3 text-primary/60' />
                  <p className='text-sm font-medium'>Fetching appointments...</p>
                </div>
              ) : displayLeads.length === 0 ? (
                <div className='py-3 flex flex-col items-center justify-center text-center'>
                  <div className='h-16 w-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4'>
                    <CalendarIcon className='h-8 w-8 text-slate-300 dark:text-slate-600' />
                  </div>
                  <h3 className='text-slate-900 dark:text-slate-100 font-semibold mb-1'>No appointments found</h3>
                  <p className='text-sm text-slate-500 dark:text-slate-400 max-w-[200px]'>
                    There are no scheduled appointments for this date.
                  </p>
                </div>
              ) : currentRoute ? (
                // Sortable list when route exists
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext items={displayLeads.map((l: Lead) => l.id)} strategy={verticalListSortingStrategy}>
                    {displayLeads.map((lead: Lead) => (
                      <div
                        key={lead.id}
                        onMouseEnter={() => setHoveredLeadId(lead.id)}
                        onMouseLeave={() => setHoveredLeadId(null)}
                      >
                        <SortableLeadCard
                          lead={lead}
                          isSelected={selectedLeads.includes(lead.id)}
                          routePosition={getRoutePosition(lead.id)}
                          onSelect={() => onLeadSelect(lead.id)}
                          onFindNearby={() => onFindNearby(lead.id)}
                          onCalendarClick={() => setViewAppointmentId(lead.id)}
                          isHovered={hoveredLeadId === lead.id}
                          route={currentRoute}
                          userLocation={userLocation}
                        />
                      </div>
                    ))}
                  </SortableContext>
                </DndContext>
              ) : (
                // Regular list when no route
                displayLeads.map((lead: Lead, index: number) => {
                  // Calculate distance from previous point
                  let distanceFromPrev = 0;
                  const prevLead = index > 0 ? displayLeads[index - 1] : null;

                  if (index === 0 && userLocation && typeof userLocation.lat === 'number') {
                    // Distance from user location to first lead
                    distanceFromPrev = calculateEuclideanDistance(
                      userLocation.lat,
                      userLocation.lng,
                      lead.lat,
                      lead.lng
                    );
                  } else if (prevLead) {
                    // Distance from previous lead to current lead
                    distanceFromPrev = calculateEuclideanDistance(
                      prevLead.lat,
                      prevLead.lng,
                      lead.lat,
                      lead.lng
                    );
                  }

                  return (
                    <div key={lead.id}>
                      {/* Distance Connector */}
                      {(currentRoute) && (
                        <div className="flex flex-col items-center py-1">
                          <div className="h-4 w-0.5 bg-slate-300 dark:bg-slate-700"></div>
                          <div className="py-0.5 px-2 bg-slate-100 dark:bg-slate-800 rounded-full text-[10px] font-medium text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                            {distanceFromPrev.toFixed(1)} km
                          </div>
                          <div className="h-4 w-0.5 bg-slate-300 dark:bg-slate-700"></div>
                        </div>
                      )}

                      <div
                        onMouseEnter={() => setHoveredLeadId(lead.id)}
                        onMouseLeave={() => setHoveredLeadId(null)}
                      >
                        <LeadCard
                          lead={lead}
                          isSelected={selectedLeads.includes(lead.id)}
                          routePosition={getRoutePosition(lead.id)}
                          onSelect={() => onLeadSelect(lead.id)}
                          onFindNearby={() => onFindNearby(lead.id)}
                          onCalendarClick={() => setViewAppointmentId(lead.id)}
                          isHovered={hoveredLeadId === lead.id}
                          route={currentRoute}
                          userLocation={userLocation}
                        />
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="saved" className="flex-1 overflow-y-auto m-0 data-[state=inactive]:hidden">
          <SavedRoutesList onLoadRoute={onLoadRoute || (() => { })} />
        </TabsContent>
      </Tabs>

      <ViewScheduleModal
        open={!!viewAppointmentId}
        onClose={() => setViewAppointmentId(null)}
        appointmentId={viewAppointmentId}
        onReset={onReset}
      />

      <ViewScheduleModal
        open={!!viewAppointmentId}
        onClose={() => setViewAppointmentId(null)}
        appointmentId={viewAppointmentId}
        onReset={onReset}
      />
    </div>
  )
}

