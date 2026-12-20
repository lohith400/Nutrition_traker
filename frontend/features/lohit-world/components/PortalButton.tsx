import React from 'react';
import { ArrowUpRight, Dumbbell } from 'lucide-react';

export interface LohitWorldPortalButtonProps {
  onClick: () => void;
  variant?: 'compact' | 'sidebar';
  label?: string;
  className?: string;
}

export function LohitWorldPortalButton({
  onClick,
  variant = 'compact',
  label = 'Lohit World',
  className = '',
}: LohitWorldPortalButtonProps) {
  const isSidebar = variant === 'sidebar';

  const baseStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: isSidebar ? 'space-between' : 'center',
    gap: 8,
    width: isSidebar ? '100%' : 'auto',
    minHeight: isSidebar ? 44 : 36,
    padding: isSidebar ? '0 14px' : '0 14px',
    borderRadius: isSidebar ? 12 : 999,
    border: '1px solid rgba(31, 107, 69, 0.45)',
    background: 'linear-gradient(135deg, #1f6b45 0%, #14482e 100%)',
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 600,
    letterSpacing: '0.02em',
    cursor: 'pointer',
    boxShadow: '0 4px 18px rgba(31, 107, 69, 0.22)',
    transition: 'transform 140ms ease, box-shadow 140ms ease, border-color 140ms ease',
    whiteSpace: 'nowrap',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={className}
      style={baseStyle}
      aria-label={`Enter ${label} workout zone`}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = '#ef4444';
        e.currentTarget.style.boxShadow = '0 6px 24px rgba(239, 68, 68, 0.36)';
        e.currentTarget.style.transform = 'translateY(-1px)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.45)';
        e.currentTarget.style.boxShadow = '0 4px 18px rgba(220, 38, 38, 0.22)';
        e.currentTarget.style.transform = 'translateY(0)';
      }}
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
        <span
          style={{
            width: 22,
            height: 22,
            borderRadius: 6,
            background: '#dc2626',
            color: '#fff',
            display: 'inline-grid',
            placeItems: 'center',
            flexShrink: 0,
          }}
        >
          <Dumbbell size={13} strokeWidth={2.3} />
        </span>
        <span>{label}</span>
      </span>
      <ArrowUpRight size={14} style={{ color: '#f87171', flexShrink: 0 }} />
    </button>
  );
}
