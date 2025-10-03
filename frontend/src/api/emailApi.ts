import axios from 'axios'

export const getInboxEmail = async () => {
  const { data } = await axios.get(`inbox`);
  return data.data;
};



export const sentEmail = async () => {
  const { data } = await axios.get(`sent`);
  return data.data;
};
export const readmail = async () => {
  const { data } = await axios.get(`read`);
  
  return data.data;
};
export const unreadEmail = async () => {
  const { data } = await axios.get(`unread`);
  return data.data;
};
// export const markAsReadEmail = async () => {
//   const { data } = await axios.post(`api/v1/mark-read/email_log_id`);
//   return data.data;
// };
export const markAsReadEmail = async (email_log_id?: number) => {
  if (!email_log_id) return; // optional safety
  const { data } = await axios.patch(`mark-read/${email_log_id}`);
  return data.data;
};

export const markAsUnReadEmail = async () => {
  const { data } = await axios.post(`api/v1/mark-unread/email_log_id`);
  return data.data;
};

export const ThreadEmail = async () => {
  const { data } = await axios.post(`api/v1/thread/email_log_id`);
  return data.data;
};

export const sendEmail = async () => {
  const { data } = await axios.post(`/email/inbox`);
  return data.data;
};