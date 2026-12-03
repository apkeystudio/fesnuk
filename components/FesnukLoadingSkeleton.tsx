import React from 'react';

function SkeletonBlock({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200 ${className}`} />;
}

export default function FesnukLoadingSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="min-h-screen bg-[#e9ebee]"
    >
      <span className="sr-only">Memuat Fesnuk...</span>
      <div aria-hidden="true">
        <header className="h-11 bg-white border-b border-slate-200/80 flex items-center px-4 gap-4">
          <SkeletonBlock className="h-7 w-28 rounded-md" />
          <SkeletonBlock className="hidden sm:block h-7 w-72 rounded-full" />
          <div className="ml-auto flex items-center gap-2">
            <SkeletonBlock className="h-7 w-7 rounded-full" />
            <SkeletonBlock className="h-7 w-7 rounded-full" />
            <SkeletonBlock className="h-7 w-7 rounded-full" />
          </div>
        </header>

        <main className="max-w-[1160px] mx-auto px-3 sm:px-4 pt-4 flex items-start justify-center gap-4 lg:gap-5">
          <aside className="hidden lg:block w-[240px] shrink-0 space-y-3">
            <div className="bg-white rounded-xl p-3 space-y-3">
              <div className="flex items-center gap-2">
                <SkeletonBlock className="h-9 w-9 rounded-full" />
                <SkeletonBlock className="h-4 flex-1" />
              </div>
              {Array.from({ length: 5 }, (_, index) => (
                <SkeletonBlock key={index} className="h-8 w-full" />
              ))}
            </div>
          </aside>

          <section className="w-full max-w-[640px] space-y-3.5">
            <div className="bg-white rounded-xl border border-slate-200/80 p-4 space-y-3">
              <div className="flex items-center gap-3">
                <SkeletonBlock className="h-10 w-10 rounded-full" />
                <SkeletonBlock className="h-9 flex-1 rounded-full" />
              </div>
              <div className="border-t border-slate-100 pt-3 flex gap-3">
                <SkeletonBlock className="h-6 flex-1" />
                <SkeletonBlock className="h-6 flex-1" />
                <SkeletonBlock className="h-6 flex-1" />
              </div>
            </div>

            {Array.from({ length: 3 }, (_, index) => (
              <article
                key={index}
                className="bg-white rounded-xl border border-slate-200/80 p-4 space-y-4"
              >
                <div className="flex items-center gap-2.5">
                  <SkeletonBlock className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <SkeletonBlock className="h-3.5 w-36" />
                    <SkeletonBlock className="h-3 w-24" />
                  </div>
                </div>
                <div className="space-y-2">
                  <SkeletonBlock className="h-3.5 w-full" />
                  <SkeletonBlock className="h-3.5 w-4/5" />
                </div>
                <SkeletonBlock className="h-44 w-full rounded-lg" />
                <div className="flex gap-3">
                  <SkeletonBlock className="h-6 w-20" />
                  <SkeletonBlock className="h-6 w-20" />
                  <SkeletonBlock className="h-6 w-20" />
                </div>
              </article>
            ))}
          </section>

          <aside className="hidden xl:block w-[280px] shrink-0 space-y-3">
            <div className="bg-white rounded-xl p-4 space-y-4">
              <SkeletonBlock className="h-4 w-32" />
              {Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="flex items-center gap-3">
                  <SkeletonBlock className="h-9 w-9 rounded-full" />
                  <SkeletonBlock className="h-3.5 flex-1" />
                </div>
              ))}
            </div>
          </aside>
        </main>
      </div>
    </div>
  );
}
