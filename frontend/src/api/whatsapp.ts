import axios from 'axios';

export interface WhatsAppCredentials {
    access_token: string;
    facebook_user_id: string;
    app_id: string;
    app_secret: string;
    business_account_id: string;
    verified_name: string;
    quality_rating: string;
    webhook_verify_token: string;
    status: string;
    token_expires_at: string;
    token_expires_in: string;
    last_token_refresh: string;
}

export interface WhatsAppStatus {
    connected: boolean;
    credentials?: WhatsAppCredentials;
}

export interface SaveCredentialsPayload {
    access_token: string;
    user_id: string;
}

// Get WhatsApp integration status
export const getWhatsAppStatus = async (): Promise<WhatsAppStatus> => {
    const { data } = await axios.get<{ data: WhatsAppStatus }>(`/integrations/whatsapp/status`);
    return data.data;
};

// Save WhatsApp credentials
export const saveWhatsAppCredentials = async (payload: SaveCredentialsPayload) => {
    const { data } = await axios.post(`/integrations/whatsapp/save-credentials`, payload);
    return data.data;
};

// Disconnect WhatsApp integration
export const disconnectWhatsApp = async () => {
    const { data } = await axios.delete(`/integrations/whatsapp/disconnect`);
    return data.data;
};