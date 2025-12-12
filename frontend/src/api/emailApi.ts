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




export const fetchContactEmails = async ({
  limit = 10,
  search = "",
  page = 1,
}: {
  limit?: number;
  search?: string;
  page?: number;
}) => {
  const  data  = await axios.get("/contacts-emails", {
    params: {
      limit,
      search,
      page,
    },
  });

  return data?.data;
};

export const markAsReadEmail = async (email_log_id?: number) => {
  if (!email_log_id) return; // optional safety
  const { data } = await axios.patch(`mark-read/${email_log_id}`);
  return data.data;
};

export const markAsUnReadEmail = async (email_log_id?: number) => {
  if (!email_log_id) return; // optional safety
  const { data } = await axios.patch(`mark-unread/${email_log_id}`);
  return data.data;
};

export const toggleFavorite = async (emailId: number) => {
  const { data } = await axios.put(`/inbox/${emailId}/toggle-favorite`);
  return data.data;
};

export const ThreadEmail = async (email_log_id:number) => {
  const { data } = await axios.get(`/thread/${email_log_id}`);
  return data.data;
};

export const composeEmail = async (formData: FormData) => {
  const { data } = await axios.post("email-logs", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return data.data;
};

// Chat Api
export const getListMessage = async (): Promise<any> => {
    const { data } = await axios.get<{ data: any }>(`/sms/inbox?limit=all`);
    return data.data;
};

export const getSmsType = async (id: number, type: string | any) => {
    const { data } = await axios.get(`/smsthread/${id}?type=${type}`);
    return data.data;
};


export const getTrigarModule = async () => {
    const { data } = await axios.get(`/email-sequences/get-sequence-model`);
    return data.data;
};

export const getTrigarByModule = async (selectedmodule:any) => {
    const { data } = await axios.get(`/email-sequences/get-sequence-model-list/${selectedmodule}`);
    return data.data;
};

export const getConnectedAccounts = async () => {
    const { data } = await axios.get(`connected-account`);
    return data.data;
};







