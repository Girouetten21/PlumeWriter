import React from 'react';

export const DashboardSkeleton: React.FC = () => (
  <div className="w-full max-w-7xl mx-auto p-6 md:p-10 flex flex-col gap-8 animate-pulse">
    {/* Header */}
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border-default pb-6">
      <div className="space-y-2.5">
        <div className="h-3 w-40 rounded-full bg-surface-elevated" />
        <div className="h-8 w-72 rounded-xl bg-surface-elevated" />
        <div className="h-4 w-96 max-w-full rounded-lg bg-surface-subtle" />
      </div>
      <div className="flex gap-3">
        <div className="h-10 w-36 rounded-2xl bg-surface-elevated" />
        <div className="h-10 w-40 rounded-2xl bg-surface-subtle" />
      </div>
    </div>

    {/* 4 KPI cards */}
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {Array.from({ length: 4 }, (_, i) => (
        <div
          key={i}
          className="h-32 rounded-3xl bg-surface border border-border-default p-5 flex flex-col justify-between"
        >
          <div className="flex justify-between items-center">
            <div className="h-3 w-24 rounded-full bg-surface-elevated" />
            <div className="w-9 h-9 rounded-2xl bg-surface-elevated" />
          </div>
          <div className="h-7 w-28 rounded-lg bg-surface-subtle" />
          <div className="h-2.5 w-36 rounded-full bg-surface-elevated" />
        </div>
      ))}
    </div>

    {/* 3-column project grid */}
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: 3 }, (_, i) => (
        <div
          key={i}
          className="h-64 rounded-3xl bg-surface border border-border-default p-5 flex flex-col justify-between"
        >
          <div className="h-28 rounded-2xl bg-surface-elevated" />
          <div className="space-y-2">
            <div className="h-5 w-48 rounded-lg bg-surface-subtle" />
            <div className="h-3 w-32 rounded-full bg-surface-elevated" />
          </div>
          <div className="h-2 w-full rounded-full bg-surface-elevated" />
        </div>
      ))}
    </div>
  </div>
);

export const WritingSkeleton: React.FC = () => (
  <div className="w-full h-[calc(100vh-4rem)] flex overflow-hidden bg-app animate-pulse">
    {/* Left sidebar skeleton (hidden on < lg) */}
    <aside className="hidden lg:flex w-72 bg-surface-elevated border-r border-border-default p-4 flex-col gap-4 shrink-0">
      <div className="h-10 rounded-xl bg-surface" />
      <div className="space-y-2.5">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-8 rounded-xl bg-surface/80" />
        ))}
      </div>
    </aside>

    {/* Center canvas */}
    <div className="flex-1 flex flex-col items-center p-4 md:p-6 gap-5 bg-desk overflow-hidden">
      <div className="w-full max-w-5xl h-20 rounded-2xl bg-surface border border-border-default" />
      <div className="w-full max-w-[780px] flex-1 rounded-2xl bg-surface border border-border-default p-10 space-y-4">
        <div className="h-6 w-1/2 rounded-lg bg-surface-elevated" />
        <div className="h-4 w-full rounded bg-surface-subtle" />
        <div className="h-4 w-11/12 rounded bg-surface-subtle" />
        <div className="h-4 w-5/6 rounded bg-surface-subtle" />
        <div className="h-4 w-full rounded bg-surface-subtle" />
      </div>
    </div>

    {/* Right inspector skeleton (hidden on < lg) */}
    <aside className="hidden lg:flex w-80 bg-surface-elevated border-l border-border-default p-4 flex-col gap-4 shrink-0">
      <div className="h-10 rounded-xl bg-surface" />
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-16 rounded-2xl bg-surface border border-border-default" />
      ))}
    </aside>
  </div>
);

export const CodexSkeleton: React.FC = () => (
  <div className="w-full h-[calc(100vh-4rem)] flex overflow-hidden bg-app animate-pulse">
    <aside className="hidden md:flex w-80 bg-surface-elevated border-r border-border-default p-4 flex-col gap-3 shrink-0">
      <div className="h-10 rounded-xl bg-surface" />
      <div className="h-8 rounded-xl bg-surface-subtle" />
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="h-14 rounded-2xl bg-surface border border-border-default" />
      ))}
    </aside>
    <main className="flex-1 p-6 md:p-10 flex flex-col gap-6 overflow-hidden">
      <div className="flex items-center gap-4">
        <div className="w-20 h-20 rounded-2xl bg-surface-elevated" />
        <div className="space-y-2.5 flex-1">
          <div className="h-7 w-64 rounded-xl bg-surface-elevated" />
          <div className="h-4 w-40 rounded-full bg-surface-subtle" />
        </div>
      </div>
      <div className="flex-1 rounded-3xl bg-surface border border-border-default p-6 space-y-4">
        <div className="h-5 w-48 rounded-lg bg-surface-elevated" />
        <div className="h-4 w-full rounded bg-surface-subtle" />
        <div className="h-4 w-5/6 rounded bg-surface-subtle" />
        <div className="h-4 w-4/5 rounded bg-surface-subtle" />
      </div>
    </main>
  </div>
);

export const GraphSkeleton: React.FC = () => (
  <div className="w-full h-[calc(100vh-4rem)] flex flex-col bg-app animate-pulse p-4 md:p-6 gap-4">
    <div className="h-12 w-full rounded-2xl bg-surface border border-border-default" />
    <div className="flex-1 rounded-3xl bg-surface border border-border-default flex items-center justify-center relative overflow-hidden">
      <div className="flex items-center gap-12">
        <div className="w-28 h-28 rounded-full bg-surface-elevated border border-border-default" />
        <div className="w-36 h-36 rounded-full bg-surface-subtle border border-border-default" />
        <div className="w-24 h-24 rounded-full bg-surface-elevated border border-border-default" />
      </div>
    </div>
  </div>
);

export const TimelineSkeleton: React.FC = () => (
  <div className="w-full h-[calc(100vh-4rem)] flex flex-col bg-app animate-pulse p-4 md:p-6 gap-5">
    <div className="flex items-center justify-between gap-4">
      <div className="h-9 w-64 rounded-xl bg-surface-elevated" />
      <div className="h-9 w-44 rounded-xl bg-surface-subtle" />
    </div>
    <div className="flex-1 rounded-3xl bg-surface border border-border-default p-5 grid grid-cols-1 md:grid-cols-4 gap-4">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="h-28 rounded-2xl bg-surface-elevated border border-border-default" />
      ))}
    </div>
  </div>
);
