import React, { createContext, useContext, useState } from "react";

interface IntegrationContextType {
  openAIConnected: boolean;
  setOpenAIConnected: (val: boolean) => void;
  geminiConnected: boolean;
  setGeminiConnected: (val: boolean) => void;
}

const IntegrationContext = createContext<IntegrationContextType | null>(null);

export const IntegrationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [openAIConnected, setOpenAIConnected] = useState(false);
  const [geminiConnected, setGeminiConnected] = useState(false);

  return (
    <IntegrationContext.Provider
      value={{ openAIConnected, setOpenAIConnected, geminiConnected, setGeminiConnected }}
    >
      {children}
    </IntegrationContext.Provider>
  );
};

export const useIntegration = () => {
  const ctx = useContext(IntegrationContext);
  if (!ctx) throw new Error("useIntegration must be used inside IntegrationProvider");
  return ctx;
};
