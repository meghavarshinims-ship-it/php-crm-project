import axios from 'axios'

export const getTwilioToken = async () => {
    const { data } = await axios.get(`/twilio/token`)
    return data.token
}

export const getTwilioDetails = async () => {
    const { data } = await axios.get(`/twilio-details`)
    return data.data
}

export const createTwilioDetails = async (body: any) => {
    const { data } = await axios.post(`/twilio-details`, body)
    return data
}

export const deleteTwilioDetails = async () => {
    const { data } = await axios.delete(`/twilio-details`)
    return data
}