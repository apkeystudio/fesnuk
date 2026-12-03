import React from 'react';

interface ContentGridSkeletonProps {
  columns: 'two' | 'three';
  variant: 'cover' | 'product';
  count?: number;
}

export default function ContentGridSkeleton({
  columns,
  variant,
  count = 4,
}: ContentGridSkeletonProps) {
  const gridClass =
    columns === 'three'
      ? 'grid-cols-2 sm:grid-cols-3 gap-3'
      : 'grid-cols-1 sm:grid-cols-2 gap-3.5';

  return (
    <div
      aria-label="Memuat konten"
      aria-busy="true"
      className={`grid ${gridClass}`}
    >
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="animate-pulse bg-white border border-slate-200/90 rounded-2xl overflow-hidden"
        >
          <div
            className={`bg-slate-200 ${
              variant === 'product' ? 'aspect-[4/3]' : 'h-[108px]'
            }`}
          />
          <div className="p-3.5 space-y-3">
            {variant === 'cover' && (
              <div className="flex items-center gap-2">
                <div className="h-10 w-10 rounded-full bg-slate-200" />
                <div className="h-3.5 w-2/3 rounded bg-slate-200" />
              </div>
            )}
            <div className="h-3.5 w-3/4 rounded bg-slate-200" />
            <div className="h-3 w-full rounded bg-slate-100" />
            <div className="h-3 w-1/2 rounded bg-slate-100" />
            <div className="h-8 w-full rounded-lg bg-slate-200" />
          </div>
        </div>
      ))}
    </div>
  );
}
