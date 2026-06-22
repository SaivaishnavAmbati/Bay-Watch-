import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  LifeBuoy, 
  CheckCircle, 
  AlertTriangle, 
  ShieldCheck, 
  FileText, 
  Users, 
  FileSpreadsheet,
  AlertCircle
} from 'lucide-react';

const Sidebar = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const linkStyle = ({ isActive }) => ({
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.85rem 1.25rem',
    color: isActive ? 'var(--primary)' : 'var(--text-secondary)',
    background: isActive ? 'var(--sidebar-active-bg)' : 'transparent',
    borderLeft: isActive ? '3px solid var(--primary)' : '3px solid transparent',
    borderRadius: '0 8px 8px 0',
    textDecoration: 'none',
    fontWeight: isActive ? 600 : 500,
    fontSize: '0.95rem',
    transition: 'all var(--transition-fast)'
  });

  return (
    <aside style={{
      width: '260px',
      background: 'var(--sidebar-bg)',
      borderRight: '1px solid var(--border-color)',
      display: 'flex',
      flexDirection: 'column',
      minHeight: '100vh',
      flexShrink: 0
    }}>
      {/* Brand Logo */}
      <div style={{
        padding: '2rem 1.5rem',
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem'
      }}>
        <LifeBuoy size={28} color="var(--primary)" style={{ animation: 'spin 12s linear infinite' }} />
        <span style={{
          fontSize: '1.5rem',
          fontWeight: 800,
          background: 'linear-gradient(to right, var(--primary), var(--accent))',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          fontFamily: 'var(--font-primary)',
          letterSpacing: '-0.02em'
        }}>
          BayWatch
        </span>
      </div>

      {/* Nav Menu */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', padding: '1.5rem 0', flexGrow: 1 }}>
        <div style={{ padding: '0 1.25rem 0.5rem', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-tertiary)', fontWeight: 700 }}>
          Core Operations
        </div>
        <NavLink to="/dashboard" style={linkStyle}>
          <FileText size={18} /> Dashboard
        </NavLink>
        <NavLink to="/reports" style={linkStyle}>
          <FileSpreadsheet size={18} /> Reports Center
        </NavLink>

        <div style={{ padding: '1.5rem 1.25rem 0.5rem', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-tertiary)', fontWeight: 700 }}>
          Reconciliation Mappings
        </div>
        <NavLink to="/reconciliation/matched" style={linkStyle}>
          <CheckCircle size={18} color="var(--accent)" /> Matched
        </NavLink>
        <NavLink to="/reconciliation/amount-mismatch" style={linkStyle}>
          <AlertTriangle size={18} color="var(--warning)" /> Amount Mismatches
        </NavLink>
        <NavLink to="/reconciliation/status-mismatch" style={linkStyle}>
          <AlertCircle size={18} color="var(--danger)" /> Status Mismatches
        </NavLink>
        <NavLink to="/reconciliation/missing-gateway" style={linkStyle}>
          <AlertTriangle size={18} color="var(--text-tertiary)" /> Missing In Gateway
        </NavLink>

        {isAdmin && (
          <>
            <div style={{ padding: '1.5rem 1.25rem 0.5rem', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-tertiary)', fontWeight: 700 }}>
              Administration
            </div>
            <NavLink to="/admin/officers" style={linkStyle}>
              <Users size={18} /> Monitor Officers
            </NavLink>
            <NavLink to="/admin/logs" style={linkStyle}>
              <ShieldCheck size={18} /> System Audit Logs
            </NavLink>
          </>
        )}
      </nav>
      
      <div style={{
        padding: '1.5rem',
        borderTop: '1px solid var(--border-color)',
        fontSize: '0.75rem',
        color: 'var(--text-tertiary)',
        textAlign: 'center'
      }}>
        BayWatch Operations v1.0
      </div>
    </aside>
  );
};

export default Sidebar;
