import { A, type RouteSectionProps } from "@solidjs/router";
import { For } from "solid-js";
import { useMe } from "../auth/me";
import { signOut } from "../auth/session";

const links = [
  { href: "/", label: "Forside", end: true },
  { href: "/members", label: "Medlemmer", end: false },
  { href: "/profile", label: "Profil", end: false },
] as const;

export function Layout(props: RouteSectionProps) {
  const { me } = useMe();

  return (
    <div class="min-h-screen">
      <header class="border-b border-stone-200 bg-white">
        <div class="mx-auto flex max-w-5xl items-center justify-between gap-6 px-4 py-3">
          <A href="/" class="text-lg font-semibold tracking-tight text-amber-800">
            LogeHub
          </A>
          <nav class="flex gap-1">
            <For each={links}>
              {(link) => (
                <A
                href={link.href}
                end={link.end}
                class="rounded-md px-3 py-1.5 text-sm text-stone-600 hover:bg-stone-100"
                activeClass="bg-stone-100 font-medium text-stone-900"
              >
                  {link.label}
                </A>
              )}
            </For>
          </nav>
          <div class="flex items-center gap-3 text-sm">
            <span class="text-stone-600">{me()?.displayName}</span>
            <button class="text-stone-500 hover:text-stone-900" onClick={() => void signOut()}>
              Log ud
            </button>
          </div>
        </div>
      </header>
      <main class="mx-auto max-w-5xl px-4 py-8">{props.children}</main>
    </div>
  );
}
