import axios from 'axios'


export const getInboxEmail = async () => {
  const { data } = await axios.get(`api/v1/inbox`);
  return data.data;
};


export const sentEmail = async () => {
  const { data } = await axios.post(`api/v1/sent`);
  return data.data;
};
export const readmail = async () => {
  const { data } = await axios.post(`api/v1/read`);
  return data.data;
};
export const unreadEmail = async () => {
  const { data } = await axios.post(`api/v1/unread`);
  return data.data;
};
export const markAsReadEmail = async () => {
  const { data } = await axios.post(`api/v1/mark-read/email_log_id`);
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