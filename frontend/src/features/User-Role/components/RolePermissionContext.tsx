"use client";

import { createContext, useContext, useState, ReactNode } from "react";

interface RolePermissionContextType {
  addToggle: boolean;
  setAddToggle: (value: boolean) => void;
}

const RolePermissionContext = createContext<RolePermissionContextType | undefined>(undefined);

export const RolePermissionProvider = ({ children }: { children: ReactNode }) => {
  const [addToggle, setAddToggle] = useState(false);

  return (
    <RolePermissionContext.Provider value={{ addToggle, setAddToggle }}>
      {children}
    </RolePermissionContext.Provider>
  );
};

export const useRolePermission = () => {
  const context = useContext(RolePermissionContext);
  if (!context) {
    throw new Error("useRolePermission must be used within RolePermissionProvider");
  }
  return context;
};
