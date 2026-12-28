"use client";

import { useEffect, useState } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { V2Header } from "@/components/v2/V2Shell";
import { usePrivyConfigured } from "@/providers/PrivyProvider";
import { setSaasAuthTokenProvider, setSaasIdentityTokenProvider } from "@/lib/saasApi";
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
  const [savedRole, setSavedRole] = useState<SaasRole | null>(null);

  useEffect(() => {
    setSavedRole(getSavedSaasRole());
  }, [activeRole, authenticated]);

  const resolvedRole: SaasRole = activeRole || savedRole || "publisher";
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
    setSaasAuthTokenProvider(null);
    setSaasIdentityTokenProvider(null);
    clearSaasSessionUi();
    try {
      await logout();
    } catch {
      // ignore transient logout errors; local UI session is already cleared
    }
  };

  return (
    <V2Header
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
    return <V2Header />;
  }
  return <PrivySyncedNav activeRole={activeRole} />;
}
