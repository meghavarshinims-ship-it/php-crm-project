import { useState } from 'react'
import { toast } from '@/lib/toast-utils'
import { useTranslation } from 'react-i18next'
import { useSavedRoutes, useDeleteSavedRoute, useUpdateSavedRoute } from '../hooks/use-saved-routes'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Trash2, Route, Calendar, Clock, MapPin, Loader2, Edit2, X } from 'lucide-react'
import { format } from 'date-fns'
import { DatePicker } from '@/components/ui/date-picker'
import { Input } from '@/components/ui/input'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'

interface SavedRoutesListProps {
    onLoadRoute: (routeId: string | number) => void
}

export function SavedRoutesList({ onLoadRoute }: SavedRoutesListProps) {
    const { t, i18n } = useTranslation()
    const [dateFilter, setDateFilter] = useState<Date | undefined>(undefined)
    const [editingRoute, setEditingRoute] = useState<{ id: string | number, name: string } | null>(null)
    const [newName, setNewName] = useState('')

    // Format params for hook
    const params = dateFilter ? { route_date: format(dateFilter, 'yyyy-MM-dd') } : undefined

    const { data: routes, isLoading, error } = useSavedRoutes(params?.route_date, i18n.language)
    const deleteMutation = useDeleteSavedRoute()
    const updateMutation = useUpdateSavedRoute()

    const handleEditClick = (route: any, e: React.MouseEvent) => {
        e.stopPropagation()
        setEditingRoute({ id: route.id, name: route.name })
        setNewName(route.name)
    }

    const handleSaveRename = (e: React.FormEvent) => {
        e.preventDefault()
        if (editingRoute && newName.trim()) {
            const trimmedName = newName.trim()

            // Validation: Check for duplicates (case-insensitive)
            const isDuplicate = routes?.some((r: any) =>
                r.id !== editingRoute.id &&
                r.name.toLowerCase() === trimmedName.toLowerCase()
            )

            if (isDuplicate) {
                toast.error(t('route_planner.duplicate_name_error', 'A route with this name already exists.'), { duration: 3000 })
                return
            }

            updateMutation.mutate({ id: editingRoute.id, name: trimmedName })
            setEditingRoute(null)
        }
    }

    const handleClearDate = () => {
        setDateFilter(undefined)
    }
    const formatLocalizedDate = (dateString: string) => {
        if (!dateString) return t('common.no_date')

        const date = new Date(dateString)
        const monthNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
        const monthKey = monthNames[date.getMonth()]
        const month = t(`month.short.${monthKey}`)
        const day = date.getDate().toString().padStart(2, '0')
        const year = date.getFullYear()

        return `${month} ${day}, ${year}`
    }
    return (
        <div className="space-y-3 p-4">
            {/* Header with Date Filter */}
            <div className="flex items-center gap-2 mb-4">
                <div className="flex-1">
                    <DatePicker
                        value={dateFilter}
                        onChange={setDateFilter}
                        placeholder={t('route_planner.filter_date', 'Filter by date')}
                    />
                </div>
                {dateFilter && (
                    <Button variant="ghost" size="icon" onClick={handleClearDate} title="Clear filter">
                        <X className="h-4 w-4" />
                    </Button>
                )}
            </div>

            {isLoading && (
                <div className="flex items-center justify-center h-48">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
            )}

            {!isLoading && error && (
                <div className="flex items-center justify-center h-48 text-destructive">
                    <p>{t('route_planner.error_loading_routes', 'Failed to load planned routes')}</p>
                </div>
            )}

            {!isLoading && (!routes || routes.length === 0) && (
                <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
                    <Route className="h-12 w-12 mb-4 opacity-50" />
                    <p>{t('route_planner.no_saved_routes', 'No planned routes found')}</p>
                    <p className="text-sm">{t('route_planner.save_route_hint', 'Try clearing filters or plan a new route')}</p>
                </div>
            )}
            <div className='max-h-[calc(100vh-335px)] overflow-y-auto flex flex-col'>
                {!isLoading && routes && routes.length > 0 && routes.map((route: any) => (
                    <Card key={route.id} className="cursor-pointer hover:shadow-md transition-shadow group py-3 mb-4">
                        <CardHeader className="p-4 pb-2">
                            <div className="flex items-start justify-between">
                                <div className="flex-1" onClick={() => onLoadRoute(route.id)}>
                                    <CardTitle className="text-base font-medium flex items-center gap-2">
                                        <Route className="h-4 w-4 text-primary" />
                                        {route.name}
                                    </CardTitle>
                                    <CardDescription className="flex items-center gap-4 mt-1 text-xs">
                                        <span className="flex items-center gap-1">
                                            <Calendar className="h-3 w-3" />
                                            {formatLocalizedDate(route.route_date)}
                                        </span>
                                        {route.stops?.length > 0 && (
                                            <span className="flex items-center gap-1">
                                                <MapPin className="h-3 w-3" />
                                                {route.stops.length} {t('route_planner.stops', 'stops')}
                                            </span>
                                        )}
                                    </CardDescription>
                                </div>

                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:text-primary"
                                        onClick={(e) => handleEditClick(route, e)}
                                    >
                                        <Edit2 className="h-4 w-4" />
                                    </Button>

                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>{t('route_planner.delete_route', 'Delete Route')}</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    {t('route_planner.delete_route_confirm', 'Are you sure you want to delete this route? This action cannot be undone.')}
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>{t('common.cancel', 'Cancel')}</AlertDialogCancel>
                                                <AlertDialogAction
                                                    onClick={() => deleteMutation.mutate(route.id)}
                                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                                >
                                                    {t('common.delete', 'Delete')}
                                                </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="p-4 pt-0" onClick={() => onLoadRoute(route.id)}>
                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                {route.total_distance && (
                                    <span className="flex items-center gap-1">
                                        <MapPin className="h-3 w-3" />
                                        {(route.total_distance / 1000).toFixed(1)} km
                                    </span>
                                )}
                                {route.estimated_time && (
                                    <span className="flex items-center gap-1">
                                        <Clock className="h-3 w-3" />
                                        {Math.round(route.estimated_time / 60)} min
                                    </span>
                                )}
                                {route.creator && (
                                    <span className="text-xs">
                                        by {route.creator.first_name} {route.creator.last_name}
                                    </span>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
            <Dialog open={!!editingRoute} onOpenChange={(open) => !open && setEditingRoute(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t('route_planner.rename_route', 'Rename Route')}</DialogTitle>
                        <DialogDescription>
                            {t('route_planner.rename_route_desc', 'Enter a new name for this route.')}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSaveRename}>
                        <div className="pb-4">
                            <Label htmlFor="name" className="text-left pb-2 block">
                                {t('common.name', 'Name')}
                            </Label>
                            <Input
                                id="name"
                                value={newName}
                                onChange={(e) => setNewName(e.target.value)}
                                className="col-span-3"
                                autoFocus
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setEditingRoute(null)}>
                                {t('common.cancel', 'Cancel')}
                            </Button>
                            <Button type="submit" disabled={updateMutation.isPending}>
                                {updateMutation.isPending && (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                )}
                                {updateMutation.isPending
                                    ? t('common.saving', 'Saving...')
                                    : t('common.save', 'Save')}
                            </Button>

                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    )
}
