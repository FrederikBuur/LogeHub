import { For } from "solid-js";
import { useMe } from "../../auth/me";

const upcoming = [
  { title: "Arrangementer", text: "Planlæg aftener, svar på datoer og følg temaet." },
  { title: "Sæsoner", text: "Se hvem der mangler at være vært i denne sæson." },
  { title: "Minder", text: "Gem sjove øjeblikke fra logens aftener." },
  { title: "Spilleregler", text: "Ølbordtennis, Meyer, kort- og terningespil." },
  { title: "Logens regler", text: "Hvad der skal til for at det er en rigtig loge." },
];

export function HomePage() {
  const { me } = useMe();

  return (
    <div>
      <h1 class="text-3xl font-semibold tracking-tight">Velkommen, {me()?.displayName}</h1>
      <p class="mt-2 text-stone-600">Her samler vi logens arrangementer, minder og regler.</p>

      <h2 class="mt-10 text-sm font-medium uppercase tracking-wide text-stone-500">Kommer snart</h2>
      <div class="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <For each={upcoming}>
          {(item) => (
            <div class="rounded-xl border border-dashed border-stone-300 bg-white p-5">
              <h3 class="font-medium">{item.title}</h3>
              <p class="mt-1 text-sm text-stone-500">{item.text}</p>
            </div>
          )}
        </For>
      </div>
    </div>
  );
}
