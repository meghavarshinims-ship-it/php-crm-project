import axios from 'axios'

export const getMatrix = async (lang?: string) => {
  const { data } = await axios.get(`/dashboard_metrics`, {
    params: { lang },
  });
  return data.data;
};

export const getFilteredMetrics = async (
  filter: 'weekly' | 'monthly' | 'custom',
  type: 'pipeline' | 'conversion' | 'revenue' | 'contact',
  fromDate?: string,
  toDate?: string,
  lang?: string
) => {
  const params: any = { filter, type, lang };

  if (filter === 'custom' && fromDate && toDate) {
    params.start_date = fromDate;
    params.end_date = toDate;
  }

  const { data } = await axios.get(`/dashboard_metrics`, { params });
  return data.data;
};


export const getRevenueTask = async (fromDate = '', toDate = '', lang?: string) => {
  const { data } = await axios.get(`/dashboard-revenue-task?start_date=${fromDate}&end_date=${toDate}&lang=${lang}`);
  return data.data;
};


export const getTasks = async (lang?: string, filter?: string, page: number = 1, limit: number = 10) => {
  const { data } = await axios.get(`/dashboard-tasks`, {
    params: { lang, task_filter: filter, page, limit },
  });
  return data.data;
};


export const getLeadReports = async (filterType: string = "", lang?: string, page: number = 1, limit: number = 10) => {

  const params = filterType && filterType !== "all" ? `?pipeline_id=${filterType}&lang=${lang}&page=${page}&limit=${limit}` : `?lang=${lang}&page=${page}&limit=${limit}`
  const { data } = await axios.get(`/dashboard-lead-report${params}`);
  return data.data;
};


export const getRecentActivity = async (lang?: string) => {
  const { data } = await axios.get("/activities", {
    params: {
      limit: 5,
      lang,
    },
  })
  return data.data;
};

export const getSalesPipeline = async (fromDate = '', toDate = '', pipeline = '', lang?: string) => {
  try {

    const pipeline_id = pipeline === 'all' ? '' : pipeline;
    const { data } = await axios.get(
      `/dashboard-sales-pipeline?start_date=${fromDate}&end_date=${toDate}&pipeline_id=${pipeline_id}&lang=${lang}`
    );

    return data.data;
  } catch (error) {
    console.error("Failed to fetch sales pipeline:", error);
    throw error;
  } finally {

  }
};



export const getDomainLogoBySubdomain = async (subdomain: string) => {
  try {
    const { data } = await axios.get(`/company-domain-logo/${subdomain}`);

    if (data.success) {
      return data.data;
    } else {
      console.warn("Company not found");
      return null;
    }
  } catch (error) {
    console.error("Error fetching company domain logo:", error);
    return null; // or throw error if you want to handle it outside
  }
};

export const getPipelineStageSummary = async (pipeline_id: string, lang?: string) => {
  const { data } = await axios.get(`/pipeline/${pipeline_id}/stage-summary`, {
    params: { lang },
  });
  // If the API response already contains the pipeline_id and stage_summary at the top level
  return data.stage_summary ? data : data.data;
};
