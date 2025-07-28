import axios from 'axios'
import { Contact } from '@/types/contact'

const API_URL = 'http://localhost/crm/backend/public/api/v1'

export const getContacts = async (): Promise<Contact[]> => {
  const { data } = await axios.get<{ data: Contact[] }>(`${API_URL}/contacts`)
  return data.data
}

export const createContact = async (formData: FormData): Promise<Contact> => {
  const { data } = await axios.post<{ data: Contact }>(`${API_URL}/contacts`, formData)
  return data.data
}
// export const createContact = async (formData: FormData): Promise<Contact> => {
//   // const { data } = await axios.post<{ data: Contact }>(`${API_URL}/contacts`, formData)
//   const resData = await fetch(`${API_URL}/contacts`, {method: 'POST', body: formData, cache: 'no-store',
//   })
//   const data = await resData.json()
//   return data
// }

export const getCountries = async () => {
  const { data } = await axios.get(`${API_URL}/countries`);
  return data.data;
};

export const getStatesByCountry = async (countryId: number) => {
  const { data } = await axios.get(`${API_URL}/states/${countryId}`);
  return data.data;
};

export const getCitiesByState = async (stateId: number) => {
  const { data } = await axios.get(`${API_URL}/cities/${stateId}`);
  return data.data;
};

export const getPriceRanges = async () => {
  const { data } = await axios.get(`${API_URL}/price-ranges`);
  return data.data; 
};

export const getCommunities = async () => {
  const { data } = await axios.get(`${API_URL}/communities`)
  return data.data
}

export const getRegions = async () => {
  const { data } = await axios.get(`${API_URL}/regions`)
  return data.data
}

export const getTags = async () => {
  const { data } = await axios.get(`${API_URL}/tags`)
  return data.data
}

export const getHomeDesigns = async () => {
  const { data } = await axios.get(`${API_URL}/home-designs`)
  return data.data
}

export const getRealtors = async () => {
  const { data } = await axios.get(`${API_URL}/realtors`)
  return data.data
}

export const getRelationships = async () => {
  const { data } = await axios.get(`${API_URL}/relationships`);
  return data.data;
};