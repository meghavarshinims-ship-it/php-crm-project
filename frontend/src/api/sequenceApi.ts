import axios from 'axios'


export const getAllsequence = async (payload:any, lang?: string) => {
  const { data } = await axios.get(`/email-sequences/all`, {
    params: {...payload,
      lang, },  // <-- THIS FIXES IT
  });
  return data;
};



export const checkContactSequence = async (payload: any) => {
  const { data } = await axios.post("email-sequences/check-contact-sequence", payload, {
    headers: {
      "Content-Type": "application/json",
    },
  });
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
  const { data } = await axios.post("email-sequences-steps/bulk-store", payload, {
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

export const getAllTemplet = async (lang?: string) => {
  const { data } = await axios.get(`email-templates-sequences/names`, {
    params: { lang },
   });
  return data;
};

export const getSequenceById = async (seqId?: number, lang?: string) => {
  if (!seqId) return; // optional safety
  const { data } = await axios.get(`email-sequences/${seqId}/sequencestep`, {
    params: { lang },
  });
  return data.data;
};

export const updateEmailTable = async (emailId: number,payload:any) => {
  const { data } = await axios.put(`email-sequences/${emailId}`,payload);
  return data.data;
};
export const updateEmailSequenceStep= async (payload:any) => {
  const { data } = await axios.put(`email-sequences-steps/bulk-update`,payload);
  return data.data;
};
export const getEmailTemplates = async (
  page = 1,
  searchQuery = "",
  lang?: string
): Promise<any> => {
  const { data } = await axios.get("/email-templates", {
    params: {
      page,
      search: searchQuery,
      limit: 1000,
      lang,   // ⭐ added limit here
    },
  });

  return data;
};


export const getTempletById = async (TempletId?: number, lang?: string) => {
  if (!TempletId) return; // optional safety
  const { data } = await axios.get(`/email-templates/${TempletId}`, {
    params: { lang },
  });
  return data.data;
};

export const updateSetting = async (seqId?: number, payload?: any) => {
  if (!seqId) throw new Error("Sequence ID is required");
  if (!payload) throw new Error("Payload is missing");

  try {
    const { data } = await axios.patch(`email-sequences/${seqId}/status`, payload);
    return data?.data || data;
  } catch (error: any) {
    console.error("❌ Error updating workflow settings:", error);
    throw error;
  }
};

// export const getSettingByID = async (seqId?: number) => {
//   if (!seqId) throw new Error("Sequence ID is required");
//   // /email-sequences/34/sequencestep
//   try {
//     const { data } = await axios.get(`email-sequences/${seqId}/sequencestep`);
//     return data?.data || data;
//   } catch (error: any) {
//     console.error("❌ Error updating workflow settings:", error);
//     throw error;
//   }
// };




export const updateSequenceStatus = async (seqId: number, status: number) => {
  const response = await axios.patch(`email-sequences/${seqId}/status`, {
    record_status: status,
  });

  return response.data.data;
};


export const PushToLive= async (payload:any,seqId?: number) => {
  const { data } = await axios.patch(`/email-sequences/${seqId}/status`,payload);
  return data.data;
};

  export const createEditedtemplate = async (payload: any) => {
    const { data } = await axios.post("email-templates", payload, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    return data.data;
  };

  export const updateExistingtemplate = async (payload: any,tempId:any) => {
    const { data } = await axios.put(`email-templates/${tempId}`, payload, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    return data.data;
  };

export const gettimezones = async () => {
  const { data } = await axios.get(`/timezones`);
  return data.data;
};

  export const getWhatsupTemplates = async (
  page = 1,
  searchQuery = ""
): Promise<any> => {
  const { data } = await axios.get("/whatsapp-templates/approved", {
    params: { page, search: searchQuery },
  });
 
  console.log("Fetched whatsapp-templates:", data);
 
  // ✅ Return only the actual list (the `data` array inside)
  return data.data;
};

export const fetchTags = async (
  page = 1,
  q = "",
  lang = "en"
): Promise<any> => {
  const { data } = await axios.get<any>("/tags", {
    params: { page, limit: 1000, q, lang },
  });

  return data;
};

export const getStepTypes = async (): Promise<any> => {
  const { data } = await axios.get("/email-sequences/step-types");
  return data;
};








export const getTemplateTags = async (): Promise<any> => {
  const { data } = await axios.get("/email-sequences/template-tags");
  return data?.data;
};

export const getConnectedAccounts = async (): Promise<any> => {
  const { data } = await axios.get("/connected-account");
  return data;
};
