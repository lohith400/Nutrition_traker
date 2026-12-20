import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
}

export class Stage3DErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            width: '100%',
            height: '100%',
            minHeight: 300,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            background: '#08080c',
            color: '#d4d4dc',
            padding: 24,
            textAlign: 'center',
          }}
        >
          <AlertTriangle size={28} style={{ color: '#ef4444' }} />
          <div style={{ fontWeight: 600 }}>3D Viewport Paused</div>
          <div style={{ fontSize: 12, color: '#9494a3', maxWidth: 320 }}>
            WebGL encountered a graphics context issue. All step-by-step coaching cues remain available.
          </div>
          <button type="button" className="lw-btn lw-btn-sm" onClick={() => this.setState({ hasError: false })}>
            <RotateCcw size={13} /> Reload Stage
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
