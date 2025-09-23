import axios from "axios";

export const saveCommunity = async (body: any) => {
    const { data } = await axios.post(`/communities`, body);
    return data.data;
};