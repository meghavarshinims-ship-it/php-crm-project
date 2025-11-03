import axios from "axios";

export interface AvailableNumber {
  phoneNumber: string;
  isoCountry: string;
  price: number;
  mms: boolean;
  sms: boolean;
  voice: boolean;
}

//export async function getAvailableNumbers(query: string): Promise<AvailableNumber[]> {
export const getAvailableNumbers = async (id: any) => {
  try {
    const response = await axios.get("/get-available-number", {
      params: { country_id: id || "" },
    });

    return response.data?.data || [];
  } catch (error) {
    console.error("Error fetching available numbers", error);
    throw error;
  }
}
