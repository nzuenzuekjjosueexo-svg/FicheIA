import Skeleton from "../components/Skeleton";

export default function TarifsLoading() {
  return (
    <div className="max-w-6xl mx-auto px-6 py-16">
      <div className="text-center space-y-4 mb-12">
        <Skeleton className="h-7 w-56 mx-auto rounded-full" />
        <Skeleton className="h-11 w-2/3 mx-auto" />
        <Skeleton className="h-5 w-1/2 mx-auto" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="rounded-3xl border bg-surface p-8 space-y-4"
            style={{ borderColor: "var(--c-border)" }}
          >
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-10 w-24 mt-4" />
            <div className="space-y-2 mt-6">
              {Array.from({ length: 5 }).map((__, j) => (
                <Skeleton key={j} className="h-4 w-full" />
              ))}
            </div>
            <Skeleton className="h-11 w-full rounded-full mt-6" />
          </div>
        ))}
      </div>
    </div>
  );
}
