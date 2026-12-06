import Skeleton from "./components/Skeleton";

export default function RootLoading() {
  return (
    <div className="max-w-6xl mx-auto px-6 py-20">
      <div className="text-center space-y-4">
        <Skeleton className="h-6 w-40 mx-auto rounded-full" />
        <Skeleton className="h-12 w-3/4 mx-auto" />
        <Skeleton className="h-12 w-2/3 mx-auto" />
        <Skeleton className="h-5 w-1/2 mx-auto mt-6" />
        <Skeleton className="h-5 w-1/3 mx-auto" />
        <div className="flex justify-center gap-3 mt-10">
          <Skeleton className="h-12 w-44 rounded-full" />
          <Skeleton className="h-12 w-44 rounded-full" />
        </div>
      </div>
    </div>
  );
}
