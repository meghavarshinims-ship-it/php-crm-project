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

export interface WhatsAppWabaAccount {
    id?: number;
    waba_id: string;
    business_id: string;
    business_name: string;
    waba_name: string;
    verification_status: string;
    ownership_type: string;
    phone_count: number;
    currency: string;
    timezone_id: string;
    is_selected?: boolean;
    phone_numbers: Array<{
        verified_name: string;
        code_verification_status: string;
        display_phone_number: string;
        quality_rating: string;
        platform_type: string;
        throughput: {
            level: string;
        };
        webhook_configuration: {
            application: string;
        };
        id: string;
    }>;
    facebook_data: {
        id: string;
        name: string;
        timezone_id: string;
        message_template_namespace: string;
        ownership_type: string;
        business_info: {
            id: string;
            name: string;
            verification_status: string;
        };
    };
    created_at?: string;
    updated_at?: string;
    is_recommended?: boolean;
}

// Get WhatsApp integration status
export const getWhatsAppStatus = async (): Promise<WhatsAppStatus> => {
    const { data } = await axios.get<{ data: WhatsAppStatus }>(`/integrations/whatsapp/status`);
    return data.data;
};

// Save WhatsApp credentials (legacy - kept for backward compatibility)
export const saveWhatsAppCredentials = async (payload: SaveCredentialsPayload) => {
    const { data } = await axios.post(`/integrations/whatsapp/save-credentials`, payload);
    return data.data;
};

// Disconnect WhatsApp integration
export const disconnectWhatsApp = async () => {
    const { data } = await axios.delete(`/integrations/whatsapp/disconnect`);
    return data.data;
};

// ✅ Get available WABA accounts
export const getAvailableWabaAccounts = async (payload: {
    access_token: string;
    user_id: string;
}): Promise<{
    code: number; // ✅ Changed from 'success: boolean' to 'code: number'
    message: string;
    data: {
        waba_accounts: WhatsAppWabaAccount[];
        total_count: number;
    };
}> => {
    const response = await axios.post('/integrations/whatsapp/get-available-waba-accounts', payload)
    return response.data
}

// ✅ Select WABA account
export const selectWabaAccount = async (payload: {
    waba_id: string;
    waba_name: string; 
    access_token: string;
    user_id: string;
}): Promise<{
    code: number;
    message: string;
    data: {
        selected_waba: WhatsAppWabaAccount;
        credentials: any;
        phone_numbers: any;
        webhook: any;
    };
}> => {
    const response = await axios.post('/integrations/whatsapp/select-waba-account', payload)
    return response.data
}

// ✅ Get stored WABA accounts
export const getStoredWabaAccounts = async (): Promise<{
    success: boolean;
    message: string;
    data: {
        selected_waba: WhatsAppWabaAccount | null;
    };
}> => {
    const response = await axios.get('/integrations/whatsapp/stored-waba-accounts')
    return response.data
}

// ✅ Fetch templates from WhatsApp
export const fetchTemplatesFromWhatsApp = async (): Promise<any> => {
    const response = await axios.post('/integrations/whatsapp/fetch-templates-from-whatsapp')
    return response.data
}