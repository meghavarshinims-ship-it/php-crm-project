import axios from "axios";

export const googleProvider = async () => {
  const { data } = await axios.get(`/workspace/connect/google`);
  console.log("data======",data)
  return data; // <= MUST return { url: "google-oauth-url" }
};


export const microsoftProvider = async () => {
  const { data } = await axios.get(`/workspace/connect/microsoft`);
  console.log("data======",data)
  return data;
};










