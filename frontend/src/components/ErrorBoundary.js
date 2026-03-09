import React from 'react';
export default class ErrorBoundary extends React.Component {
  state = { hasError: false, error: null };
  static getDerivedStateFromError(error) { return { hasError: true, error }; }
  componentDidCatch(error, info) { console.error('ErrorBoundary:', error, info); }
  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', minHeight:400, gap:16, padding:32, textAlign:'center' }}>
        <div style={{ fontSize:48 }}>⚠️</div>
        <h2 style={{ fontSize:20, fontWeight:700, color:'var(--text-primary)' }}>Something went wrong</h2>
        <p style={{ fontSize:14, color:'var(--text-secondary)', maxWidth:400 }}>
          An unexpected error occurred on this page. Please try refreshing.
        </p>
        <button className="btn btn-primary" onClick={() => window.location.reload()}>
          🔄 Reload Page
        </button>
        {process.env.NODE_ENV === 'development' && (
          <pre style={{ fontSize:11, color:'var(--brand-danger)', background:'var(--bg-secondary)', padding:12, borderRadius:8, maxWidth:'100%', overflow:'auto', textAlign:'left', marginTop:8 }}>
            {this.state.error?.toString()}
          </pre>
        )}
      </div>
    );
  }
}
