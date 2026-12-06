import Skeleton from "../components/Skeleton";

export default function ParametresLoading() {
  return (
    <div className="max-w-3xl mx-auto px-6 py-12 space-y-10">
      <div className="space-y-2">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-5 w-80" />
      </div>

      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border bg-surface p-6 space-y-4"
          style={{ borderColor: "var(--c-border)" }}
        >
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-11 w-44 rounded-full mt-2" />
        </div>
      ))}
    </div>
  );
}
