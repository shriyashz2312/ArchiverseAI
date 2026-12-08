import React from 'react';

export const CyberCorner: React.FC<{
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'all';
  color?: string;
  size?: number;
}> = ({ position = 'all', color = 'rgba(6, 182, 212, 0.8)', size = 12 }) => {
  const cornerStyle = (pos: string): React.CSSProperties => {
    const base: React.CSSProperties = {
      position: 'absolute',
      width: `${size}px`,
      height: `${size}px`,
      borderColor: color,
      pointerEvents: 'none',
      zIndex: 20,
    };
    if (pos === 'tl') return { ...base, top: 0, left: 0, borderTop: '2px solid', borderLeft: '2px solid' };
    if (pos === 'tr') return { ...base, top: 0, right: 0, borderTop: '2px solid', borderRight: '2px solid' };
    if (pos === 'bl') return { ...base, bottom: 0, left: 0, borderBottom: '2px solid', borderLeft: '2px solid' };
    if (pos === 'br') return { ...base, bottom: 0, right: 0, borderBottom: '2px solid', borderRight: '2px solid' };
    return base;
  };

  if (position === 'all') {
    return (
      <>
        <span style={cornerStyle('tl')} />
        <span style={cornerStyle('tr')} />
        <span style={cornerStyle('bl')} />
        <span style={cornerStyle('br')} />
      </>
    );
  }

  const map: Record<string, string> = {
    'top-left': 'tl',
    'top-right': 'tr',
    'bottom-left': 'bl',
    'bottom-right': 'br',
  };

  return <span style={cornerStyle(map[position] || 'tl')} />;
};

export const CyberGridBeams: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#06b6d408_1px,transparent_1px),linear-gradient(to_bottom,#06b6d408_1px,transparent_1px)] bg-[size:32px_32px]" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#030306] via-transparent to-[#030306]" />
    </div>
  );
};

export const CyberPulseIndicator: React.FC<{
  status?: 'active' | 'warning' | 'idle' | 'danger';
  label?: string;
}> = ({ status = 'active', label }) => {
  const colorMap = {
    active: 'bg-cyan-400 text-cyan-300 border-cyan-500/40 shadow-cyan-500/50',
    warning: 'bg-amber-400 text-amber-300 border-amber-500/40 shadow-amber-500/50',
    idle: 'bg-slate-400 text-slate-300 border-slate-500/40 shadow-slate-500/50',
    danger: 'bg-rose-500 text-rose-300 border-rose-500/40 shadow-rose-500/50',
  };

  const dotColor = {
    active: 'bg-cyan-400',
    warning: 'bg-amber-400',
    idle: 'bg-slate-400',
    danger: 'bg-rose-500',
  }[status];

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-2.5 py-1 text-xs font-mono backdrop-blur-md">
      <span className="relative flex h-2 w-2">
        <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${dotColor}`} />
        <span className={`relative inline-flex h-2 w-2 rounded-full ${dotColor}`} />
      </span>
      {label && <span className="font-semibold uppercase tracking-wider text-slate-300">{label}</span>}
    </div>
  );
};

export default CyberCorner;
