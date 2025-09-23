import axios from "axios";
 
interface FixGrammarRequest {
  provider: "OpenAI" | "Gemini";
  text: string;
  action: "improve" | "shorten" | "lengthen" | "tone";
  tone?: "professional" | "friendly" | "creative" | "casual" | "persuasive";
}
 
export const fixGrammar = async (option:any) => {
  const { data } = await axios.post("/fix-grammar", option, {
    headers: {
      "Content-Type": "application/json",
    },
  });
  return data.data;
};

