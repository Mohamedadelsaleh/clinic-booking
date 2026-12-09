import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
  return (
    <div className="mx-auto max-w-2xl" aria-busy="true">
      <div className="rounded-3xl border bg-card px-6 py-10 sm:px-10 sm:py-12">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-4 h-10 w-64" />
        <Skeleton className="mt-3 h-4 w-72" />
      </div>
      <div className="-mt-8 px-2 sm:px-6">
        <div className="rounded-3xl border bg-card p-6 sm:p-8">
          <div className="grid gap-6 sm:grid-cols-[auto_1fr]">
            <div className="space-y-2 sm:border-r sm:border-dashed sm:pr-8">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-12 w-16" />
              <Skeleton className="h-3 w-24" />
            </div>
            <div className="space-y-3">
              <Skeleton className="h-8 w-28" />
              <Skeleton className="h-4 w-48" />
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-4 w-full" />
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-3 px-2 sm:px-6">
        <Skeleton className="h-12 w-44 rounded-lg" />
        <Skeleton className="h-12 w-32 rounded-lg" />
        <Skeleton className="h-12 w-32 rounded-lg" />
      </div>
    </div>
  );
}
