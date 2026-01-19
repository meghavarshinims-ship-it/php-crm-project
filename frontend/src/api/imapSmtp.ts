import axios from "axios"

export interface EmailSettingsPayload {
    provider: "custom" | "imap_smtp"
    mail_mailer: string
    mail_host: string
    mail_port: string
    mail_username: string
    mail_password: string
    mail_encryption: string
    mail_from_address: string
    mail_from_name: string
    imap_host: string
    imap_port: string
    imap_username: string
    imap_password: string
    imap_encryption: string
    use_same_login: boolean
    status?: "active" | "inactive"
    // Frontend specific
    mail_from_name_first?: string
    mail_from_name_last?: string
    email?: string
    smtp_encryption?: boolean
    id?: number
}

export const getEmailSettings = async () => {
    const { data } = await axios.get('/imap-smtp/all')
    return data
}

export const saveEmailSettings = async (body: EmailSettingsPayload) => {
    const { data } = await axios.post('/imap-smtp/save', body)
    return data
}

export const updateEmailSettings = async (id: number, body: EmailSettingsPayload) => {
    const { data } = await axios.put(`/imap-smtp/update/${id}`, body)
    return data
}

export const deleteEmailSettings = async (id: number) => {
    const { data } = await axios.delete(`/imap-smtp/delete/${id}`)
    return data
}

export const testEmailConnection = async (payload: EmailSettingsPayload | { id: number }) => {
    const { data } = await axios.post('/imap-smtp/test-connection', payload)
    return data
}
