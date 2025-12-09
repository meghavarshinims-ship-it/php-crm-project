import axios from "axios";

export const googleProvider = async () => {
  const { data } = await axios.get(`/workspace/connect/google`);
  return data?.data;
};

export const microsoftProvider = async () => {
  const { data } = await axios.get(`/workspace/connect/microsoft`);
  return data?.data;
};










