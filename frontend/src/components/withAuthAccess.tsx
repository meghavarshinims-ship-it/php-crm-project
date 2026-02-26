import React, { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import PermissionError from '@/features/errors/permission';
import { useNavigate, useParams } from '@tanstack/react-router';
import { getSidebarData } from '@/components/layout/data/sidebar-data';

type NavItem = {
  title: string;
  url?: string;
  items?: NavItem[];
};

const findFirstNavUrl = (items: NavItem[] | undefined): string | null => {
  if (!items) return null;
  for (const item of items) {
    if (item.url) return item.url;
    const childUrl = findFirstNavUrl(item.items);
    if (childUrl) return childUrl;
  }
  return null;
};

const getFirstSidebarUrl = (navGroups: { items: NavItem[] }[] | undefined): string | null => {
  if (!navGroups) return null;
  for (const group of navGroups) {
    const url = findFirstNavUrl(group.items);
    if (url) return url;
  }
  return null;
};

export function withAuth<T extends object>(
  Component: React.ComponentType<T>,
  requiredPermission: string
) {
  return function AuthenticatedComponent(props: T) {
    const { identifier } = useParams({ strict: false });
    const navigate = useNavigate();
    const { user, company } = useAuth();
    const sidebarData = getSidebarData(identifier);
    const firstSidebarUrl = getFirstSidebarUrl(sidebarData?.navGroups);

    const isHomeBuilderRestricted = 
      company?.crm_type !== "homeBuilder" && 
      requiredPermission?.startsWith("home_builders.");
    
    const isPermissionMissing = 
      requiredPermission && 
      !user?.permissions?.includes(requiredPermission);
    
    // Only check permissions if identifier is not 'admin' AND company has no reseller_id
    const shouldCheckPermissions = 
      identifier !== 'admin' && 
       !company?.reseller_id;

    const shouldRedirectFromDashboard =
      shouldCheckPermissions &&
      requiredPermission === 'dashboard.view' &&
      (isHomeBuilderRestricted || isPermissionMissing);

    useEffect(() => {
      if (shouldRedirectFromDashboard && firstSidebarUrl) {
        navigate({ to: firstSidebarUrl, replace: true });
      }
    }, [shouldRedirectFromDashboard, firstSidebarUrl, navigate]);

    if (shouldRedirectFromDashboard) {
      return firstSidebarUrl ? null : <PermissionError />;
    }

    if (shouldCheckPermissions && (isHomeBuilderRestricted || isPermissionMissing)) {
      return <PermissionError />;
    }

    return <Component {...props} />;
  };
}
