import axios from 'axios'


export const getAllsequence = async () => {
  const { data } = await axios.get(`/email-sequences/all`);
  return data.data;
};