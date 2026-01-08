import React from 'react';
import { useAuth } from '@/context/AuthContext';
import PermissionError from '@/features/errors/permission';
import { useParams } from '@tanstack/react-router';


export function withAuth<T extends object>(Component: React.ComponentType<T>,requiredPermission: string) {
  return function AuthenticatedComponent(props: T) {
      const { identifier } = useParams({ strict: false })

    const { user, company } = useAuth();

   //console.log(user)

    const isHomeBuilderRestricted = company?.crm_type !== "homeBuilder" && requiredPermission?.startsWith("home_builders.");
    const isPermissionMissing = requiredPermission && !user?.permissions?.includes(requiredPermission);
    
    if(identifier !=='admin'){

    if (isHomeBuilderRestricted || isPermissionMissing) {
      return <PermissionError />;
    }
  }

    return <Component {...props} />;
  };
}
