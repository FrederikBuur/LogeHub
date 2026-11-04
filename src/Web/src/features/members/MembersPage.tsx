import { createResource, For, Match, Switch } from "solid-js";
import { api } from "../../api/client";
import { problemMessage } from "../../api/problem";
import { useMe } from "../../auth/me";
import { Spinner } from "../../components/Spinner";

async function fetchMembers() {
  const { data, error } = await api.GET("/api/members");
  if (error) {
    throw error;
  }
  return data;
}

export function MembersPage() {
  const { me } = useMe();
  const [members] = createResource(fetchMembers);

  return (
    <div>
      <h1 class="text-3xl font-semibold tracking-tight">Medlemmer</h1>
      <Switch>
        <Match when={members.error !== undefined}>
          <p class="mt-6 text-red-700">{problemMessage(members.error)}</p>
        </Match>
        <Match when={members()}>
          {(list) => (
            <ul class="mt-6 divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
              <For each={list()}>
                {(member) => (
                  <li class="flex items-center justify-between px-5 py-3">
                    <span class="font-medium">
                      {member.displayName}
                      {member.id === me()?.id ? <span class="ml-2 text-xs text-stone-400">(dig)</span> : null}
                    </span>
                    <span class="text-sm text-stone-500">{member.email}</span>
                  </li>
                )}
              </For>
            </ul>
          )}
        </Match>
        <Match when={members.loading}>
          <Spinner />
        </Match>
      </Switch>
    </div>
  );
}
