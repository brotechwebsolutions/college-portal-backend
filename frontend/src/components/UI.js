import React from 'react';

/* ── Spinner ── */
export const Spinner = ({ size = 'md', color }) => (
  <div className={`spinner spinner-${size}`} style={color ? { borderTopColor: color } : {}} />
);

/* ── Page Loader ── */
export const PageLoader = ({ text = 'Loading…' }) => (
  <div className="loading-center animate-fade-in">
    <div style={{ position:'relative' }}>
      <Spinner size="lg" />
    </div>
    <p className="loading-text">{text}</p>
  </div>
);

/* ── Empty State ── */
export const EmptyState = ({ icon = '📭', title = 'Nothing here yet', desc = '', action }) => (
  <div className="empty-state animate-fade-up">
    <div className="empty-icon">{icon}</div>
    <div className="empty-title">{title}</div>
    {desc && <p className="empty-desc">{desc}</p>}
    {action && <div style={{ marginTop: 8 }}>{action}</div>}
  </div>
);

/* ── Alert ── */
export const Alert = ({ type = 'info', icon, title, children, onClose }) => {
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  return (
    <div className={`alert alert-${type}`}>
      <span className="alert-icon">{icon || icons[type]}</span>
      <div className="alert-content">
        {title && <div className="alert-title">{title}</div>}
        <div>{children}</div>
      </div>
      {onClose && (
        <button
          onClick={onClose}
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, opacity: 0.5, padding: 0, marginLeft: 'auto', flexShrink: 0 }}
        >✕</button>
      )}
    </div>
  );
};

/* ── Badge ── */
export const Badge = ({ variant = 'gray', children, dot }) => (
  <span className={`badge badge-${variant}`}>
    {dot && <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'currentColor', display:'inline-block' }} />}
    {children}
  </span>
);

/* ── Status Badge ── */
export const StatusBadge = ({ status }) => {
  const map = {
    ACTIVE: 'success', INACTIVE: 'gray',
    APPROVED: 'success', REJECTED: 'danger', PENDING: 'warning',
    PAID: 'success', UNPAID: 'danger', OVERDUE: 'danger',
    ISSUED: 'info', RETURNED: 'success',
    PRESENT: 'success', ABSENT: 'danger',
  };
  return <Badge variant={map[status?.toUpperCase()] || 'gray'}>{status}</Badge>;
};

/* ── Progress Bar ── */
export const ProgressBar = ({ value, max = 100, color, label, showLabel = true }) => {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const c = color || (pct >= 75 ? 'var(--brand-success)' : pct >= 50 ? 'var(--brand-warning)' : 'var(--brand-danger)');
  return (
    <div>
      {showLabel && (
        <div className="progress-label">
          <span>{label}</span>
          <strong style={{ color: c }}>{pct.toFixed(1)}%</strong>
        </div>
      )}
      <div className="progress-bar-container">
        <div className="progress-bar" style={{ width: `${pct}%`, background: c }} />
      </div>
    </div>
  );
};

/* ── Stat Card ── */
export const StatCard = ({ icon, label, value, color = 'var(--brand-primary)', onClick, trend, delay }) => (
  <div
    className={`stat-card animate-fade-up ${onClick ? 'clickable' : ''}`}
    style={{ '--sc': color, animationDelay: delay || '0s' }}
    onClick={onClick}
  >
    <div className="stat-icon" style={{ background: color + '1a' }}>{icon}</div>
    <div className="stat-value">{value}</div>
    <div className="stat-label">{label}</div>
    {trend && <div className="stat-trend">{trend}</div>}
  </div>
);

/* ── Modal ── */
export const Modal = ({ open, onClose, title, children, footer, size }) => {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal ${size ? 'modal-' + size : ''}`}>
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          {onClose && <button className="modal-close" onClick={onClose}>✕</button>}
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
};

/* ── Search Input ── */
export const SearchInput = ({ value, onChange, placeholder = 'Search…', style }) => (
  <div className="search-bar" style={style}>
    <span className="search-icon">🔍</span>
    <input
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
    />
    {value && (
      <button
        onClick={() => onChange('')}
        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-tertiary)', fontSize: 13, padding: 0, flexShrink: 0 }}
      >✕</button>
    )}
  </div>
);

/* ── Avatar ── */
export const Avatar = ({ src, photo, name, size = 'md', color, bg }) => {
  const sizes = { xs: 'avatar-xs', sm: 'avatar-sm', md: '', lg: 'avatar-lg', xl: 'avatar-xl', '2xl': 'avatar-2xl' };
  const imgSrc = src || photo;
  const bgStyle = bg || color || 'var(--brand-primary)';
  return (
    <div className={`avatar ${sizes[size] || ''}`} style={{ background: bgStyle }}>
      {imgSrc ? <img src={imgSrc} alt={name || ''} /> : (name?.charAt(0) || '?').toUpperCase()}
    </div>
  );
};

/* ── Skeleton Loader ── */
export const Skeleton = ({ width, height = 16, borderRadius }) => (
  <div
    className="skeleton"
    style={{ width: width || '100%', height, borderRadius: borderRadius || 'var(--r-md)' }}
  />
);

/* ── Card Section ── */
export const CardSection = ({ title, subtitle, action, children, style }) => (
  <div className="card animate-fade-up" style={style}>
    {(title || action) && (
      <div className="card-header">
        <div>
          {title && <div className="card-title">{title}</div>}
          {subtitle && <div className="card-subtitle">{subtitle}</div>}
        </div>
        {action}
      </div>
    )}
    {children}
  </div>
);

/* ── Confirm Dialog ── */
export const ConfirmModal = ({ open, onClose, onConfirm, title, message, confirmText = 'Confirm', danger = false }) => (
  <Modal
    open={open}
    onClose={onClose}
    title={title || 'Confirm Action'}
    size="sm"
    footer={
      <>
        <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
        <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>{confirmText}</button>
      </>
    }
  >
    <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{message}</p>
  </Modal>
);

/* ── Card wrapper component (used by HodDashboard, LeaveRequests etc) ── */
export const Card = ({ title, subtitle, actions, children, style, className }) => (
  <div className={`card animate-fade-up ${className || ''}`} style={style}>
    {(title || actions) && (
      <div className="card-header">
        <div>
          {title && <div className="card-title">{title}</div>}
          {subtitle && <div className="card-subtitle">{subtitle}</div>}
        </div>
        {actions && <div style={{ display:'flex', alignItems:'center', gap:8, flexShrink:0 }}>{actions}</div>}
      </div>
    )}
    {children}
  </div>
);

/* ── Tabs component (renders tab buttons, calls onChange with selected value) ── */
export const Tabs = ({ tabs, active, onChange }) => (
  <div className="tabs">
    {tabs.map(t => {
      const val   = typeof t === 'string' ? t : t.value;
      const label = typeof t === 'string' ? t.charAt(0).toUpperCase() + t.slice(1) : t.label;
      const icon  = typeof t === 'object' ? t.icon : null;
      return (
        <button
          key={val}
          className={`tab-btn ${active === val ? 'active' : ''}`}
          onClick={() => onChange(val)}
        >
          {icon && <span style={{ marginRight:4 }}>{icon}</span>}
          {label}
        </button>
      );
    })}
  </div>
);

/* ── TableWrapper — scrollable table container ── */
export const TableWrapper = ({ children }) => (
  <div className="table-wrapper">{children}</div>
);
