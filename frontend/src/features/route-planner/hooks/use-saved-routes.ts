import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  listSavedRoutes, 
  getSavedRoute, 
  createSavedRoute, 
  updateSavedRoute,
  deleteSavedRoute,
  SaveRoutePayload 
} from '../api/saved-routes'
import { toast } from '@/lib/toast-utils'

export const useSavedRoutes = (params?: { route_date?: string }) => {
  return useQuery({
    queryKey: ['saved-routes', params],
    queryFn: () => listSavedRoutes(params),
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
  
  return useMutation({
    mutationFn: createSavedRoute,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-routes'] })
      toast.success('Route saved successfully')
    },
    onError: (error: any) => {
      console.error('Failed to save route:', error)
      toast.error('Failed to save route')
    }
  })
}

export const useUpdateSavedRoute = () => {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: ({ id, name }: { id: string | number, name: string }) => updateSavedRoute(id, { name }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-routes'] })
      toast.success('Route renamed successfully')
    },
    onError: (error: any) => {
      console.error('Failed to update route:', error)
      toast.error('Failed to update route')
    }
  })
}

export const useDeleteSavedRoute = () => {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: deleteSavedRoute,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-routes'] })
      toast.success('Route deleted successfully')
    },
    onError: (error: any) => {
      console.error('Failed to delete route:', error)
      toast.error('Failed to delete route')
    }
  })
}
