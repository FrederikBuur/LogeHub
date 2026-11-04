import { Navigate } from "@solidjs/router";
import { Match, Show, Switch, type ParentProps } from "solid-js";
import { problemMessage } from "../api/problem";
import { Spinner } from "../components/Spinner";
import { MeProvider, useMe } from "./me";
import { session, sessionReady, signOut } from "./session";

/** Only renders its children for a logged-in, registered member. */
export function RequireAuth(props: ParentProps) {
  return (
    <Show when={sessionReady()} fallback={<Spinner />}>
      <Show when={session()} fallback={<Navigate href="/login" />}>
        <MeProvider>
          <MemberGate>{props.children}</MemberGate>
        </MeProvider>
      </Show>
    </Show>
  );
}

function MemberGate(props: ParentProps) {
  const { me } = useMe();

  return (
    <Switch>
      <Match when={me.error !== undefined}>
        <div class="mx-auto mt-24 max-w-md rounded-xl border border-red-200 bg-white p-6 text-center shadow-sm">
          <p class="text-red-700">{problemMessage(me.error)}</p>
          <button class="mt-4 text-sm text-stone-600 underline" onClick={() => void signOut()}>
            Log ud
          </button>
        </div>
      </Match>
      <Match when={me()}>{props.children}</Match>
      <Match when={me.loading}>
        <Spinner />
      </Match>
    </Switch>
  );
}
