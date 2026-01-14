// src/api/get-appointment.ts
import axios from "axios"

export const getAppointmentById = async (id: string) => {
    const { data } = await axios.get(`/calendar-appointment/${id}/details`)
    return data
}
