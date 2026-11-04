import type { Session } from "@supabase/supabase-js";
import { createSignal } from "solid-js";
import { supabase } from "../lib/supabase";

const [session, setSession] = createSignal<Session | null>(null);
const [sessionReady, setSessionReady] = createSignal(false);

void supabase.auth.getSession().then(({ data }) => {
  setSession(data.session);
  setSessionReady(true);
});

supabase.auth.onAuthStateChange((_event, next) => {
  setSession(next);
  setSessionReady(true);
});

/** The current Supabase session, or null when logged out. */
export { session, sessionReady };

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}
