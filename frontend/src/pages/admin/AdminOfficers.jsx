import React, { useState, useEffect } from 'react';
import { fetchAllUsers, setUserActiveStatus, deleteUserAccount } from '../../services/reconciliation';
import { Users, Search, RefreshCw, AlertCircle, UserCheck, UserX, Trash2, Mail, ShieldAlert } from 'lucide-react';

const AdminOfficers = () => {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Filters & Search
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('OFFICER'); // Default to OFFICERS
  const [statusFilter, setStatusFilter] = useState('ALL');

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const data = await fetchAllUsers();
      setUsers(data || []);
    } catch (e) {
      console.error('Failed to load system users list', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleToggleActive = async (userId, currentActive) => {
    const actionName = currentActive ? 'disable' : 'enable';
    if (!window.confirm(`Are you sure you want to ${actionName} this user account?`)) return;
    
    try {
      await setUserActiveStatus(userId, !currentActive);
      alert(`User account ${actionName}d successfully.`);
      loadUsers();
    } catch (e) {
      alert('Failed to change user status. Check permissions.');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('WARNING: Deleting this user is permanent and cannot be undone. Proceed?')) return;

    try {
      await deleteUserAccount(userId);
      alert('User account deleted successfully.');
      loadUsers();
    } catch (e) {
      alert('Failed to delete user account. Check dependency conditions.');
    }
  };

  // Filter Logic
  const filteredUsers = users
    .filter(u => {
      // Search email, firstName, lastName
      if (!search.trim()) return true;
      const term = search.toLowerCase().trim();
      return (
        u.email.toLowerCase().includes(term) ||
        (u.firstName && u.firstName.toLowerCase().includes(term)) ||
        (u.lastName && u.lastName.toLowerCase().includes(term))
      );
    })
    .filter(u => {
      if (roleFilter === 'ALL') return true;
      return u.role === roleFilter;
    })
    .filter(u => {
      if (statusFilter === 'ALL') return true;
      const isActive = statusFilter === 'ACTIVE';
      return u.isActive === isActive;
    });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Title block */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Users size={28} color="var(--primary)" /> Officer Directory & Control
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Modify authorization groups, revoke logins, and manage active status logs for officer entities.
          </p>
        </div>
        <div>
          <button className="secondary" onClick={loadUsers} title="Reload users list">
            <RefreshCw size={16} /> Refresh Directory
          </button>
        </div>
      </div>

      {/* Filter Parameters */}
      <div className="glass-panel" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', padding: '1rem' }}>
        {/* Search Input */}
        <div style={{ position: 'relative', flexGrow: 1, minWidth: '240px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-tertiary)' }} />
          <input 
            type="text" 
            placeholder="Search email, name..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: '2.5rem' }}
          />
        </div>

        {/* Role Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '180px' }}>
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} style={{ padding: '0.6rem' }}>
            <option value="ALL">All Roles</option>
            <option value="OFFICER">Officers Only</option>
            <option value="ADMIN">Administrators Only</option>
            <option value="CUSTOMER">Customers Only</option>
          </select>
        </div>

        {/* Status Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '180px' }}>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '0.6rem' }}>
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active Accounts</option>
            <option value="DISABLED">Disabled Accounts</option>
          </select>
        </div>
      </div>

      {/* Main user list table */}
      <div className="glass-panel" style={{ padding: 0, overflow: 'hidden' }}>
        {isLoading ? (
          <div style={{ padding: '4rem', textAlign: 'center' }}>
            <div className="skeleton" style={{ width: '80px', height: '80px', borderRadius: '50%', margin: '0 auto 1.5rem' }} />
            <div className="skeleton" style={{ width: '200px', height: '20px', margin: '0 auto 0.5rem' }} />
            <div className="skeleton" style={{ width: '150px', height: '14px', margin: '0 auto' }} />
          </div>
        ) : filteredUsers.length === 0 ? (
          <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
            <AlertCircle size={48} style={{ margin: '0 auto 1rem', color: 'var(--text-tertiary)' }} />
            <h3>No Profiles Found</h3>
            <p style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>No user profiles match the selected filtering rules.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Profile Name</th>
                  <th>Email Address</th>
                  <th>System Role</th>
                  <th>Account State</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 600 }}>
                      {u.firstName || ''} {u.lastName || ''}
                      {(!u.firstName && !u.lastName) && 'User Account'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Mail size={14} color="var(--text-tertiary)" />
                        <span>{u.email}</span>
                      </div>
                    </td>
                    <td>
                      <span className="status-badge" style={{ 
                        background: u.role === 'ADMIN' ? 'var(--danger-light)' : 'var(--primary-light)', 
                        color: u.role === 'ADMIN' ? 'var(--danger)' : 'var(--primary)' 
                      }}>
                        {u.role}
                      </span>
                    </td>
                    <td>
                      <span className={`status-badge ${u.isActive ? 'status-success' : 'status-failed'}`}>
                        {u.isActive ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button 
                          onClick={() => handleToggleActive(u.id, u.isActive)}
                          className={u.isActive ? 'danger' : 'accent'}
                          style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem', borderRadius: '6px' }}
                        >
                          {u.isActive ? <UserX size={12} /> : <UserCheck size={12} />}
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button 
                          onClick={() => handleDeleteUser(u.id)}
                          className="secondary"
                          style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem', borderRadius: '6px', color: 'var(--danger)' }}
                        >
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};

export default AdminOfficers;
