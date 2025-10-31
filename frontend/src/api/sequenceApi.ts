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
  const { data } = await axios.post("email-sequences-steps", payload, {
    headers: {
      "Content-Type": "application/json",
    },
  });
  return data.data;
};

export const createTemplete = async (payload: any) => {
  const { data } = await axios.post("email-templates-sequences", payload, {
    headers: {
      "Content-Type": "application/json",
    },
  });
  return data.data;
};

export const getAllTemplet = async () => {
  const { data } = await axios.get(`email-templates-sequences/names`);
  return data;
};

export const getSequenceById = async (seqId?: number) => {
  if (!seqId) return; // optional safety
  const { data } = await axios.get(`email-sequences/${seqId}/sequencestep`);
  return data.data;
};


