import { Skeleton } from '@/components/ui/skeleton';

/* The shell of the home page, painted the instant a link is clicked so the
   old screen never sits there while the database answers. */
export default function Loading() {
  return (
    <div className="space-y-10" aria-busy="true">
      <section className="grid items-stretch gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="flex flex-col justify-center gap-6 rounded-3xl border bg-card p-8 sm:p-10">
          <Skeleton className="h-6 w-44 rounded-full" />
          <div className="space-y-3">
            <Skeleton className="h-11 w-full max-w-md" />
            <Skeleton className="h-11 w-3/4 max-w-sm" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-full max-w-lg" />
            <Skeleton className="h-4 w-full max-w-md" />
            <Skeleton className="h-4 w-2/3 max-w-sm" />
          </div>
          <div className="flex flex-wrap gap-3">
            <Skeleton className="h-12 w-48 rounded-lg" />
            <Skeleton className="h-12 w-40 rounded-lg" />
          </div>
        </div>
        <div className="rounded-3xl border bg-card p-8 sm:p-10">
          <div className="flex h-full flex-col justify-between gap-10">
            <div className="space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-8 w-56" />
              <Skeleton className="h-12 w-32" />
              <Skeleton className="h-4 w-48" />
            </div>
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center justify-between gap-3 border-t pt-3">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-9 w-9 rounded-full" />
                    <div className="space-y-1.5">
                      <Skeleton className="h-3.5 w-28" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                  </div>
                  <Skeleton className="h-8 w-16" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="grid gap-5 sm:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl border bg-card p-6">
            <div className="flex items-start justify-between gap-3">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-5 w-14 rounded-full" />
            </div>
            <Skeleton className="mt-3 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-4/5" />
            <div className="mt-6 flex items-center justify-between">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-10 w-32 rounded-lg" />
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
