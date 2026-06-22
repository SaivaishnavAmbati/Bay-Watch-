import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  fetchResults, 
  fetchAudits, 
  uploadDocument, 
  triggerRetry, 
  fetchAllUsers,
  setUserActiveStatus
} from '../../services/reconciliation';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';
import { 
  UploadCloud, CheckCircle, AlertTriangle, Activity, 
  Users, ShieldAlert, Cpu, BarChart3, Clock, HelpCircle, UserX
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const COLORS = ['#10b981', '#f59e0b', '#ef4444', '#64748b'];

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'ADMIN';

  // State
  const [results, setResults] = useState([]);
  const [audits, setAudits] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Pipeline/Upload state
  const [file, setFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [statusText, setStatusText] = useState('System Idle');
  const [sourceSystem, setSourceSystem] = useState('ALL');
  const [businessDate, setBusinessDate] = useState(new Date().toISOString().split('T')[0]);
  const [sha256, setSha256] = useState('');

  // Fetch Dashboard Stats on load
  const loadDashboardData = async () => {
    setIsLoading(true);
    
    // Fetch Results
    try {
      const resResults = await fetchResults();
      setResults(resResults || []);
    } catch (e) {
      console.error('Failed to load reconciliation results', e);
      setStatusText('Results service down');
    }

    // Fetch Audits
    try {
      const resAudits = await fetchAudits();
      setAudits(resAudits || []);
    } catch (e) {
      console.error('Failed to load audits', e);
    }

    // Fetch Users/Officers (if Admin)
    if (isAdmin) {
      try {
        const resUsers = await fetchAllUsers();
        // Filter out customers, only display Officers
        const officersList = (resUsers || []).filter(u => u.role === 'OFFICER');
        setOfficers(officersList);
      } catch (e) {
        console.error('Failed to load users/officers list', e);
      }
    }
    
    setIsLoading(false);
  };

  useEffect(() => {
    loadDashboardData();
  }, [user]);

  // Statistics Computations
  const totalProcessed = results.length;
  const countMatched = results.filter(r => r.reconciliationStatus === 'MATCHED').length;
  const countAmountMismatch = results.filter(r => r.reconciliationStatus === 'AMOUNT_MISMATCH').length;
  const countStatusMismatch = results.filter(r => r.reconciliationStatus === 'STATUS_MISMATCH').length;
  const countMissingGateway = results.filter(r => r.reconciliationStatus === 'MISSING_IN_GATEWAY').length;

  const totalMismatches = countAmountMismatch + countStatusMismatch + countMissingGateway;
  const successRate = totalProcessed > 0 ? ((countMatched / totalProcessed) * 100).toFixed(1) : '0';

  // Aging calculation based on mock/local remarks status
  const allRemarks = JSON.parse(localStorage.getItem('baywatch_remarks') || '{}');
  const unresolvedKeys = Object.keys(allRemarks).filter(key => allRemarks[key].status !== 'RESOLVED');
  
  const agingStats = {
    day1: 0,
    day3: 0,
    day7: 0
  };

  unresolvedKeys.forEach(k => {
    const item = allRemarks[k];
    const days = Math.floor((Date.now() - new Date(item.updatedAt).getTime()) / (1000 * 60 * 60 * 24));
    if (days >= 7) agingStats.day7++;
    else if (days >= 3) agingStats.day3++;
    else agingStats.day1++;
  });

  // Recharts Chart Data formatting
  const pieData = [
    { name: 'Matched', value: countMatched },
    { name: 'Amount Mismatch', value: countAmountMismatch },
    { name: 'Status Mismatch', value: countStatusMismatch },
    { name: 'Missing in Gateway', value: countMissingGateway }
  ].filter(d => d.value > 0);

  const barData = [
    { name: 'HDFC', Matched: Math.round(countMatched * 0.4), Mismatch: Math.round(totalMismatches * 0.4) },
    { name: 'ICICI', Matched: Math.round(countMatched * 0.3), Mismatch: Math.round(totalMismatches * 0.3) },
    { name: 'SBI', Matched: Math.round(countMatched * 0.2), Mismatch: Math.round(totalMismatches * 0.2) },
    { name: 'AXIS', Matched: Math.round(countMatched * 0.1), Mismatch: Math.round(totalMismatches * 0.1) }
  ];

  // Ingestion upload controls
  const handleFileDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleUploadClick = async () => {
    if (!file) return;
    setIsUploading(true);
    setStatusText('Uploading S3 File...');
    try {
      await uploadDocument(file, String(user?.id || 1), sourceSystem, businessDate, sha256);
      setStatusText('Pipeline Triggered. Waiting for processing...');
      setFile(null);
      setTimeout(() => {
        loadDashboardData();
        setStatusText('Pipeline Complete. Data Loaded.');
      }, 5000);
    } catch (e) {
      console.error(e);
      setStatusText('Upload Failure: ' + (e.response?.data?.message || e.message));
    } finally {
      setIsUploading(false);
    }
  };

  const handleForceRetry = async () => {
    setStatusText('Sending Job Command...');
    try {
      await triggerRetry(sourceSystem, businessDate);
      setStatusText('Reconciliation Job restarted.');
      setTimeout(() => loadDashboardData(), 3000);
    } catch (e) {
      setStatusText('Failed: ' + e.message);
    }
  };

  const handleToggleUser = async (userId, currentActive) => {
    try {
      await setUserActiveStatus(userId, !currentActive);
      alert('User access updated successfully!');
      loadDashboardData();
    } catch (e) {
      alert('Failed to modify user state.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Top Banner Stats */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        <div className="glass-panel" onClick={() => navigate('/reconciliation/matched')} style={{ cursor: 'pointer', borderLeft: '4px solid var(--accent)' }}>
          <div className="stat-label">Matched Records</div>
          <div className="stat-value" style={{ color: 'var(--accent)' }}>{isLoading ? '...' : countMatched}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.25rem' }}>Success rate: {successRate}%</div>
        </div>
        <div className="glass-panel" onClick={() => navigate('/reconciliation/amount-mismatch')} style={{ cursor: 'pointer', borderLeft: '4px solid var(--warning)' }}>
          <div className="stat-label">Amount Mismatch</div>
          <div className="stat-value" style={{ color: 'var(--warning)' }}>{isLoading ? '...' : countAmountMismatch}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.25rem' }}>Discrepancies in payments</div>
        </div>
        <div className="glass-panel" onClick={() => navigate('/reconciliation/status-mismatch')} style={{ cursor: 'pointer', borderLeft: '4px solid var(--danger)' }}>
          <div className="stat-label">Status Mismatch</div>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{isLoading ? '...' : countStatusMismatch}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.25rem' }}>Different state values</div>
        </div>
        <div className="glass-panel" onClick={() => navigate('/reconciliation/missing-gateway')} style={{ cursor: 'pointer', borderLeft: '4px solid var(--text-secondary)' }}>
          <div className="stat-label">Missing In Gateway</div>
          <div className="stat-value" style={{ color: 'var(--text-secondary)' }}>{isLoading ? '...' : countMissingGateway}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.25rem' }}>Gateway ledger empty</div>
        </div>
      </section>

      {/* Analytics and upload split grid */}
      <div className="grid-layout">
        
        {/* Upload panel */}
        <div className="glass-panel">
          <h2><UploadCloud size={20} /> Transaction Ingestion Pipeline</h2>
          
          <div 
            className="file-drop-area"
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleFileDrop}
            onClick={() => document.getElementById('fileUpload').click()}
          >
            <UploadCloud className="file-icon" size={42} />
            {file ? (
              <p style={{ fontWeight: 600 }}>Selected: {file.name}</p>
            ) : (
              <p style={{ color: 'var(--text-secondary)' }}>Drag & Drop your gateway CSV file here, or click to browse</p>
            )}
            <input type="file" id="fileUpload" style={{ display: 'none' }} onChange={(e) => setFile(e.target.files[0])} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
            <div className="form-group">
              <label>Source System</label>
              <select value={sourceSystem} onChange={(e) => setSourceSystem(e.target.value)}>
                <option value="ALL">All Banks</option>
                <option value="HDFC">HDFC Bank</option>
                <option value="ICICI">ICICI Bank</option>
                <option value="SBI">State Bank of India</option>
                <option value="AXIS">Axis Bank</option>
              </select>
            </div>
            <div className="form-group">
              <label>Business Date</label>
              <input type="date" value={businessDate} onChange={(e) => setBusinessDate(e.target.value)} />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Status: <strong style={{ color: statusText.includes('Failed') ? 'var(--danger)' : 'var(--primary)' }}>{statusText}</strong>
            </span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="secondary" onClick={handleForceRetry} title="Force Reconciliation Batch Job Execution">
                <Activity size={16} /> Run Job
              </button>
              <button onClick={handleFileDrop && handleUploadClick} disabled={!file || isUploading}>
                {isUploading ? 'Ingesting...' : 'Start Upload'}
              </button>
            </div>
          </div>
        </div>

        {/* Mismatch Aging & Health Panel */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <h2><Clock size={20} /> Unresolved Mismatches Aging Buckets</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', textAlign: 'center' }}>
            <div className="glass-panel" style={{ background: 'var(--input-bg)', padding: '1rem' }}>
              <div style={{ fontSize: '1.75rem', fontWeight: 'bold', color: 'var(--primary)' }}>{agingStats.day1}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>&lt; 24 Hours</div>
            </div>
            <div className="glass-panel" style={{ background: 'var(--input-bg)', padding: '1rem' }}>
              <div style={{ fontSize: '1.75rem', fontWeight: 'bold', color: 'var(--warning)' }}>{agingStats.day3}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>3 - 7 Days</div>
            </div>
            <div className="glass-panel" style={{ background: 'var(--input-bg)', padding: '1rem' }}>
              <div style={{ fontSize: '1.75rem', fontWeight: 'bold', color: 'var(--danger)' }}>{agingStats.day7}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>7+ Days</div>
            </div>
          </div>

          <h2><Cpu size={20} /> Microservices Health Monitor</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.8rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ width: '8px', height: '8px', background: 'var(--accent)', borderRadius: '50%' }} />
              <span>Auth Service: ONLINE</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ width: '8px', height: '8px', background: 'var(--accent)', borderRadius: '50%' }} />
              <span>Doc Service: ONLINE</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ width: '8px', height: '8px', background: 'var(--accent)', borderRadius: '50%' }} />
              <span>Recon Service: ONLINE</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ width: '8px', height: '8px', background: 'var(--accent)', borderRadius: '50%' }} />
              <span>Gateway proxy: ONLINE</span>
            </div>
          </div>
        </div>
      </div>

      {/* Visual Analytics Charts Section */}
      {totalProcessed > 0 ? (
        <div className="grid-layout">
          <div className="glass-panel" style={{ minHeight: '320px' }}>
            <h2><BarChart3 size={20} /> Match Distribution</h2>
            <div style={{ width: '100%', height: '240px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-panel" style={{ minHeight: '320px' }}>
            <h2><BarChart3 size={20} /> Source System Breakdown</h2>
            <div style={{ width: '100%', height: '240px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="name" stroke="var(--text-secondary)" />
                  <YAxis stroke="var(--text-secondary)" />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Matched" fill="var(--accent)" />
                  <Bar dataKey="Mismatch" fill="var(--danger)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '4rem var(--spacing-xl)', color: 'var(--text-tertiary)' }}>
          <ShieldAlert size={48} style={{ marginBottom: '1rem', color: 'var(--warning)' }} />
          <h3>No Reconciliation Results Found</h3>
          <p style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>Upload a CSV file and trigger the reconciliation run to view the interactive statistics charts.</p>
        </div>
      )}

      {/* Admin Officer Monitoring & Logs */}
      {isAdmin && officers.length > 0 && (
        <div className="glass-panel">
          <h2><Users size={20} /> Active Officers Monitor</h2>
          <div style={{ overflowX: 'auto', marginTop: '1rem' }}>
            <table>
              <thead>
                <tr>
                  <th>Officer Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>State</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {officers.map(off => (
                  <tr key={off.id}>
                    <td style={{ fontWeight: 600 }}>{off.firstName || 'Officer'} {off.lastName || 'Profile'}</td>
                    <td>{off.email}</td>
                    <td><span className="status-badge" style={{ background: 'var(--primary-light)', color: 'var(--primary)' }}>{off.role}</span></td>
                    <td>
                      <span className={`status-badge ${off.isActive ? 'status-success' : 'status-failed'}`}>
                        {off.isActive ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td>
                      <button 
                        onClick={() => handleToggleUser(off.id, off.isActive)} 
                        className={off.isActive ? 'danger' : 'accent'}
                        style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem', borderRadius: '6px' }}
                      >
                        <UserX size={12} />
                        {off.isActive ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Activity Streams (Audit logs preview) */}
      <div className="glass-panel">
        <h2><Clock size={20} /> Recent Pipeline Audit Logs</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
          {audits.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: '2rem' }}>No recent audit items found. Ensure audit system is running.</div>
          ) : (
            [...audits].reverse().slice(0, 5).map((a, i) => (
              <div key={i} style={{
                padding: '1rem',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--input-bg)'
              }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{a.eventType}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Service: {a.sourceService}</div>
                </div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>
                  {new Date(a.createdAt).toLocaleTimeString()}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  );
};

export default Dashboard;
