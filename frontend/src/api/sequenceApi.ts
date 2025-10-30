import axios from 'axios'


export const getAllsequence = async () => {
  const { data } = await axios.get(`/email-sequences/all`);
  return data;
};



export const sendSequence = async (payload: any) => {
  const { data } = await axios.post("email-sequences", payload, {
    headers: {
      "Content-Type": "application/json",
    },
  });
  return data.data;
};


export const sequenceSteps = async (payload: any) => {
  const { data } = await axios.post("sequences-steps", payload, {
    headers: {
      "Content-Type": "application/json",
    },
  });
  return data.data;
};


