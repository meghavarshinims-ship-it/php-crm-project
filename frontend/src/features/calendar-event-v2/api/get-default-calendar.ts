import axios from "axios";

export async function getEmployeeDefaultCalendar(employeeId: string | number) {
    const response = await axios.get(`/employees/${employeeId}/default-calendar`);
    return response.data;
}
