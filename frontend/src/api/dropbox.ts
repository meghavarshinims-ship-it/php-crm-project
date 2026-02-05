import axios from 'axios'

export const getDropboxStatus = async (params = {}) => {
    const { data } = await axios.get('/dropbox-integration', { params })
    return data
}

export const disconnectDropbox = async () => {
    const { data } = await axios.post('/drive-disconnect', { provider: 'DROPBOX' })
    return data
}
