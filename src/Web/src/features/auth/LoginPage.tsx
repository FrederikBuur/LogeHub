import { Navigate, useNavigate } from "@solidjs/router";
import { createSignal, Match, Show, Switch } from "solid-js";
import { session } from "../../auth/session";
import { supabase } from "../../lib/supabase";

type Mode = "magic" | "password";

export function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = createSignal<Mode>("magic");
  const [email, setEmail] = createSignal("");
  const [password, setPassword] = createSignal("");
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal<string>();
  const [linkSent, setLinkSent] = createSignal(false);

  async function sendMagicLink(event: SubmitEvent) {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    // shouldCreateUser: false keeps the site invite-only.
    const { error: authError } = await supabase.auth.signInWithOtp({
      email: email(),
      options: { shouldCreateUser: false, emailRedirectTo: window.location.origin },
    });
    setBusy(false);
    if (authError) {
      setError("Vi kunne ikke sende et link. Er du inviteret med denne e-mail?");
      return;
    }
    setLinkSent(true);
  }

  async function signInWithPassword(event: SubmitEvent) {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    const { error: authError } = await supabase.auth.signInWithPassword({ email: email(), password: password() });
    setBusy(false);
    if (authError) {
      setError("Forkert e-mail eller adgangskode.");
      return;
    }
    navigate("/", { replace: true });
  }

  const inputClass =
    "w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-amber-700 focus:outline-none focus:ring-1 focus:ring-amber-700";
  const tabClass = (active: boolean) =>
    `flex-1 rounded-md py-1.5 text-sm ${active ? "bg-white font-medium shadow-sm" : "text-stone-500"}`;

  return (
    <Show when={!session()} fallback={<Navigate href="/" />}>
      <div class="flex min-h-screen items-center justify-center px-4">
        <div class="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
          <h1 class="text-2xl font-semibold tracking-tight text-amber-800">LogeHub</h1>
          <p class="mt-1 text-sm text-stone-500">Kun for logens medlemmer.</p>

          <div class="mt-6 flex gap-1 rounded-lg bg-stone-100 p-1">
            <button class={tabClass(mode() === "magic")} onClick={() => setMode("magic")}>
              Login-link
            </button>
            <button class={tabClass(mode() === "password")} onClick={() => setMode("password")}>
              Adgangskode
            </button>
          </div>

          <Switch>
            <Match when={mode() === "magic" && linkSent()}>
              <p class="mt-6 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">
                Tjek din e-mail. Vi har sendt et login-link til <strong>{email()}</strong>.
              </p>
            </Match>
            <Match when={mode() === "magic"}>
              <form class="mt-6 space-y-3" onSubmit={sendMagicLink}>
                <input
                  class={inputClass}
                  type="email"
                  required
                  autocomplete="email"
                  placeholder="E-mail"
                  value={email()}
                  onInput={(e) => setEmail(e.currentTarget.value)}
                />
                <SubmitButton busy={busy()} label="Send login-link" />
              </form>
            </Match>
            <Match when={mode() === "password"}>
              <form class="mt-6 space-y-3" onSubmit={signInWithPassword}>
                <input
                  class={inputClass}
                  type="email"
                  required
                  autocomplete="email"
                  placeholder="E-mail"
                  value={email()}
                  onInput={(e) => setEmail(e.currentTarget.value)}
                />
                <input
                  class={inputClass}
                  type="password"
                  required
                  autocomplete="current-password"
                  placeholder="Adgangskode"
                  value={password()}
                  onInput={(e) => setPassword(e.currentTarget.value)}
                />
                <SubmitButton busy={busy()} label="Log ind" />
              </form>
            </Match>
          </Switch>

          <Show when={error()}>
            <p class="mt-4 text-sm text-red-700">{error()}</p>
          </Show>
        </div>
      </div>
    </Show>
  );
}

function SubmitButton(props: { busy: boolean; label: string }) {
  return (
    <button
      type="submit"
      disabled={props.busy}
      class="w-full rounded-lg bg-amber-800 py-2 text-sm font-medium text-white hover:bg-amber-900 disabled:opacity-60"
    >
      {props.busy ? "Vent…" : props.label}
    </button>
  );
}
