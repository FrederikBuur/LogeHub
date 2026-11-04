export function Spinner() {
  return (
    <div class="flex justify-center py-24" role="status" aria-label="Indlæser">
      <div class="h-8 w-8 animate-spin rounded-full border-4 border-stone-300 border-t-amber-700" />
    </div>
  );
}
