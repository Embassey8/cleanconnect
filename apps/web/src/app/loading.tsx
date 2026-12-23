/** Instant skeleton while any public page streams in. */
export default function Loading() {
  return (
    <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-5 px-4 py-8 md:px-6" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-9 w-72" />
      <div className="skeleton h-5 w-96 max-w-full" />
      <div className="grid gap-5 md:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-40 rounded-[18px]" />)}</div>
    </div>
  );
}
