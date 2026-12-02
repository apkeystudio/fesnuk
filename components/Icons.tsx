import React from 'react';
import { ReactionType } from '@/lib/types';

export function FesnukSquareIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect width="24" height="24" rx="3" fill="#ffffff" />
      <path
        d="M16.2 13.5l.6-3.8h-3.6V7.2c0-1 .5-2 2.1-2H17V2s-1.5-.3-2.9-.3c-3 0-4.9 1.8-4.9 5.1v2.9H6v3.8h3.2V24h4V13.5h3z"
        fill="#4267b2"
      />
    </svg>
  );
}

export function WorldConnectMap({ className = 'w-full max-w-[537px]' }: { className?: string }) {
  const nodes = [
    { x: 52, y: 78 },
    { x: 118, y: 58 },
    { x: 88, y: 128 },
    { x: 132, y: 152 },
    { x: 82, y: 184 },
    { x: 224, y: 60 },
    { x: 256, y: 92 },
    { x: 210, y: 124 },
    { x: 230, y: 182 },
    { x: 300, y: 44 },
    { x: 342, y: 108 },
    { x: 430, y: 78 },
    { x: 440, y: 184 },
  ];

  const arcs = [
    [0, 1],
    [1, 5],
    [5, 9],
    [9, 11],
    [0, 2],
    [2, 3],
    [3, 4],
    [2, 7],
    [7, 6],
    [6, 10],
    [10, 11],
    [10, 12],
    [7, 8],
    [8, 12],
    [3, 8],
    [1, 6],
    [5, 10],
  ];

  return (
    <svg
      className={className}
      viewBox="0 0 500 245"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Global network map connecting friends"
    >
      {/* Stylized subtle world continent silhouettes */}
      <g fill="#d5dce8" stroke="#c3cde0" strokeWidth="1">
        {/* North America */}
        <path d="M22 48c16-14 55-22 95-20 30 2 52 10 60 22 6 9-12 24-22 34-12 12-10 26-26 32-16 6-36-2-48 8-12 10-8 26-18 30-10 4-22-14-26-34-4-20-26-58-15-72z" />
        {/* South America */}
        <path d="M98 136c16-4 38 6 48 22 10 16-4 44-16 60-12 16-24 14-30 2-6-12-10-44-12-60-2-12 0-22 10-24z" />
        {/* Greenland */}
        <path d="M168 18c14-6 36-4 42 8 6 12-12 26-26 24-14-2-26-24-16-32z" />
        {/* Europe */}
        <path d="M208 48c18-12 52-14 68-4 12 8 6 28-10 36-16 8-42 6-54-4-12-10-16-20-4-28z" />
        {/* Africa */}
        <path d="M198 102c22-10 56-4 68 16 12 20-8 56-24 76-12 14-26 8-32-12-6-20-16-34-20-50-4-16-4-24 8-30z" />
        {/* Asia */}
        <path d="M266 36c38-14 118-16 164 4 36 16 34 48 16 70-18 22-46 18-68 32-22 14-38 14-60 2-22-12-52-24-56-50-4-26-16-48 4-58z" />
        {/* Australia */}
        <path d="M406 160c18-10 46-4 54 12 8 16-8 34-26 36-18 2-38-10-40-24-2-12 4-18 12-24z" />
      </g>

      {/* Dotted curved connection arcs */}
      <g stroke="#7a8fb8" strokeWidth="1.6" strokeDasharray="3 3" fill="none">
        {arcs.map(([a, b], idx) => {
          const p1 = nodes[a];
          const p2 = nodes[b];
          const mx = (p1.x + p2.x) / 2;
          const my = Math.min(p1.y, p2.y) - 20;
          return (
            <path key={idx} d={`M ${p1.x} ${p1.y} Q ${mx} ${my} ${p2.x} ${p2.y}`} />
          );
        })}
      </g>

      {/* Classic orange/gold user silhouette pins */}
      {nodes.map((node, idx) => (
        <g key={idx} transform={`translate(${node.x - 10}, ${node.y - 14})`}>
          <ellipse cx="10" cy="21" rx="8" ry="2.2" fill="rgba(0,0,0,0.12)" />
          <path
            d="M3 19c0-4.2 3.1-7 7-7s7 2.8 7 7H3z"
            fill="#eab054"
            stroke="#9a6418"
            strokeWidth="1.1"
          />
          <circle
            cx="10"
            cy="7"
            r="4.2"
            fill="#f4c46e"
            stroke="#9a6418"
            strokeWidth="1.1"
          />
        </g>
      ))}
    </svg>
  );
}

export function ReactionBadge({
  type,
  size = 16,
}: {
  type: ReactionType;
  size?: number;
}) {
  if (type === 'like') {
    return (
      <span
        style={{ width: size, height: size }}
        className="inline-flex items-center justify-center rounded-full bg-[#1877f2] text-white border border-white shadow-xs"
        title="Like"
      >
        <svg viewBox="0 0 16 16" className="w-[62%] h-[62%]" fill="currentColor">
          <path d="M5 7v7H2.5a.5.5 0 0 1-.5-.5v-6a.5.5 0 0 1 .5-.5H5zm1.5 7h4.9a1.5 1.5 0 0 0 1.46-1.15l.88-3.7A1.2 1.2 0 0 0 12.57 7.5H10V4.2A1.7 1.7 0 0 0 8.3 2.5h-.2a.5.5 0 0 0-.48.37L6.5 6.8V14z" />
        </svg>
      </span>
    );
  }
  if (type === 'love') {
    return (
      <span
        style={{ width: size, height: size }}
        className="inline-flex items-center justify-center rounded-full bg-[#f33e58] text-white border border-white shadow-xs"
        title="Love"
      >
        <svg viewBox="0 0 16 16" className="w-[62%] h-[62%]" fill="currentColor">
          <path d="M8 13.8S2 9.9 2 5.7A3.2 3.2 0 0 1 8 4.1a3.2 3.2 0 0 1 6 1.6c0 4.2-6 8.1-6 8.1z" />
        </svg>
      </span>
    );
  }
  const emojiMap: Record<Exclude<ReactionType, 'like' | 'love'>, { bg: string; emoji: string; label: string }> = {
    haha: { bg: '#f7b125', emoji: '😆', label: 'Haha' },
    wow: { bg: '#f7b125', emoji: '😮', label: 'Wow' },
    sad: { bg: '#f7b125', emoji: '😢', label: 'Sad' },
    angry: { bg: '#e9710f', emoji: '😡', label: 'Angry' },
  };
  const info = emojiMap[type];
  return (
    <span
      style={{ width: size, height: size, backgroundColor: info.bg, fontSize: size * 0.68 }}
      className="inline-flex items-center justify-center rounded-full border border-white leading-none shadow-xs"
      title={info.label}
    >
      {info.emoji}
    </span>
  );
}

export const REACTION_LIST: { type: ReactionType; label: string; emoji: string; color: string }[] = [
  { type: 'like', label: 'Like', emoji: '👍', color: '#1877f2' },
  { type: 'love', label: 'Love', emoji: '❤️', color: '#f33e58' },
  { type: 'haha', label: 'Haha', emoji: '😆', color: '#f7b125' },
  { type: 'wow', label: 'Wow', emoji: '😮', color: '#f7b125' },
  { type: 'sad', label: 'Sad', emoji: '😢', color: '#f7b125' },
  { type: 'angry', label: 'Angry', emoji: '😡', color: '#e9710f' },
];
