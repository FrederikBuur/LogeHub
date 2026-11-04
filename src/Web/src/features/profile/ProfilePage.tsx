import { createSignal, Show } from "solid-js";
import { api } from "../../api/client";
import { problemMessage } from "../../api/problem";
import { useMe } from "../../auth/me";
import { signOut } from "../../auth/session";
import { supabase } from "../../lib/supabase";

const inputClass =
  "w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-amber-700 focus:outline-none focus:ring-1 focus:ring-amber-700";
const buttonClass =
  "rounded-lg bg-amber-800 px-4 py-2 text-sm font-medium text-white hover:bg-amber-900 disabled:opacity-60";

export function ProfilePage() {
  const { me, setMe } = useMe();
  const [displayName, setDisplayName] = createSignal(me()?.displayName ?? "");
  const [nameStatus, setNameStatus] = createSignal<{ ok: boolean; text: string }>();
  const [password, setPassword] = createSignal("");
  const [passwordStatus, setPasswordStatus] = createSignal<{ ok: boolean; text: string }>();

  async function saveName(event: SubmitEvent) {
    event.preventDefault();
    const { data, error } = await api.PUT("/api/me", { body: { displayName: displayName() } });
    if (error) {
      setNameStatus({ ok: false, text: problemMessage(error) });
      return;
    }
    setMe(data);
    setNameStatus({ ok: true, text: "Navnet er gemt." });
  }

  async function savePassword(event: SubmitEvent) {
    event.preventDefault();
    const { error } = await supabase.auth.updateUser({ password: password() });
    if (error) {
      setPasswordStatus({ ok: false, text: "Adgangskoden kunne ikke gemmes. Den skal være mindst 6 tegn." });
      return;
    }
    setPassword("");
    setPasswordStatus({ ok: true, text: "Adgangskoden er gemt. Du kan nu logge ind med den." });
  }

  return (
    <div class="max-w-lg">
      <h1 class="text-3xl font-semibold tracking-tight">Profil</h1>
      <p class="mt-2 text-sm text-stone-500">{me()?.email}</p>

      <form class="mt-8 space-y-3 rounded-xl border border-stone-200 bg-white p-5" onSubmit={saveName}>
        <label class="block text-sm font-medium" for="displayName">
          Navn
        </label>
        <input
          id="displayName"
          class={inputClass}
          maxLength={50}
          required
          value={displayName()}
          onInput={(e) => setDisplayName(e.currentTarget.value)}
        />
        <button type="submit" class={buttonClass}>
          Gem navn
        </button>
        <StatusText status={nameStatus()} />
      </form>

      <form class="mt-6 space-y-3 rounded-xl border border-stone-200 bg-white p-5" onSubmit={savePassword}>
        <label class="block text-sm font-medium" for="password">
          Adgangskode
        </label>
        <p class="text-sm text-stone-500">Valgfrit. Sæt en adgangskode, hvis du ikke vil bruge login-link.</p>
        <input
          id="password"
          class={inputClass}
          type="password"
          minLength={6}
          required
          autocomplete="new-password"
          value={password()}
          onInput={(e) => setPassword(e.currentTarget.value)}
        />
        <button type="submit" class={buttonClass}>
          Gem adgangskode
        </button>
        <StatusText status={passwordStatus()} />
      </form>

      <button class="mt-8 text-sm text-stone-500 underline hover:text-stone-900" onClick={() => void signOut()}>
        Log ud
      </button>
    </div>
  );
}

function StatusText(props: { status: { ok: boolean; text: string } | undefined }) {
  return (
    <Show when={props.status}>
      {(status) => <p class={`text-sm ${status().ok ? "text-green-700" : "text-red-700"}`}>{status().text}</p>}
    </Show>
  );
}
