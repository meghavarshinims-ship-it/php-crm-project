import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ConnectionStatusStore {
    whatsAppConnectionStatus: boolean
    twilioConnectionStatus: boolean
    twilioConfig: any
    whatsAppConfig: any
    openAIConnectionStatus: boolean
    geminiConnectionStatus: boolean
    setOpenAIConnectionStatus: (status: boolean) => void
    setGeminiConnectionStatus: (status: boolean) => void
    setWhatsAppConfig: (config: any) => void
    setTwilioConfig: (config: any) => void
    setTwilioConnectionStatus: (status: boolean) => void
    setWhatsAppConnectionStatus: (status: boolean) => void

    sendGridConnectionStatus: boolean
    setSendGridConnectionStatus: (status: boolean) => void

    shopifyConnectionStatus: boolean
    shopifyConfig: any
    setShopifyConnectionStatus: (status: boolean) => void
    setShopifyConfig: (config: any) => void
}

export const useConnectionStatusStore = create<ConnectionStatusStore>()(
    persist(
        (set) => ({
            whatsAppConnectionStatus: false,
            twilioConnectionStatus: false,
            twilioConfig: {},
            whatsAppConfig: {},
            openAIConnectionStatus: false,
            geminiConnectionStatus: false,
            setOpenAIConnectionStatus: (status: boolean) =>
                set({ openAIConnectionStatus: status }),
            setGeminiConnectionStatus: (status: boolean) =>
                set({ geminiConnectionStatus: status }),
            setWhatsAppConfig: (config: any) => set({ whatsAppConfig: config }),
            setTwilioConfig: (config: any) => set({ twilioConfig: config }),
            setTwilioConnectionStatus: (status: boolean) =>
                set({ twilioConnectionStatus: status }),
            setWhatsAppConnectionStatus: (status: boolean) =>
                set({ whatsAppConnectionStatus: status }),

            sendGridConnectionStatus: false,
            setSendGridConnectionStatus: (status: boolean) =>
                set({ sendGridConnectionStatus: status }),

            shopifyConnectionStatus: false,
            shopifyConfig: {},
            setShopifyConnectionStatus: (status: boolean) => set({ shopifyConnectionStatus: status }),
            setShopifyConfig: (config: any) => set({ shopifyConfig: config }),

        }),
        {
            name: 'connectionStatus',
        }
    )
)