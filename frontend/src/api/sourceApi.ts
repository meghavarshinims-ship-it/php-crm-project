import axios from "axios";

export const listSources = async () => {
    const { data } = await axios.get(`/v1/sources`);
    // Expected response: { data: [{ id, name }] }
    return data.data;
};
