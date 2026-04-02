import axios from 'axios'
import type { Opportunity } from "@/types/opportunities"
// const API_URL = import.meta.env.VITE_API_BASE_URL + '/v1'

// export const getOpportunity = async () => {
//   const { data } = await axios.get(`/opportunities`);
//   return data.data;
// }
export const getOpportunityData = async (
  params?: Record<string, string | number | boolean> | URLSearchParams
): Promise<Opportunity[]> => {
  const { data } = await axios.get<{ data: Opportunity[] }>("/opportunities", {
    headers: {
      "Content-Type": "application/json",
    },
    params,
  })
  return data.data
}

export const getOpportunity = async (params: any, lang?: string) => {
  const { data } = await axios.get(`/opportunities`, {
    headers: {
      'Content-Type': 'application/json',
    },
    params: {
      ...params,
      lang
    },
  })
  return data.data
}

export const sharePipeline = async (body: any) => {
  const { data } = await axios.post(`/share-pipeline`, body)
  return data
}
export const getOpportunityById = async (id: string | number) => {
  const { data } = await axios.get(`/opportunities/${id}`)
  return data.data
}
export const updateOpportunity = async (id: number | string, payload: any) => {
  const { data } = await axios.post(`/opportunities/${id}`, payload);
  return data;
};

export const uploadOpportunityDocuments = async (id: number | string, formData: FormData) => {
  const { data } = await axios.post(`/opportunity-documents/${id}`, formData);
  return data;
};

export const deleteOpportunityDocument = async (id: number | string, body: any) => {
  const { data } = await axios.delete(`/opportunity-documents/${id}`, {
    data: body,
  });
  return data;
};

export const deleteOpportunity = async (id: number | string) => {
  const { data } = await axios.delete(`/opportunities/${id}`);
  return data;
};

export const getContact = async (lang?: string) => {
  const { data } = await axios.get(`/contacts`, { params: { lang } });
  return data.data;
};
export const getContactById = async (id: number) => {
  const { data } = await axios.get(`/contacts/${id}`);
  return data.data;
};


export const uploadOpportunity = async (formData: FormData) => {
  const { data } = await axios.post(`/import-opportunities`, formData)
  return data
}

export const createOpportunity = async (opportunityData: any) => {
  const { data } = await axios.post(`/opportunities`, opportunityData);
  return data.data;
}

export const getStatuses = async (lang?: string) => {
  const { data } = await axios.get(`/opportunity-statuses`, {
    params: { lang },
  });
  return data.data;
};
export const searchopportunityEmployees = async (params?: { q?: string, pipeline_id?: number; is_active?: number }) => {
  const { data } = await axios.get('/employee-pipeline', { params });
  return data.data;
};
export const getOpportunityStages = async (pipelineId: number, limit: number | "all" = "all", lang?: string) => {
  const { data } = await axios.get(`/opportunity-stages`, {
    params: { pipline_id: pipelineId, limit, lang },
  });
  return data.data;
};

export const getPipelines = async (params?: any, lang?: string) => {
  const { data } = await axios.get(`/piplines`, {
    headers: {
      'Content-Type': 'application/json',
    },
    params: {
      ...params,
      lang,
    },
  })
  return data.data
};
export const getByIdPipelines = async (id: number | string, lang?: string) => {
  const { data } = await axios.get(`/piplines/${id}`, { params: { lang } });
  return data.data;
};

export const updatePipeline = async (id: number | string, payload: any) => {
  const { data } = await axios.put(`/piplines/${id}`, payload);
  return data;
};

export const updatePipelineStages = async (payload: any) => {
  const { data } = await axios.post(`/opportunity-stages-reorder`, payload);
  return data;
};

export const deleteStages = async (id: number, transfer_stage_id?: number) => {
  const { data } = await axios.delete(`/opportunity-stages/${id}`, {
    data: transfer_stage_id ? { transfer_stage_id } : undefined
  });
  return data;
};

export const bulkTransferOpportunities = async (payload: { opportunity_ids: (number | string)[], opportunity_stage_id: number }) => {
  const { data } = await axios.post(`/opportunities-bulk-transfer`, payload);
  return data;
};

export const DeletePipeline = async (id: number | string, payload: any) => {
  const { data } = await axios.delete(`/piplines/${id}`, {
    data: payload,
  });
  return data;
};

export const getIndustryTypes = async (lang?: string) => {
  const { data } = await axios.get(`/industry-types`, { params: { lang } });
  return data.data;
};

export const getEmployees = async (lang: string) => {
  const { data } = await axios.get(`/employees`, { params: { lang } });
  return data.data;
};
export const getFollowUps = async (lang: string) => {
  const { data } = await axios.get(`/follow-ups`, {
    headers: {
      'Content-Type': 'application/json',
    },
    params: {
      limit: "all",
      lang
    },
  })
  return data.data;
};
export const getInterested = async () => {
  const { data } = await axios.get(`/interested`);
  return data.data;
};
export const getIndustries = async (lang: string) => {
  const { data } = await axios.get(`/industries`, { params: { lang } });
  return data.data;
};


export const CreatePiplines = async (payload: any) => {
  try {
    const response = await axios.post(`/piplines`, payload);
    return response.data.data;
  } catch (error) {
    console.error('Failed to create pipeline:', error);
    throw error;
  }
};

