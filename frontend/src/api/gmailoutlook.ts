import axios from 'axios';

export interface EmailCredentials {
    access_token: string;
    refresh_token: string;
    expires_in: number;
}

export interface EmailStatus {
    gmail: {
        connected: boolean;
        email: string | null;
        connected_at: string | null;
        expires_at?: string | null; 
    };
    outlook: {
        connected: boolean;
        email: string | null;
        connected_at: string | null;
        expires_at?: string | null; 
    };
}

// Get email integration status
export const getEmailIntegrationStatus = async (): Promise<EmailStatus> => {
    const { data } = await axios.get<{ data: EmailStatus }>(`/email/integration-status`);
    return data.data;
};

// Save Gmail credentials
export const saveGmailCredentials = async (payload: EmailCredentials) => {
    const { data } = await axios.post(`/email/login-gmail`, payload);
    return data.data;
};

// Disconnect Gmail integration
export const disconnectGmail = async () => {
    const { data } = await axios.post(`/email/disconnect-gmail`);
    return data.data;
};

// Save Outlook credentials
export const saveOutlookCredentials = async (payload: EmailCredentials) => {
    const { data } = await axios.post(`/email/login-outlook`, payload);
    return data.data;
};

// Disconnect Outlook integration
export const disconnectOutlook = async () => {
    const { data } = await axios.post(`/email/disconnect-outlook`);
    return data.data;
};