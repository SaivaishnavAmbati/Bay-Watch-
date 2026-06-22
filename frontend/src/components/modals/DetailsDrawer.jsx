import React, { useState, useEffect } from 'react';
import { X, CheckCircle, AlertTriangle, User, MessageSquare } from 'lucide-react';
import { fetchAllUsers } from '../../services/reconciliation';

const DetailsDrawer = ({ transaction, onClose, onSaveRemarks }) => {
  const [remarks, setRemarks] = useState('');
  const [investigationStatus, setInvestigationStatus] = useState('PENDING');
  const [assignedTo, setAssignedTo] = useState('');
  const [officers, setOfficers] = useState([]);

  // Fetch officers list on mount
  useEffect(() => {
    const loadOfficers = async () => {
      try {
        const users = await fetchAllUsers();
        const officersList = (users || []).filter(u => u.role === 'OFFICER');
        setOfficers(officersList);
      } catch (e) {
        console.error('Failed to load officers for assignment selection', e);
      }
    };
    loadOfficers();
  }, []);

  // Load existing remarks/status from localStorage on mount/txn change
  useEffect(() => {
    if (!transaction) return;
    const allRemarks = JSON.parse(localStorage.getItem('baywatch_remarks') || '{}');
    const existing = allRemarks[transaction.txnId] || {};
    setRemarks(existing.remarks || '');
    setInvestigationStatus(existing.status || 'PENDING');
    setAssignedTo(existing.assignedTo || '');
  }, [transaction]);

  if (!transaction) return null;

  const handleSave = (e) => {
    e.preventDefault();
    const allRemarks = JSON.parse(localStorage.getItem('baywatch_remarks') || '{}');
    allRemarks[transaction.txnId] = {
      remarks,
      status: investigationStatus,
      assignedTo,
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem('baywatch_remarks', JSON.stringify(allRemarks));
    
    // Publish audit event in audit log (client-side log simulation or notify table refresh)
    if (onSaveRemarks) {
      onSaveRemarks(transaction.txnId, allRemarks[transaction.txnId]);
    }
    alert('Remarks and status updated successfully!');
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'MATCHED': return 'status-success';
      case 'AMOUNT_MISMATCH': return 'status-failed';
      case 'STATUS_MISMATCH': return 'status-failed';
      case 'MISSING_IN_GATEWAY': return 'status-warning';
      default: return '';
    }
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer" onClick={(e) => e.stopPropagation()} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        
        {/* Drawer Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
          <div>
            <h2 style={{ border: 'none', margin: 0, padding: 0 }}>Transaction Details</h2>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)' }}>ID: {transaction.txnId}</span>
          </div>
          <button className="secondary" onClick={onClose} style={{ padding: '0.5rem', borderRadius: '50%' }}>
            <X size={18} />
          </button>
        </div>

        {/* Status Alert Banner */}
        <div className="glass-panel" style={{
          background: 'var(--input-bg)',
          borderLeft: '4px solid ' + (transaction.reconciliationStatus === 'MATCHED' ? 'var(--accent)' : 'var(--danger)'),
          display: 'flex',
          gap: '1rem',
          alignItems: 'center'
        }}>
          {transaction.reconciliationStatus === 'MATCHED' 
            ? <CheckCircle color="var(--accent)" size={24} /> 
            : <AlertTriangle color="var(--danger)" size={24} />
          }
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>
              Reconciliation: <span className={`status-badge ${getStatusClass(transaction.reconciliationStatus)}`}>{transaction.reconciliationStatus}</span>
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              {transaction.mismatchReason || 'Transaction data matches correctly across systems.'}
            </div>
          </div>
        </div>

        {/* Ledger Comparison Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          {/* Bank Ledger */}
          <div className="glass-panel" style={{ padding: '1rem' }}>
            <h4 style={{ color: 'var(--primary)', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '0.75rem', fontSize: '0.9rem' }}>
              Bank Ledger (HDFC)
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.85rem' }}>
              <div><strong>Amount:</strong> ${transaction.bankAmount || 'N/A'}</div>
              <div><strong>Status:</strong> {transaction.bankStatus || 'N/A'}</div>
              <div><strong>System:</strong> {transaction.sourceSystem || 'N/A'}</div>
            </div>
          </div>

          {/* Gateway Ledger */}
          <div className="glass-panel" style={{ padding: '1rem' }}>
            <h4 style={{ color: 'var(--accent)', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '0.75rem', fontSize: '0.9rem' }}>
              Gateway Ledger
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.85rem' }}>
              <div><strong>Amount:</strong> {transaction.gatewayStatus ? `$${transaction.bankAmount || 'N/A'}` : 'N/A'}</div>
              <div><strong>Status:</strong> {transaction.gatewayStatus || 'MISSING'}</div>
              <div><strong>System:</strong> Payment Gateway</div>
            </div>
          </div>
        </div>

        {/* Details & Discrepancies */}
        <div className="glass-panel" style={{ padding: '1rem', fontSize: '0.85rem' }}>
          <h4 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '0.75rem' }}>Metadata Details</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div><strong>Reconciled At:</strong> {new Date(transaction.reconciledAt).toLocaleString()}</div>
            <div><strong>Batch Job Name:</strong> reconciliationJob</div>
          </div>
        </div>

        {/* Remarks & Actions Form */}
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flexGrow: 1 }}>
          <h3 style={{ fontSize: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
            <MessageSquare size={16} style={{ verticalAlign: 'middle', marginRight: '0.25rem' }} /> Officer Review Panel
          </h3>

          <div className="form-group">
            <label htmlFor="assignedTo">Assign To Officer</label>
            <select id="assignedTo" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
              <option value="">-- Select Officer --</option>
              {officers.map(off => {
                const fullName = `${off.firstName || ''} ${off.lastName || ''}`.trim() || off.email;
                return (
                  <option key={off.id} value={fullName}>
                    {fullName}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="investigationStatus">Investigation Status</label>
            <select id="investigationStatus" value={investigationStatus} onChange={(e) => setInvestigationStatus(e.target.value)}>
              <option value="PENDING">Pending Investigation</option>
              <option value="UNDER_INVESTIGATION">Under Active Review</option>
              <option value="RESOLVED">Resolved / Reconciled</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="remarks">Investigation Remarks</label>
            <textarea
              id="remarks"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Input audit remarks, corrections, or adjustments..."
              rows={4}
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                background: 'var(--input-bg)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                color: 'var(--text-primary)',
                resize: 'vertical',
                outline: 'none'
              }}
            />
          </div>

          <button type="submit" style={{ width: '100%', justifyContent: 'center', marginTop: 'auto' }}>
            Save Investigation Data
          </button>
        </form>

      </div>
    </div>
  );
};

export default DetailsDrawer;
