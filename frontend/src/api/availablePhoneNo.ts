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

export const getAvailableNumbersByState = async (country_id: any, state_id: any) => {
  try {
    const response = await axios.get("/get-available-number", {
      params: { 
        country_id: country_id || "",
        region: state_id || ""
      },
    });

    console.log("State wise listed:", response)
    return response.data?.data || [];
  } catch (error) {
    console.error("Error fetching available numbers by state", error);
    throw error;
  }
};

//export async function getAvailableNumbers(query: string): Promise<AvailableNumber[]> {
export const getOrganisationNumbers = async () => {
  try {
    const response = await axios.get("/get-all-phone-number");
    const rawData = response.data?.data || {};
   
    // Convert object into array for easier mapping in React
    if(response.data.code==400){
      return [{
        id:'', // normalize
        flagUrl: '',
        friendly_name: '',
        country: '',
        name: '',
        sms: '',
        mms: '',
        phoneNumber: '',
        voice: '',
        status: '',
        enabledApps: [],
        code: 400
      }];
    }
    const formattedData = Object.entries(rawData).map(([number, info]:any) => ({
      id: number.startsWith('+') ? number : `+${number}`, // normalize
      flagUrl: `https://flagcdn.com/w40/${info.country_code.toLowerCase()}.png`,
      friendly_name: info.friendly_name.startsWith('+') ? info.friendly_name : `+${info.friendly_name}`,
      country: info.country,
      name: info.friendlyName,
      sms: info.sms,
      mms: info.mms,
      phoneNumber: info.phone_no,
      voice: info.voice,
      status: 'Active',
      enabledApps: info?.enabled_apps || [],
      code: 200
      //code: 
    }));
    return formattedData;
  } catch (error) {
    console.error("Error fetching phone numbers", error);
    throw error;
  }
}
export const purchasePhoneNumber = async (phone_no: any) => {
  try {
    const response = await axios.post("/store-additional-number", {
      params: { phone_no: phone_no || "" },
    });

    return response?.data || [];
  } catch (error) {
    console.error("Error fetching available numbers", error);
    throw error;
  }

  
}

export const deletePhoneNumber = async (phone_no: any) => {
  try {
    const response = await axios.delete("/delete-selected-phone", {
      params: { phone_no: phone_no || "" },
    });

    return response?.data || [];
  } catch (error) {
    console.error("Error fetching available numbers", error);
    throw error;
  }
}
