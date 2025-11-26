import axios from "axios";

export async function getStatesByCountry(countryId: string | number) {
  const res = await axios.get(`/states/${countryId}`);
  return res.data?.data || [];
}
