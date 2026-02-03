import axios from 'axios'

export const getGoogleDriveStatus = async (params = {}) => {
    const { data } = await axios.get('/google-drive-integration', { params })
    return data
}

export const disconnectGoogleDrive = async () => {
    const { data } = await axios.post('/drive-disconnect', { provider: 'GOOGLE_DRIVE' })
    return data
}

