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
  const { data } = await axios.get(`/edit-opportunity/${id}`)
  return data.data
}
export const updateOpportunity = async (id: number | string, payload: any) => {
  const { data } = await axios.post(`/opportunities/${id}`, payload);
  return data;
};

export const getContact = async (lang?: string) => {
  const { data } = await axios.get(`/contacts`, {params: { lang }});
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
export const getOpportunityStages = async (pipelineId: number, limit: number | "all" = "all" , lang?: string) => {
  const { data } = await axios.get(`/opportunity-stages`, {
    params: { pipline_id: pipelineId, limit, lang },
  });
  return data.data;
};

export const getPipelines = async (params?: any, lang?: string,sort_by = "asc",) => {
  const { data } = await axios.get(`/piplines`, {
    headers: {
      'Content-Type': 'application/json',
    },
     params: {
      ...params,
      lang, 
      sort_by,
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

export const deleteStages = async (id: number) => {
  const { data } = await axios.delete(`/opportunity-stages/${id}`);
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

export const downloadOpportunity = async (body: any, config?: any, pipeline_id?: number, opportunity_name?: string) => {
  const queryParams = new URLSearchParams();
  if (pipeline_id) {
    queryParams.append('pipeline_id', pipeline_id.toString());
  }
  if (opportunity_name) {
    queryParams.append('search', opportunity_name);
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

export const getSourcesBySearch = async ({ page = 1, limit = 20, search = "", }, lang?: string, sort_by = "asc",) => {
  const { data } = await axios.get(`/lead-sources`, {
    params: {
      page,
      limit,
      name: search,
      lang,
      sort_by, 
    },
  });
  return data.data;
};


export const getSourcesById = async (id: number) => {
  const { data } = await axios.get(`/lead-sources/${id}`);
  return data.data;
}

export const getOpportunityByPage = async (
  page: number,
  params?: any,
  lang?: string
): Promise<{ data: any[]; meta: any; links: any }> => {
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
  const { data } = await axios.get(`/opportunities_list?${queryParams.toString()}`);
  return {
    data: data.data,
    meta: data.meta,
    links: data.links
  };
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
    ? `/opportunities_list?${queryParams.toString()}`
    : '/opportunities_list';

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
): Promise<{ data: any[]; meta: any; links: any }> => {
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
  const { data } = await axios.get(`/pipelines_list?${queryParams.toString()}`);
  return {
    data: data.data,
    meta: data.meta,
    links: data.links
  };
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
    ? `/pipelines_list?${queryParams.toString()}`
    : '/pipelines_list';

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
  stage_id: number;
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
    const exactName = response.data.data.filter((pipeline: any) => pipeline.name === name);
    return exactName.length > 0; // Assumes API returns { exists: boolean }
  } catch (error) {
    console.error('Error checking pipeline name:', error);
    return false;
  }
};