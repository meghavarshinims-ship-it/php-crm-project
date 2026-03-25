import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  listSavedRoutes, 
  getSavedRoute, 
  createSavedRoute, 
  updateSavedRoute,
  deleteSavedRoute,
} from '../api/saved-routes'
import { toast } from '@/lib/toast-utils'
import { useTranslation } from 'react-i18next'


export const useSavedRoutes = (route_date?: string, lang?: string) => {
  return useQuery({
    queryKey: ['saved-routes', route_date, lang],
    queryFn: () => listSavedRoutes({ route_date, lang }),
  })
}

export const useSavedRoute = (id: string | number | null) => {
  return useQuery({
    queryKey: ['saved-route', id],
    queryFn: () => getSavedRoute(id!),
    enabled: !!id,
  })
}

export const useCreateSavedRoute = () => {
  const queryClient = useQueryClient()
  const { t } = useTranslation()

  return useMutation({
    mutationFn: createSavedRoute,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-routes'] })
      toast.success(t('route_planner.route_saved_successfully'), { duration: 3000 })
    },
    onError: (error: any) => {
      console.error('Failed to save route:', error)
      toast.error(t('route_planner.failed_to_save_route'), { duration: 3000 })
    }
  })
}

export const useUpdateSavedRoute = () => {
  const queryClient = useQueryClient()
  const { t } = useTranslation()

  return useMutation({
    mutationFn: ({ id, name }: { id: string | number, name: string }) => updateSavedRoute(id, { name }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-routes'] })
      toast.success(t('route_planner.route_renamed_successfully'), { duration: 3000 })
    },
    onError: (error: any) => {
      console.error('Failed to update route:', error)
      toast.error(t('route_planner.failed_to_rename_route'), { duration: 3000 })
    }
  })
}

export const useDeleteSavedRoute = () => {
  const queryClient = useQueryClient()
  const { t } = useTranslation()

  return useMutation({
    mutationFn: deleteSavedRoute,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-routes'] })
      toast.success(t('route_planner.route_deleted_successfully'), { duration: 3000 })
    },
    onError: (error: any) => {
      console.error('Failed to delete route:', error)
      toast.error(t('route_planner.failed_to_delete_route'), { duration: 3000 })
    }
  })
}
