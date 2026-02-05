import axios from 'axios'

export const getInboxEmail = async (fromEmail?: string, lang?: string, cursor?: string | number, is_read?: number, search?: string) => {
  const { data } = await axios.get("inbox", {
    params: {
      from_email_address: fromEmail,
      lang,
      cursor,
      is_read,
      search // 👈 Pass search
    },
  });

  return data;
};



export const sentEmail = async (fromEmail?: string, lang?: string) => {
  const { data } = await axios.get(`sent`, {
    params: {
      ...(fromEmail && { from_email_address: fromEmail }),
      lang, // 👈 pass lang here
    },
  });

  return data.data;
};

export const readmail = async (fromEmail?: string, lang?: string) => {
  const { data } = await axios.get(`read`, {
    params: {
      ...(fromEmail && { from_email_address: fromEmail }),
      lang,
    },
  });

  return data.data;
};

export const unreadEmail = async (fromEmail?: string, lang?: string) => {
  const { data } = await axios.get(`unread`, {
    params: {
      ...(fromEmail && { from_email_address: fromEmail }),
      lang,
    },
  });

  return data.data;
};



export const fetchContactEmails = async ({
  limit = 10,
  search = "",
  page,
  cursor,
}: {
  limit?: number;
  search?: string;
  page?: number;
  cursor?: string | null;
}) => {
  const data = await axios.get("/contacts-emails", {
    params: {
      limit,
      search,
      page,
      cursor,
    },
  });

  return data?.data;
};

export const markAsReadEmail = async (email_log_id?: number, fromEmail?: string) => {
  console.log("markAsReadEmail called with:", email_log_id, fromEmail);

  const { data } = await axios.patch(
    `mark-read/${email_log_id}`,
    null,
    {
      params: fromEmail ? { from_email_address: fromEmail } : {},
    }
  );
  return data.data;
};


export const markAsUnReadEmail = async (
  email_log_id?: number,
  fromEmail?: string
) => {
  console.log("🔄 markAsUnReadEmail:", {
    email_log_id,
    fromEmail,
  });
  const { data } = await axios.patch(
    `mark-unread/${email_log_id}`,
    null,
    {
      params: fromEmail ? { from_email_address: fromEmail } : {},
    }
  );

  return data.data;
};

export const toggleFavorite = async (emailId: number) => {
  const { data } = await axios.put(`/inbox/${emailId}/toggle-favorite`);
  return data.data;
};

export const ThreadEmail = async (email_log_id: number, lang?: string, fromEmail?: string) => {
  const { data } = await axios.get(`/thread/${email_log_id}`, {
    params: { lang, from_email_address: fromEmail },
  });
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
export const getListMessage = async (params?: Record<string, string>): Promise<any> => {
  const { data } = await axios.get<{ data: any }>(`/sms/inbox?limit=all`, { params });
  return data.data;
};

export const getSmsType = async (id: number, type: string | any) => {
  const { data } = await axios.get(`/smsthread/${id}?type=${type}`);
  return data.data;
};


export const getTrigarModule = async (lang: string) => {
  const { data } = await axios.get(`/email-sequences/get-sequence-model`, {
    params: { lang },
  });
  return data.data;
};

export const getTrigarByModule = async (selectedmodule: any, lang: string) => {
  const { data } = await axios.get(`/email-sequences/get-sequence-model-list/${selectedmodule}`, {
    params: { lang },
  });
  return data.data;
};

export const getConnectedAccounts = async () => {
  const { data } = await axios.get(`connected-account`);
  return data.data;
};

export const activateEmail = async (email_id: string) => {
  const { data } = await axios.post(`/activate-email`, null, {
    params: { email_id },
  });
  return data;
};

export const signOutAllAccount = async () => {
  const { data } = await axios.post("/sign-out-all-account");
  return data;
};

export const addAccountRedirect = async (endpoint: string) => {
  const { data } = await axios.get(endpoint);
  return data;
};

export const getConnectedAccountsByProvider = async (
  provider: "gmail" | "outlook", lang?: string
) => {
  const { data } = await axios.get("/connected-account", {
    params: { provider, lang },
  });
  return data.data;
};

export const disconnectSelectedAccount = async (connected_account: string) => {
  const { data } = await axios.post(
    "/disconnect-selected-account",
    null,
    {
      params: { connected_account },
    }
  );
  return data;
};
