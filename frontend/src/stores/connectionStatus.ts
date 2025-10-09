import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ConnectionStatusStore {
    whatsAppConnectionStatus: boolean
    twilioConnectionStatus: boolean
    twilioConfig: any
    setTwilioConfig: (config: any) => void
    setTwilioConnectionStatus: (status: boolean) => void
    setWhatsAppConnectionStatus: (status: boolean) => void
}

export const useConnectionStatusStore = create<ConnectionStatusStore>()(
    persist(
        (set) => ({
            whatsAppConnectionStatus: false,
            twilioConnectionStatus: false,
            twilioConfig: {},
            setTwilioConfig: (config: any) => set({ twilioConfig: config }),
            setTwilioConnectionStatus: (status: boolean) =>
                set({ twilioConnectionStatus: status }),
            setWhatsAppConnectionStatus: (status: boolean) =>
                set({ whatsAppConnectionStatus: status }),
        }),
        {
            name: 'connectionStatus',
        }
    )
)