export const downloadOpportunity = async (body: any, config?: any, params?: any) => {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.keys(params).forEach(key => {
      const value = params[key];
      if (Array.isArray(value)) {
        value.forEach(val => {
          if (val !== undefined && val !== null) {
            queryParams.append(key, val.toString());
          }
        });
      } else if (value !== undefined && value !== null) {
        queryParams.append(key, value.toString());
      }
    });
  }
  const { data } = await axios.post(`/export-opportunities?${queryParams.toString()}`, body, config)
  return data
}

export const reorderOpportunity = async (body: any) => {
  const { data } = await axios.post(`/opportunities-reorder`, body)
  return data.data
}

export const getPipelinesById = async (id: number) => {
  const { data } = await axios.get(`/piplines/${id}`);
  return data.data;
};

export const updateOpportunityTableReorder = async (body: any) => {
  const { data } = await axios.post(`/employee-opportunity-settings`, body)
  return data.data
}

export const getCurrentEmployee = async (id: number) => {
  const { data } = await axios.get(`/employees/${id}`)
  return data.data
}

// sources

export const createSource = async (payload: any) => {
  const { data } = await axios.post(`/lead-sources`, payload);
  return data.data;
}

export const updateSource = async (id: number, payload: any) => {
  const { data } = await axios.put(`/lead-sources/${id}`, payload);
  return data;
}

export const deleteSource = async (id: number) => {
  const { data } = await axios.delete(`/lead-sources/${id}`);
  return data;
}

export const getSources = async (lang?: string) => {
  const { data } = await axios.get(`/lead-sources`, { params: { lang } });
  return data.data;
}

export const getSourcesBySearch = async ({ page = 1, limit = 20, search = "" }, lang?: string) => {
  const { data } = await axios.get(`/lead-sources`, {
    params: {
      page,
      limit,
      name: search,
      lang
    },
  });
  return data.data;
};


export const getSourcesById = async (id: number, lang?: string) => {
  const { data } = await axios.get(`/lead-sources/${id}`, { params: { lang } });
  return data.data;
}

export const getOpportunityByPage = async (
  page: number,
  params?: any,
  lang?: string
): Promise<any[]> => {
  const queryParams = new URLSearchParams();
  queryParams.append('page', page.toString());

  if (params) {
    Object.keys(params).forEach(key => {
      if (params[key] !== undefined && key !== 'page') {
        queryParams.append(key, params[key]);
      }
    });
  }
  if (lang) {
    queryParams.append('lang', lang)
  }
  const { data } = await axios.get(`/opportunities?${queryParams.toString()}`);
  // Return the full response so we can access meta/links
  // The structure is likely { data: [...], ...meta } or { data: [...], meta: {...} }
  return data;
};

export const getOpportunityMetaData = async (params?: any, lang?: string) => {
  const queryParams = new URLSearchParams();

  if (params) {
    Object.keys(params).forEach(key => {
      if (params[key] !== undefined) {
        queryParams.append(key, params[key]);
      }
    });
  }
  if (lang) {
    queryParams.append('lang', lang)
  }

  const url = params && Object.keys(params).length > 0
    ? `/opportunities?${queryParams.toString()}`
    : '/opportunities';

  const { data } = await axios.get<{ meta: any; links: any }>(url);
  return {
    meta: data.meta,
    links: data.links,
  };
};

export const getPipelineByPage = async (
  page: number,
  params?: any,
  lang?: string
): Promise<any> => {
  const queryParams = new URLSearchParams();
  queryParams.append('page', page.toString());

  if (params) {
    Object.keys(params).forEach(key => {
      if (params[key] !== undefined && key !== 'page') {
        queryParams.append(key, params[key]);
      }
    });
  }

  if (lang) {
    queryParams.append('lang', lang)
  }
  const { data } = await axios.get(`/piplines?${queryParams.toString()}`);
  return data;
};

export const getPipelineMetaData = async (params?: any, lang?: string) => {
  const queryParams = new URLSearchParams();

  if (params) {
    Object.keys(params).forEach(key => {
      if (params[key] !== undefined) {
        queryParams.append(key, params[key]);
      }
    });
  }

  if (lang) {
    queryParams.append('lang', lang)
  }

  const url = params && Object.keys(params).length > 0
    ? `/piplines?${queryParams.toString()}`
    : '/piplines';

  const { data } = await axios.get<{ meta: any; links: any }>(url);
  return {
    meta: data.meta,
    links: data.links,
  };
};

interface GetOpportunitiesParams {
  tenantname: string;
  page: number;
  view: string;
  pipeline_id: number;
  opportunity_stage_id: number;
  lang?: string;
}

export const getOpportunitiesByStage = async (params: GetOpportunitiesParams) => {
  const { data } = await axios.get(`/get-opportunities`, {
    headers: {
      'Content-Type': 'application/json',
    },
    params,
  });
  return data.data;
};

export const checkPipelineNameExists = async (name: string) => {
  try {
    const response = await axios.get('/piplines', { params: { name } });
    const exactName = response.data.data.filter((pipeline: any) => pipeline.name?.toLowerCase() === name?.toLowerCase());
    return exactName.length > 0; // Assumes API returns { exists: boolean }
  } catch (error) {
    console.error('Error checking pipeline name:', error);
    return false;
  }
};

export const getPipelineStageTimeline = async (pipelineId: number | string) => {
  const { data } = await axios.get(`/pipeline/${pipelineId}/stage-timeline`);
  return data;
};
