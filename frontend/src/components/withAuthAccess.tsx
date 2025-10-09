import React from 'react';
import { useAuth } from '@/context/AuthContext';
import PermissionError from '@/features/errors/permission';


export function withAuth<T extends object>(Component: React.ComponentType<T>,requiredPermission: string) {
  return function AuthenticatedComponent(props: T) {
    const { user, company } = useAuth();

   //console.log(user)

    const isHomeBuilderRestricted = company?.crm_type !== "homeBuilder" && requiredPermission?.startsWith("home_builders.");
    const isPermissionMissing = requiredPermission && !user?.permissions?.includes(requiredPermission);

    if (isHomeBuilderRestricted || isPermissionMissing) {
      return <PermissionError />;
    }

    return <Component {...props} />;
  };
}
