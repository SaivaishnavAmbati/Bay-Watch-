import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Sun, Moon, Bell, User, LogOut } from 'lucide-react';

const Header = () => {
  const { user, theme, toggleTheme, logout } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([
    { id: 1, text: 'File Upload success (gateway-transactions-upload-10000.csv)', unread: true },
    { id: 2, text: 'Reconciliation Job reconciliationJob completed successfully.', unread: false }
  ]);

  const markAllRead = () => {
    setNotifications(notifications.map(n => ({ ...n, unread: false })));
  };

  const unreadCount = notifications.filter(n => n.unread).length;

  return (
    <header style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '1rem 2rem',
      background: 'var(--panel-bg)',
      backdropFilter: 'blur(10px)',
      borderBottom: '1px solid var(--border-color)',
      position: 'sticky',
      top: 0,
      zIndex: 100
    }}>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <h1 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-primary)' }}>
          Reconciliation Panel
        </h1>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>
          Role: <strong style={{ color: 'var(--primary)' }}>{user?.role}</strong>
        </span>
      </div>

      <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center' }}>
        {/* Theme Toggle */}
        <button 
          onClick={toggleTheme} 
          className="secondary"
          style={{ padding: '0.5rem', borderRadius: '50%', boxShadow: 'none' }}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {theme === 'dark' ? <Sun size={18} color="var(--warning)" /> : <Moon size={18} color="var(--primary)" />}
        </button>

        {/* Notification Bell */}
        <div style={{ position: 'relative' }}>
          <button 
            className="secondary" 
            onClick={() => setShowNotifications(!showNotifications)}
            style={{ padding: '0.5rem', borderRadius: '50%', boxShadow: 'none', position: 'relative' }}
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute',
                top: '2px',
                right: '2px',
                width: '8px',
                height: '8px',
                background: 'var(--danger)',
                borderRadius: '50%'
              }} />
            )}
          </button>

          {showNotifications && (
            <div className="glass-panel" style={{
              position: 'absolute',
              top: '45px',
              right: 0,
              width: '320px',
              padding: '1rem',
              zIndex: 200,
              boxShadow: 'var(--shadow-lg)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Notifications</span>
                {unreadCount > 0 && (
                  <span 
                    onClick={markAllRead} 
                    style={{ fontSize: '0.75rem', color: 'var(--primary)', cursor: 'pointer', fontWeight: 500 }}
                  >
                    Mark read
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '200px', overflowY: 'auto' }}>
                {notifications.map(n => (
                  <div key={n.id} style={{
                    padding: '0.5rem',
                    borderRadius: '6px',
                    fontSize: '0.8rem',
                    background: n.unread ? 'var(--primary-light)' : 'transparent',
                    borderBottom: '1px solid var(--border-color)',
                    color: n.unread ? 'var(--text-primary)' : 'var(--text-secondary)'
                  }}>
                    {n.text}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Card & LogOut */}
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', borderLeft: '1px solid var(--border-color)', paddingLeft: '1.25rem' }}>
          <div style={{ textAlign: 'right', display: 'none', md: 'block' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>{user?.email}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>ID: #{user?.id}</div>
          </div>
          <button 
            onClick={logout} 
            className="danger" 
            style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
