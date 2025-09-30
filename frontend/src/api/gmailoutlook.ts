import axios from 'axios';

export interface EmailCredentials {
    access_token: string;
    refresh_token: string;
    expires_in: number;
}

export interface GmailAuthUrlResponse {
    url: string;
    employee_id: number;
    employee_name: string;
}

export interface GmailStatusResponse {
    employee_id: number;
    employee_name: string;
    gmail: {
        connected: boolean;
        email: string | null;
        connected_at: string | null;
        expires_at?: string | null;
        webhook_status?: string;
    };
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

// Get Gmail OAuth URL for employee
export const getGmailAuthUrl = async (employeeId?: number): Promise<GmailAuthUrlResponse> => {
    const params = employeeId ? { employee_id: employeeId } : {};
    const { data } = await axios.get<{ data: GmailAuthUrlResponse }>(`gmail/auth-url`, { params });
    return data.data;
};

// Get Gmail status for employee
export const getGmailStatus = async (employeeId?: number): Promise<GmailStatusResponse> => {
    const params = employeeId ? { employee_id: employeeId } : {};
    const { data } = await axios.get<{ data: GmailStatusResponse }>(`gmail/status`, { params });
    return data.data;
};

// Get email integration status (keep for backwards compatibility)
export const getEmailIntegrationStatus = async (): Promise<EmailStatus> => {
    try {
        // Try new Gmail status API first
        const gmailStatus = await getGmailStatus();
        
        return {
            gmail: gmailStatus.gmail,
            outlook: {
                connected: false,
                email: null,
                connected_at: null,
                expires_at: null
            }
        };
    } catch (error) {
        // Fallback to old API if needed
        const { data } = await axios.get<{ data: EmailStatus }>(`/email/integration-status`);
        return data.data;
    }
};

// Disconnect Gmail integration
export const disconnectGmail = async (employeeId?: number) => {
    const params = employeeId ? { employee_id: employeeId } : {};
    const { data } = await axios.post(`/gmail/disconnect`, params);
    return data.data;
};

// Keep old methods for backwards compatibility
export const saveGmailCredentials = async (payload: EmailCredentials) => {
    const { data } = await axios.post(`/email/login-gmail`, payload);
    return data.data;
};



// ===================== Outlook =====================

export interface OutlookCredentials {
    access_token: string;
    refresh_token: string;
    expires_in: number;
}

export interface OutlookAuthUrlResponse {
    url: string;
    employee_id: number;
    employee_name: string;
}

export interface OutlookStatusResponse {
    employee_id: number;
    employee_name: string;
    outlook: {
        connected: boolean;
        email: string | null;
        connected_at: string | null;
        expires_at?: string | null;
        webhook_status?: string;
    };
}

// Get Outlook OAuth URL
export const getOutlookAuthUrl = async (employeeId?: number): Promise<OutlookAuthUrlResponse> => {
    const params = employeeId ? { employee_id: employeeId } : {};
    const response = await axios.get(`outlook/auth-url`, { params });
    return response.data.data ?? response.data;
};

// Get Outlook status
export const getOutlookStatus = async (employeeId?: number): Promise<OutlookStatusResponse> => {
    const params = employeeId ? { employee_id: employeeId } : {};
    const response = await axios.get(`outlook/integration`, { params });
    return response.data.data ?? response.data;
};

// Disconnect Outlook
export const disconnectOutlook = async (employeeId?: number) => {
    const params = employeeId ? { employee_id: employeeId } : {};
    const response = await axios.post(`/outlook/disconnect`, params);
    return response.data.data ?? response.data;
};
