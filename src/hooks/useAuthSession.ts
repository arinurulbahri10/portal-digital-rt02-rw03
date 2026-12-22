import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export function useAuthSession() {
  const [sessionReady, setSessionReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [accountName, setAccountName] = useState("Pengurus");
  const [profileNameDraft, setProfileNameDraft] = useState("");

  useEffect(() => {
    if (!supabase) {
      setSessionReady(true);
      return;
    }

    const resolveAccountName = (user: any) => {
      const metadata = user?.user_metadata || {};
      const name =
        metadata.full_name ||
        metadata.name ||
        metadata.nama_lengkap ||
        metadata.display_name;
      const emailName = user?.email?.split("@")[0]?.replace(/[._-]+/g, " ");
      const fallback = emailName
        ? emailName.replace(/\b\w/g, (value: string) => value.toUpperCase())
        : "Pengurus";
      const resolvedName = String(name || fallback);

      setAccountName(resolvedName);
      setProfileNameDraft(resolvedName);
    };

    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSignedIn(Boolean(data.session));
      resolveAccountName(data.session?.user);
      setSessionReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setSignedIn(Boolean(session));
      resolveAccountName(session?.user);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  return {
    sessionReady,
    signedIn,
    setSignedIn,
    accountName,
    setAccountName,
    profileNameDraft,
    setProfileNameDraft,
  };
}
