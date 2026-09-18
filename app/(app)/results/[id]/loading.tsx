/** Skeleton matching the results layout (summary, cards, questions). */
export default function ResultsLoading() {
  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6" aria-busy="true">
      <div className="h-16 animate-pulse rounded-lg bg-brand/10" />
      <div className="mt-6 h-10 w-2/3 animate-pulse rounded-md bg-brand/10" />
      <div className="mt-8 space-y-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-lg bg-brand/10" />
        ))}
      </div>
      <div className="mt-10 h-8 w-1/2 animate-pulse rounded-md bg-brand/10" />
      <div className="mt-4 space-y-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-12 animate-pulse rounded-lg bg-brand/10" />
        ))}
      </div>
    </div>
  );
}
