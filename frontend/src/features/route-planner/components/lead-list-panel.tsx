import { Lead, RoutePlan, UserLocation } from '../types'
import { SearchBar } from './search-bar'
import { LeadCard } from './lead-card'
import { Button } from '@/components/ui/button'
import { RouteSummaryCard } from './route-summary-card'
import { RotateCcw, Filter, ArrowUpDown } from 'lucide-react'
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
  userLocation: UserLocation
  timeFilter: 'all' | 'morning' | 'afternoon'
  sortBy: 'default' | 'time' | 'name'
  onTimeFilterChange: (filter: 'all' | 'morning' | 'afternoon') => void
  onSortChange: (sort: 'default' | 'time' | 'name') => void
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
  userLocation: UserLocation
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
}: LeadListPanelProps) {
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
      const [hours] = lead.timeAvailability.start.split(':').map(Number)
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
  const displayLeads = currentRoute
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
      {/* Header */}
      <div className='bg-gradient-to-br from-slate-50 via-white to-slate-50/50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/50 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-4 sm:py-6 shadow-sm'>
        {/* Title Section */}
        <div className='mb-4 sm:mb-5'>
          <div className='mb-2'>
            <h1 className='text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight'>
              Today's Appointments
            </h1>
            <p className='text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium'>
              Organize your route effectively
            </p>
          </div>
        </div>

        {/* Search Bar */}
        <div className='mb-4 sm:mb-5'>
          <SearchBar value={searchQuery} onChange={onSearchChange} />
        </div>

        {/* Plan Route Button */}
        <div className='space-y-2'>
          <Button
            onClick={onPlanRoute}
            disabled={selectedLeads.length === 0 || isCalculating}
            className='w-full h-11 sm:h-12 bg-gradient-to-r from-primary via-primary to-primary/90 hover:from-primary/90 hover:via-primary hover:to-primary shadow-md hover:shadow-lg transition-all duration-300 text-sm sm:text-base font-semibold rounded-xl border-0'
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

          {/* Reset Button - Shows only when leads are selected */}
          {selectedLeads.length > 0 && (
            <Button
              onClick={onReset}
              variant='ghost'
              size='sm'
              className='w-full mt-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            >
              <RotateCcw className='h-4 w-4 mr-2' />
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Filters and Sort - Show when no route */}
      {!currentRoute && (
        <div className='border-b border-slate-200 dark:border-slate-800 bg-gradient-to-br from-slate-50/50 to-white dark:from-slate-900 dark:to-slate-800/50 px-4 sm:px-6 py-3 sm:py-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3'>
          {/* Filter Section */}
          <div className='flex items-center gap-2.5 flex-1 sm:flex-initial'>
            <div className='flex items-center justify-center h-8 w-8 rounded-lg bg-primary/10 dark:bg-primary/20 flex-shrink-0'>
              <Filter className='h-4 w-4 text-primary' />
            </div>
            <div className='relative flex-1 sm:flex-initial sm:min-w-[140px]'>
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
          <div className='flex items-center gap-2.5'>
            <div className='flex items-center justify-center h-8 w-8 rounded-lg bg-primary/10 dark:bg-primary/20 flex-shrink-0'>
              <ArrowUpDown className='h-4 w-4 text-primary' />
            </div>
            <div className='relative flex-1 sm:flex-initial sm:min-w-[160px]'>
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
        <div className='p-3 sm:p-4 lg:p-5 space-y-2 sm:space-y-3'>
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
          {displayLeads.length === 0 ? (
            <div className='py-8 text-center text-sm text-muted-foreground'>
              No leads found
            </div>
          ) : currentRoute ? (
            // Sortable list when route exists
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext items={displayLeads.map((l) => l.id)} strategy={verticalListSortingStrategy}>
                {displayLeads.map((lead) => (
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
                      onCalendarClick={() => {}}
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
            displayLeads.map((lead) => (
              <div
                key={lead.id}
                onMouseEnter={() => setHoveredLeadId(lead.id)}
                onMouseLeave={() => setHoveredLeadId(null)}
              >
                <LeadCard
                  lead={lead}
                  isSelected={selectedLeads.includes(lead.id)}
                  routePosition={getRoutePosition(lead.id)}
                  onSelect={() => onLeadSelect(lead.id)}
                  onFindNearby={() => onFindNearby(lead.id)}
                  onCalendarClick={() => {}}
                  isHovered={hoveredLeadId === lead.id}
                  route={currentRoute}
                  userLocation={userLocation}
                />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

