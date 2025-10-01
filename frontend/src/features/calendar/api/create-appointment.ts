import axios from 'axios'

export const createAppointment = async (payload: any) => {
    const { data } = await axios.post(`/calendar-appointment/book`, payload)

    return data
}