import axios from 'axios'

export const getMatrix = async () => {
  const { data } = await axios.get(`/dashboard_metrics`);
  return data.data;
};


export const getRevenueTask = async (fromDate ='', toDate ='') => {
  const { data } = await axios.get(`/dashboard-revenue-task?start_date=${fromDate}&end_date=${toDate}`);
  return data.data;
};


export const getTasks = async () => {
  const { data } = await axios.get(`/dashboard-tasks`);
  return data.data;
};


export const getLeadReports= async (filterType: string = "") => {

  const params = filterType && filterType !== "all" ?  "?pipeline_id=_"+filterType  : '';
 const { data } = await axios.get(`/dashboard-lead-report${params}`);
  return data.data;
};


export const getRecentActivity= async () => {
  const { data } = await axios.get(`/activities`);
  return data.data;
};

export const getSalesPipeline= async  (fromDate ='', toDate ='') => {
  const { data } = await axios.get(`/dashboard-sales-pipeline?start_date=${fromDate}&end_date=${toDate}`);
  return data.data;
};

