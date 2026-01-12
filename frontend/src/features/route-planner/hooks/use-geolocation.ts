import { useState, useEffect, useRef } from 'react'
import { UserLocation } from '../types'
import { toast } from '@/lib/toast-utils'
import { useTranslation } from 'react-i18next'
// import { USER_LOCATION as DEFAULT_LOCATION } from '../constants'

interface GeolocationState {
  location: UserLocation | null
  error: string | null
  isLoading: boolean
  isWatchActive: boolean
}

export function useGeolocation() {
  const [state, setState] = useState<GeolocationState>({
    location: null,
    error: null,
    isLoading: true,
    isWatchActive: false,
  })

  const watchIdRef = useRef<number | null>(null)
  const lastUpdateRef = useRef<number>(0)
  const { t } = useTranslation()

  useEffect(() => {
    if (!navigator.geolocation) {
      setState(prev => ({
        ...prev,
        error: 'Geolocation is not supported by your browser',
        isLoading: false
      }))
      return
    }

    const handleSuccess = (position: GeolocationPosition) => {
      const now = Date.now()
      // Throttle updates to max once per second
      if (now - lastUpdateRef.current < 1000) return
      
      lastUpdateRef.current = now
      
      setState({
        location: {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        },
        error: null,
        isLoading: false,
        isWatchActive: true,
      })
    }

    const handleError = (error: GeolocationPositionError) => {
      let errorMessage = 'Unknown error'
      switch (error.code) {
        case error.PERMISSION_DENIED:
          errorMessage = t('route_planner.location_permission_denied')
          break
        case error.POSITION_UNAVAILABLE:
          errorMessage = t('route_planner.location_information_is_unavailable')
          break
        case error.TIMEOUT:
          errorMessage = t('route_planner.location_request_timed_out')
          break
      }

      // Only show toast once for permission denied
      if (error.code === error.PERMISSION_DENIED) {
        toast.warning(errorMessage)
      } else {
        // For other errors, we might want to retry or just log
        console.warn('Geolocation error:', errorMessage)
      }

      setState(prev => ({
        ...prev,
        error: errorMessage,
        isLoading: false,
        isWatchActive: false,
        location: null // No fallback
      }))
    }

    const options: PositionOptions = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 5000,
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      handleSuccess,
      handleError,
      options
    )

    // Set a timeout to stop loading if we don't get a response quickly
    const loadTimeout = setTimeout(() => {
        setState(prev => {
            if (prev.isLoading) {
                return { ...prev, isLoading: false }
            }
            return prev
        })
    }, 5000)

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current)
      }
      clearTimeout(loadTimeout)
    }
  }, [])

  return state
}
