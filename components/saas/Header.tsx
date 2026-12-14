"use client";

import { useEffect } from "react";
import { usePrivy } from "@privy-io/react-auth";
import SiteNav from "@/app/components/SiteNav";
import { usePrivyConfigured } from "@/providers/PrivyProvider";
import {
  SAAS_ROLE_MAP,
  SaasRole,
  clearSaasSessionUi,
  getPrivyDisplayLabel,
  getSavedSaasRole,
  saveSaasSessionUi,
} from "@/lib/saasRoles";

function PrivySyncedNav({ activeRole }: { activeRole?: SaasRole }) {
  const { ready, authenticated, user, logout } = usePrivy();
  const resolvedRole: SaasRole = activeRole || getSavedSaasRole() || "publisher";
  const displayLabel = getPrivyDisplayLabel(user);

  useEffect(() => {
    if (!ready) return;
    if (authenticated) {
      saveSaasSessionUi({
        authenticated: true,
        label: displayLabel,
        role: resolvedRole,
      });
    } else {
      clearSaasSessionUi();
    }
  }, [ready, authenticated, displayLabel, resolvedRole]);

  const handleLogout = async () => {
    clearSaasSessionUi();
    await logout();
  };

  return (
    <SiteNav
      authOverride={
        ready
          ? {
              authenticated,
              displayLabel,
              roleHref: SAAS_ROLE_MAP[resolvedRole].href,
              roleLabel: SAAS_ROLE_MAP[resolvedRole].shortLabel,
              onLogout: handleLogout,
            }
          : null
      }
    />
  );
}

export function Header({ activeRole }: { activeRole?: SaasRole } = {}): JSX.Element {
  const privyConfigured = usePrivyConfigured();
  if (!privyConfigured) {
    return <SiteNav />;
  }
  return <PrivySyncedNav activeRole={activeRole} />;
}
