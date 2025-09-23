import axios from "axios";
 

 
export const fixGrammar = async (option:any) => {
  const { data } = await axios.post("/fix-grammar", option, {
    headers: {
      "Content-Type": "application/json",
    },
  });
  return data.data;
};

