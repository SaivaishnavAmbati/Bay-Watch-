import React, { useState, useEffect } from 'react';
import { UploadCloud, CheckCircle, AlertTriangle, FileText, Database, Activity, ShieldCheck, Download, Lock, User, LifeBuoy, Mail, ArrowRight, Key } from 'lucide-react';
import axios from 'axios';
import './index.css';

// Gateway URL
const API_BASE = 'http://localhost:8080';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [token, setToken] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);

  // Load token from localStorage on mount
  useEffect(() => {
    const savedToken = localStorage.getItem('jwt_token');
    if (savedToken) {
      setToken(savedToken);
      setIsLoggedIn(true);
    }
    setIsInitializing(false);
  }, []);

  // Axios interceptor for 401 Unauthorized
  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response && error.response.status === 401) {
          setIsLoggedIn(false);
          setToken(null);
          localStorage.removeItem('jwt_token');
          setAuthMode('LOGIN_PASSWORD');
        }
        return Promise.reject(error);
      }
    );
    return () => axios.interceptors.response.eject(interceptor);
  }, []);

  // --- Auth State ---
  // Modes: LOGIN_PASSWORD, LOGIN_OTP, REGISTER, VERIFY_OTP
  const [authMode, setAuthMode] = useState('LOGIN_PASSWORD');
  const [verifyContext, setVerifyContext] = useState(''); // 'LOGIN' or 'REGISTER'
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [otp, setOtp] = useState('');
  
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // --- Dashboard State ---
  const [file, setFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [status, setStatus] = useState('Idle');
  const [mismatches, setMismatches] = useState([]);
  const [audits, setAudits] = useState([]);
  const [sourceSystem, setSourceSystem] = useState('HDFC');
  const [businessDate, setBusinessDate] = useState(new Date().toISOString().split('T')[0]);
  const [sha256, setSha256] = useState('');

  // Fetch Data when Logged In
  useEffect(() => {
    if (isLoggedIn && token) {
      fetchMismatches();
      fetchAudits();
      
      const interval = setInterval(() => {
        fetchMismatches();
        fetchAudits();
      }, 10000);
      return () => clearInterval(interval);
    }
  }, [isLoggedIn, token]);

  const fetchMismatches = async () => {
    try {
      const res = await axios.get(`${API_BASE}/reconciliation/results`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data) setMismatches(res.data);
    } catch (error) {
      console.log('Could not fetch mismatches:', error);
    }
  };

  const fetchAudits = async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/audit`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data) setAudits(res.data);
    } catch (error) {
      console.log('Could not fetch audits');
    }
  };

  // --- Authentication Handlers ---

  const handleLoginPassword = async (e) => {
    e.preventDefault();
    setAuthError('');
    setIsLoading(true);
    try {
      const response = await axios.post(`${API_BASE}/auth/login/password`, { email, password });
      if (response.data && response.data.token) {
        const jwt = response.data.token;
        setToken(jwt);
        localStorage.setItem('jwt_token', jwt);
        setIsLoggedIn(true);
      } else {
        setAuthError('Invalid credentials.');
      }
    } catch (error) {
      setAuthError(error.response?.data?.message || 'Login Failed. Check credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setAuthError('');
    setIsLoading(true);
    try {
      await axios.post(`${API_BASE}/auth/register/send-otp`, {
        firstName,
        lastName,
        email,
        password,
        role: 'OFFICER'
      });
      setVerifyContext('REGISTER');
      setAuthMode('VERIFY_OTP');
      setAuthSuccess('OTP sent to your email! Please verify to complete registration.');
    } catch (error) {
      setAuthError(error.response?.data?.message || 'Registration failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoginOtpRequest = async (e) => {
    e.preventDefault();
    setAuthError('');
    setIsLoading(true);
    try {
      await axios.post(`${API_BASE}/auth/login/send-otp`, { email });
      setVerifyContext('LOGIN');
      setAuthMode('VERIFY_OTP');
      setAuthSuccess('OTP sent to your email! Please verify to login.');
    } catch (error) {
      setAuthError(error.response?.data?.message || 'Failed to send OTP.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setAuthError('');
    setIsLoading(true);
    try {
      const endpoint = verifyContext === 'REGISTER' 
        ? `${API_BASE}/auth/register/verify-otp` 
        : `${API_BASE}/auth/login/verify-otp`;
        
      const response = await axios.post(endpoint, { email, otp });
      
      if (response.data && response.data.token) {
        const jwt = response.data.token;
        setToken(jwt);
        localStorage.setItem('jwt_token', jwt);
        setIsLoggedIn(true);
      } else {
        setAuthError('Invalid response from server.');
      }
    } catch (error) {
      setAuthError(error.response?.data?.message || 'Invalid or expired OTP.');
    } finally {
      setIsLoading(false);
    }
  };

  // --- Dashboard Handlers ---

  const handleFileDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setIsUploading(true);
    setStatus('Uploading to Document Service...');
    
    let extractedUserId = '1';
    if (token) {
      try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        const decoded = JSON.parse(jsonPayload);
        if (decoded && decoded.userId) {
          extractedUserId = String(decoded.userId);
        }
      } catch (err) {
        console.error('Failed to parse JWT for userId:', err);
      }
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('userId', extractedUserId);
    formData.append('sourceSystem', sourceSystem);
    formData.append('businessDate', businessDate);
    if (sha256.trim()) {
      formData.append('sha256', sha256.trim());
    }

    try {
      await axios.post(`${API_BASE}/api/documents/upload`, formData, {
        headers: { 
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${token}`
        }
      });
      setStatus('File Uploaded. Ingestion Triggered (Kafka)...');
      setFile(null);
    } catch (error) {
      console.error(error);
      setStatus('Upload Failed: ' + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const triggerRetry = async () => {
    setStatus('Triggering retry via Orchestrator...');
    try {
      const paramsStr = encodeURIComponent(JSON.stringify({ timestamp: Date.now() }));
      await axios.post(`${API_BASE}/api/orchestrator/retry?jobName=reconciliationJob&parameters=${paramsStr}`, null, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStatus('Retry Command Sent');
    } catch (error) {
      setStatus('Retry Failed: ' + error.message);
    }
  };

  const downloadReport = async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/reports/mismatches/csv`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'mismatches.csv');
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (error) {
      console.error('Download failed', error);
      alert('Download failed. Ensure Reporting Service is running.');
    }
  };

  // --- RENDER ---

  if (isInitializing) return null;

  if (!isLoggedIn) {
    return (
      <div className="dashboard-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <div className="glass-panel" style={{ maxWidth: '450px', width: '100%', padding: '2.5rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div className="logo" style={{ justifyContent: 'center', fontSize: '2.5rem' }}>
              <LifeBuoy size={48} color="var(--primary)" />
              BayWatch
            </div>
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem' }}>Officer Portal</p>
          </div>
          
          {authSuccess && <div style={{ background: 'rgba(16, 185, 129, 0.1)', color: 'var(--accent)', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem', fontSize: '0.875rem' }}>{authSuccess}</div>}
          {authError && <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem', fontSize: '0.875rem' }}>{authError}</div>}

          {/* LOGIN PASSWORD */}
          {authMode === 'LOGIN_PASSWORD' && (
            <form onSubmit={handleLoginPassword}>
              <div className="form-group">
                <label htmlFor="loginEmail">Email Address</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                  <input type="email" id="loginEmail" name="email" required value={email} onChange={(e) => setEmail(e.target.value)} style={{ paddingLeft: '2.75rem' }} />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="loginPassword">Password</label>
                <div style={{ position: 'relative' }}>
                  <Lock size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                  <input type="password" id="loginPassword" name="password" required value={password} onChange={(e) => setPassword(e.target.value)} style={{ paddingLeft: '2.75rem' }} />
                </div>
              </div>
              <button type="submit" disabled={isLoading} style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}>
                {isLoading ? 'Authenticating...' : 'Secure Login'} <ArrowRight size={18} />
              </button>
              
              <div style={{ marginTop: '1.5rem', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <a href="#" onClick={(e) => { e.preventDefault(); setAuthMode('LOGIN_OTP'); setAuthError(''); setAuthSuccess(''); }} style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: '0.875rem' }}>Login with OTP instead</a>
                <a href="#" onClick={(e) => { e.preventDefault(); setAuthMode('REGISTER'); setAuthError(''); setAuthSuccess(''); }} style={{ color: 'var(--primary)', textDecoration: 'none', fontSize: '0.875rem', fontWeight: 600 }}>Create an Officer Account</a>
              </div>
            </form>
          )}

          {/* LOGIN OTP */}
          {authMode === 'LOGIN_OTP' && (
            <form onSubmit={handleLoginOtpRequest}>
              <div className="form-group">
                <label htmlFor="loginOtpEmail">Email Address</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                  <input type="email" id="loginOtpEmail" name="email" required value={email} onChange={(e) => setEmail(e.target.value)} style={{ paddingLeft: '2.75rem' }} />
                </div>
              </div>
              <button type="submit" disabled={isLoading} style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}>
                {isLoading ? 'Sending...' : 'Send Magic OTP'} <ArrowRight size={18} />
              </button>
              
              <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
                <a href="#" onClick={(e) => { e.preventDefault(); setAuthMode('LOGIN_PASSWORD'); setAuthError(''); setAuthSuccess(''); }} style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: '0.875rem' }}>Back to Password Login</a>
              </div>
            </form>
          )}

          {/* REGISTER */}
          {authMode === 'REGISTER' && (
            <form onSubmit={handleRegister}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label htmlFor="registerFirstName">First Name</label>
                  <input type="text" id="registerFirstName" name="firstName" required value={firstName} onChange={(e) => setFirstName(e.target.value)} />
                </div>
                <div className="form-group">
                  <label htmlFor="registerLastName">Last Name</label>
                  <input type="text" id="registerLastName" name="lastName" required value={lastName} onChange={(e) => setLastName(e.target.value)} />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="registerEmail">Email Address</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                  <input type="email" id="registerEmail" name="email" required value={email} onChange={(e) => setEmail(e.target.value)} style={{ paddingLeft: '2.75rem' }} />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="registerPassword">Create Password</label>
                <div style={{ position: 'relative' }}>
                  <Lock size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                  <input type="password" id="registerPassword" name="password" required value={password} onChange={(e) => setPassword(e.target.value)} style={{ paddingLeft: '2.75rem' }} />
                </div>
              </div>
              <button type="submit" disabled={isLoading} style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}>
                {isLoading ? 'Registering...' : 'Register as Officer'} <ArrowRight size={18} />
              </button>
              
              <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
                <a href="#" onClick={(e) => { e.preventDefault(); setAuthMode('LOGIN_PASSWORD'); setAuthError(''); setAuthSuccess(''); }} style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: '0.875rem' }}>Already have an account? Log in</a>
              </div>
            </form>
          )}

          {/* VERIFY OTP */}
          {authMode === 'VERIFY_OTP' && (
            <form onSubmit={handleVerifyOtp}>
              <div className="form-group">
                <label htmlFor="verifyOtp">Enter OTP Sent to {email}</label>
                <div style={{ position: 'relative' }}>
                  <Key size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                  <input type="text" id="verifyOtp" name="otp" required value={otp} onChange={(e) => setOtp(e.target.value)} style={{ paddingLeft: '2.75rem', letterSpacing: '0.2em', fontSize: '1.2rem', textAlign: 'center' }} placeholder="000000" />
                </div>
              </div>
              <button className="accent" type="submit" disabled={isLoading} style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}>
                {isLoading ? 'Verifying...' : 'Verify & Continue'} <CheckCircle size={18} />
              </button>
              
              <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
                <a href="#" onClick={(e) => { e.preventDefault(); setAuthMode('LOGIN_PASSWORD'); setAuthError(''); setAuthSuccess(''); }} style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: '0.875rem' }}>Cancel Verification</a>
              </div>
            </form>
          )}

        </div>
      </div>
    );
  }

  // --- DASHBOARD SCREEN ---
  return (
    <div className="dashboard-container">
      <header>
        <div className="logo">
          <LifeBuoy size={32} />
          BayWatch
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <span style={{ color: 'var(--text-secondary)' }}>Welcome, Officer</span>
          <button className="accent" onClick={triggerRetry}>
            <Activity size={18} />
            Force Batch Retry
          </button>
          <button onClick={() => { setIsLoggedIn(false); setToken(null); localStorage.removeItem('jwt_token'); setAuthMode('LOGIN_PASSWORD'); }} style={{ background: 'transparent', border: '1px solid var(--border)' }}>
            Logout
          </button>
        </div>
      </header>

      <div className="glass-panel" style={{ marginBottom: '2rem' }}>
        <h2><UploadCloud size={20} /> Transaction Upload & Ingestion</h2>
        
        <div 
          className="file-drop-area"
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleFileDrop}
          onClick={() => document.getElementById('fileUpload').click()}
        >
          <UploadCloud className="file-icon" size={48} />
          {file ? (
            <p>Selected: {file.name}</p>
          ) : (
            <p>Drag & Drop your transaction CSV here, or click to browse</p>
          )}
          <input type="file" id="fileUpload" style={{ display: 'none' }} onChange={(e) => setFile(e.target.files[0])} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
          <div className="form-group">
            <label htmlFor="pipelineSourceSystem">Source System</label>
            <select 
              id="pipelineSourceSystem" 
              value={sourceSystem} 
              onChange={(e) => setSourceSystem(e.target.value)}
              style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-glass)', color: 'var(--text-primary)' }}
            >
              <option value="HDFC">HDFC</option>
              <option value="CORE_BANKING">CORE_BANKING</option>
              <option value="GATEWAY">GATEWAY</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="pipelineBusinessDate">Business Date</label>
            <input 
              type="date" 
              id="pipelineBusinessDate" 
              value={businessDate} 
              onChange={(e) => setBusinessDate(e.target.value)} 
              style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-glass)', color: 'var(--text-primary)' }}
            />
          </div>
          <div className="form-group">
            <label htmlFor="pipelineSha256">SHA-256 (Optional Checksum)</label>
            <input 
              type="text" 
              id="pipelineSha256" 
              value={sha256} 
              onChange={(e) => setSha256(e.target.value)} 
              placeholder="e.g. e3b0c442..."
              style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-glass)', color: 'var(--text-primary)' }}
            />
          </div>
        </div>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ color: 'var(--text-secondary)' }}>
            System Status: <span style={{ color: status.includes('Failed') ? 'var(--danger)' : 'var(--primary)' }}>{status}</span>
          </div>
          <button 
            onClick={handleUpload} 
            disabled={!file || isUploading}
            style={{ opacity: (!file || isUploading) ? 0.5 : 1 }}
          >
            {isUploading ? 'Processing...' : 'Start Pipeline'}
          </button>
        </div>
      </div>

      <div className="grid-layout">
        
        <div className="glass-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
            <h2 style={{ borderBottom: 'none', margin: 0, padding: 0 }}><AlertTriangle size={20} color="var(--danger)" /> Reconciliation Results</h2>
            <button className="accent" style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }} onClick={downloadReport}>
              <Download size={16} /> Export CSV
            </button>
          </div>
          
          <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
            <div className="stat-card">
              <div className="stat-label">Total Mismatches</div>
              <div className="stat-value" style={{ color: 'var(--danger)' }}>{mismatches.length || 0}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Live Sync Status</div>
              <div className="stat-value" style={{ color: 'var(--accent)' }}>Active</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Txn ID</th>
                <th>Source</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {mismatches.length === 0 ? (
                <tr><td colSpan="3" style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>No mismatches found (or API disconnected).</td></tr>
              ) : (
                [...mismatches].reverse().slice(0, 5).map((m, i) => (
                  <tr key={i}>
                    <td>{m.id || m.transactionId}</td>
                    <td>{m.sourceSystem || 'Unknown'}</td>
                    <td><span className="status-badge status-failed">MISMATCH</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="glass-panel">
          <h2><ShieldCheck size={20} color="var(--accent)" /> Immutable Audit Logs (Live)</h2>
          <div className="audit-list">
            {audits.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>No audit logs found. Ensure Audit Service is running.</div>
            ) : (
              [...audits].reverse().slice(0, 10).map((a, i) => (
                <div key={i} style={{ padding: '1rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{a.eventType}</div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>Source: {a.sourceService}</div>
                  </div>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    {new Date(a.createdAt).toLocaleTimeString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

export default App;
