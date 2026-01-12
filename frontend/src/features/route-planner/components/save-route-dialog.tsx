import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { format } from 'date-fns'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Save } from 'lucide-react'
import { useCreateSavedRoute } from '../hooks/use-saved-routes'
import { Lead, RoutePlan } from '../types'

interface SaveRouteDialogProps {
    open: boolean
    onClose: () => void
    route: RoutePlan
    leads: Lead[]
    targetDate: Date
}

export function SaveRouteDialog({ open, onClose, route, leads, targetDate }: SaveRouteDialogProps) {
    const { t } = useTranslation()
    const [routeName, setRouteName] = useState('')
    const createMutation = useCreateSavedRoute()

    const handleSave = async () => {
        if (!routeName.trim()) return

        // Prepare stops
        const stops = route.order.map((id, index) => {
            const lead = leads.find((l) => l.id === id)
            return {
                appointment_id: lead?.id,
                contact_id: lead?.contactId,
                stop_order: index,
                latitude: lead?.lat || 0,
                longitude: lead?.lng || 0,
                meta: {
                    name: lead?.name,
                    address: lead?.address,
                }
            }
        })

        await createMutation.mutateAsync({
            name: routeName,
            route_date: format(targetDate, 'yyyy-MM-dd'),
            total_distance: route.totalDistance,
            estimated_time: route.estimatedTime,
            stops: stops as any
        })

        setRouteName('')
        onClose()
    }

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className='sm:max-w-[425px] bg-white dark:bg-slate-900'>
                <DialogHeader>
                    <DialogTitle>{t('route_planner.save_route_dialog_title')}</DialogTitle>
                    <DialogDescription>
                        {t('route_planner.save_route_dialog_desc')}
                    </DialogDescription>
                </DialogHeader>
                <div className='grid gap-4 py-4'>
                    <div className='grid gap-2'>
                        <Label htmlFor='name'>{t('route_planner.route_name')}</Label>
                        <Input
                            id='name'
                            value={routeName}
                            onChange={(e) => setRouteName(e.target.value)}
                            placeholder={t('route_planner.route_name_placeholder')}
                            className='col-span-3'
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant='outline' onClick={onClose}>
                        {t('common.cancel')}
                    </Button>
                    <Button
                        onClick={handleSave}
                        disabled={!routeName.trim() || createMutation.isPending}
                        className='gap-2'
                    >
                        {createMutation.isPending ? (
                            <span className='h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin'></span>
                        ) : (
                            <Save className='h-4 w-4' />
                        )}
                        {t('common.save')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
