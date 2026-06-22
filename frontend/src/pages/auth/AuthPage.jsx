import React, { useState } from 'react';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { useAuth } from '../../context/AuthContext';
import { 
  loginWithPassword, 
  registerSendOtp, 
  registerVerifyOtp, 
  loginSendOtp, 
  loginVerifyOtp 
} from '../../services/auth';
import { LifeBuoy, Mail, Lock, User as UserIcon, ShieldAlert, Key } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const AuthPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  // Modes: 'LOGIN_PASSWORD', 'LOGIN_OTP', 'REGISTER', 'VERIFY_OTP'
  const [authMode, setAuthMode] = useState('LOGIN_PASSWORD');
  const [verifyContext, setVerifyContext] = useState(''); // 'LOGIN' or 'REGISTER'
  const [emailForVerification, setEmailForVerification] = useState('');

  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // --- Formik Form Configurations ---

  // 1. Password Login Formik
  const loginFormik = useFormik({
    initialValues: {
      email: '',
      password: ''
    },
    validationSchema: Yup.object({
      email: Yup.string()
        .email('Invalid email address')
        .required('Email is required'),
      password: Yup.string()
        .min(8, 'Password must be at least 8 characters')
        .required('Password is required')
    }),
    onSubmit: async (values) => {
      setAuthError('');
      setAuthSuccess('');
      setIsLoading(true);
      try {
        const data = await loginWithPassword(values.email, values.password);
        if (data && data.token) {
          login(data.token);
          navigate('/dashboard');
        } else {
          setAuthError('Invalid credentials received.');
        }
      } catch (error) {
        setAuthError(error.response?.data?.error || error.response?.data?.message || 'Login failed. Check credentials.');
      } finally {
        setIsLoading(false);
      }
    }
  });

  // 2. OTP Request Formik
  const otpRequestFormik = useFormik({
    initialValues: {
      email: ''
    },
    validationSchema: Yup.object({
      email: Yup.string()
        .email('Invalid email address')
        .required('Email is required')
    }),
    onSubmit: async (values) => {
      setAuthError('');
      setAuthSuccess('');
      setIsLoading(true);
      try {
        await loginSendOtp(values.email);
        setEmailForVerification(values.email);
        setVerifyContext('LOGIN');
        setAuthMode('VERIFY_OTP');
        setAuthSuccess('OTP code sent to your email! Please verify to log in.');
      } catch (error) {
        setAuthError(error.response?.data?.error || error.response?.data?.message || 'Failed to send OTP.');
      } finally {
        setIsLoading(false);
      }
    }
  });

  // 3. Register Formik
  const registerFormik = useFormik({
    initialValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: ''
    },
    validationSchema: Yup.object({
      firstName: Yup.string()
        .min(2, 'Must be at least 2 characters')
        .required('First name is required'),
      lastName: Yup.string()
        .required('Last name is required'),
      email: Yup.string()
        .email('Invalid email address')
        .required('Email is required'),
      password: Yup.string()
        .min(8, 'Password must be at least 8 characters')
        .required('Password is required')
    }),
    onSubmit: async (values) => {
      setAuthError('');
      setAuthSuccess('');
      setIsLoading(true);
      try {
        await registerSendOtp(values.firstName, values.lastName, values.email, values.password);
        setEmailForVerification(values.email);
        setVerifyContext('REGISTER');
        setAuthMode('VERIFY_OTP');
        setAuthSuccess('OTP code sent to your email! Please enter it to complete registration.');
      } catch (error) {
        setAuthError(error.response?.data?.error || error.response?.data?.message || 'Failed to send registration OTP.');
      } finally {
        setIsLoading(false);
      }
    }
  });

  // 4. Verify OTP Formik
  const verifyOtpFormik = useFormik({
    initialValues: {
      otp: ''
    },
    validationSchema: Yup.object({
      otp: Yup.string()
        .matches(/^\d{6}$/, 'OTP must be exactly 6 digits')
        .required('OTP is required')
    }),
    onSubmit: async (values) => {
      setAuthError('');
      setAuthSuccess('');
      setIsLoading(true);
      try {
        const data = verifyContext === 'REGISTER'
          ? await registerVerifyOtp(emailForVerification, values.otp)
          : await loginVerifyOtp(emailForVerification, values.otp);

        if (data && data.token) {
          login(data.token);
          navigate('/dashboard');
        } else {
          setAuthError('Verification succeeded but no session token was received.');
        }
      } catch (error) {
        setAuthError(error.response?.data?.error || error.response?.data?.message || 'Invalid or expired OTP code.');
      } finally {
        setIsLoading(false);
      }
    }
  });

  const handleModeChange = (mode) => {
    setAuthMode(mode);
    setAuthError('');
    setAuthSuccess('');
    // Reset all formiks
    loginFormik.resetForm();
    otpRequestFormik.resetForm();
    registerFormik.resetForm();
    verifyOtpFormik.resetForm();
  };

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      padding: '1.5rem',
      background: 'var(--bg-gradient)'
    }}>
      <div className="glass-panel" style={{
        maxWidth: '440px',
        width: '100%',
        padding: '2.5rem',
        boxShadow: 'var(--shadow-lg)'
      }}>
        {/* Logo Branding */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div className="logo" style={{ justifyContent: 'center', fontSize: '2.5rem', marginBottom: '0.5rem' }}>
            <LifeBuoy size={42} color="var(--primary)" style={{ animation: 'spin 10s linear infinite' }} />
            BayWatch
          </div>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            Enterprise Bank Reconciliation
          </span>
        </div>

        {/* Alert Notifications */}
        {authError && (
          <div className="glass-panel" style={{
            background: 'var(--danger-light)',
            borderLeft: '4px solid var(--danger)',
            padding: '0.75rem 1rem',
            marginBottom: '1.5rem',
            color: 'var(--danger)',
            display: 'flex',
            gap: '0.5rem',
            alignItems: 'center',
            fontSize: '0.85rem'
          }}>
            <ShieldAlert size={16} />
            {authError}
          </div>
        )}
        {authSuccess && (
          <div className="glass-panel" style={{
            background: 'var(--accent-light)',
            borderLeft: '4px solid var(--accent)',
            padding: '0.75rem 1rem',
            marginBottom: '1.5rem',
            color: 'var(--accent)',
            fontSize: '0.85rem'
          }}>
            {authSuccess}
          </div>
        )}

        {/* Auth Forms */}
        {authMode === 'LOGIN_PASSWORD' && (
          <form onSubmit={loginFormik.handleSubmit}>
            <div className="form-group">
              <label htmlFor="loginEmail">Email Address</label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} style={{ position: 'absolute', left: '12px', top: '15px', color: 'var(--text-tertiary)' }} />
                <input 
                  type="email" 
                  id="loginEmail" 
                  name="email"
                  value={loginFormik.values.email}
                  onChange={loginFormik.handleChange}
                  onBlur={loginFormik.handleBlur}
                  placeholder="e.g. officer@bank.com" 
                  style={{ paddingLeft: '2.5rem', borderColor: loginFormik.touched.email && loginFormik.errors.email ? 'var(--danger)' : '' }}
                />
              </div>
              {loginFormik.touched.email && loginFormik.errors.email ? (
                <div style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '0.25rem' }}>{loginFormik.errors.email}</div>
              ) : null}
            </div>

            <div className="form-group">
              <label htmlFor="loginPassword">Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={{ position: 'absolute', left: '12px', top: '15px', color: 'var(--text-tertiary)' }} />
                <input 
                  type="password" 
                  id="loginPassword" 
                  name="password"
                  value={loginFormik.values.password}
                  onChange={loginFormik.handleChange}
                  onBlur={loginFormik.handleBlur}
                  placeholder="••••••••" 
                  style={{ paddingLeft: '2.5rem', borderColor: loginFormik.touched.password && loginFormik.errors.password ? 'var(--danger)' : '' }}
                />
              </div>
              {loginFormik.touched.password && loginFormik.errors.password ? (
                <div style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '0.25rem' }}>{loginFormik.errors.password}</div>
              ) : null}
            </div>

            <button type="submit" disabled={isLoading} style={{ width: '100%', justifyContent: 'center', marginBottom: '1rem' }}>
              {isLoading ? 'Signing In...' : 'Sign In with Password'}
            </button>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginTop: '1rem' }}>
              <span onClick={() => handleModeChange('LOGIN_OTP')} style={{ color: 'var(--primary)', cursor: 'pointer', fontWeight: 600 }}>
                Use OTP Login
              </span>
              <span onClick={() => handleModeChange('REGISTER')} style={{ color: 'var(--text-secondary)', cursor: 'pointer' }}>
                Need an account? <strong style={{ color: 'var(--primary)' }}>Register</strong>
              </span>
            </div>
          </form>
        )}

        {authMode === 'LOGIN_OTP' && (
          <form onSubmit={otpRequestFormik.handleSubmit}>
            <div className="form-group">
              <label htmlFor="otpEmail">Email Address</label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} style={{ position: 'absolute', left: '12px', top: '15px', color: 'var(--text-tertiary)' }} />
                <input 
                  type="email" 
                  id="otpEmail" 
                  name="email"
                  value={otpRequestFormik.values.email}
                  onChange={otpRequestFormik.handleChange}
                  onBlur={otpRequestFormik.handleBlur}
                  placeholder="e.g. officer@bank.com" 
                  style={{ paddingLeft: '2.5rem', borderColor: otpRequestFormik.touched.email && otpRequestFormik.errors.email ? 'var(--danger)' : '' }}
                />
              </div>
              {otpRequestFormik.touched.email && otpRequestFormik.errors.email ? (
                <div style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '0.25rem' }}>{otpRequestFormik.errors.email}</div>
              ) : null}
            </div>

            <button type="submit" disabled={isLoading} style={{ width: '100%', justifyContent: 'center', marginBottom: '1rem' }}>
              {isLoading ? 'Sending OTP...' : 'Send OTP to Email'}
            </button>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginTop: '1rem' }}>
              <span onClick={() => handleModeChange('LOGIN_PASSWORD')} style={{ color: 'var(--primary)', cursor: 'pointer', fontWeight: 600 }}>
                Use Password Login
              </span>
              <span onClick={() => handleModeChange('REGISTER')} style={{ color: 'var(--text-secondary)', cursor: 'pointer' }}>
                Need an account? <strong style={{ color: 'var(--primary)' }}>Register</strong>
              </span>
            </div>
          </form>
        )}

        {authMode === 'REGISTER' && (
          <form onSubmit={registerFormik.handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label htmlFor="firstName">First Name</label>
                <div style={{ position: 'relative' }}>
                  <UserIcon size={16} style={{ position: 'absolute', left: '12px', top: '15px', color: 'var(--text-tertiary)' }} />
                  <input 
                    type="text" 
                    id="firstName" 
                    name="firstName"
                    value={registerFormik.values.firstName}
                    onChange={registerFormik.handleChange}
                    onBlur={registerFormik.handleBlur}
                    placeholder="John" 
                    style={{ paddingLeft: '2.5rem', borderColor: registerFormik.touched.firstName && registerFormik.errors.firstName ? 'var(--danger)' : '' }}
                  />
                </div>
                {registerFormik.touched.firstName && registerFormik.errors.firstName ? (
                  <div style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '0.25rem' }}>{registerFormik.errors.firstName}</div>
                ) : null}
              </div>
              <div className="form-group">
                <label htmlFor="lastName">Last Name</label>
                <input 
                  type="text" 
                  id="lastName" 
                  name="lastName"
                  value={registerFormik.values.lastName}
                  onChange={registerFormik.handleChange}
                  onBlur={registerFormik.handleBlur}
                  placeholder="Doe" 
                  style={{ borderColor: registerFormik.touched.lastName && registerFormik.errors.lastName ? 'var(--danger)' : '' }}
                />
                {registerFormik.touched.lastName && registerFormik.errors.lastName ? (
                  <div style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '0.25rem' }}>{registerFormik.errors.lastName}</div>
                ) : null}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="regEmail">Email Address</label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} style={{ position: 'absolute', left: '12px', top: '15px', color: 'var(--text-tertiary)' }} />
                <input 
                  type="email" 
                  id="regEmail" 
                  name="email"
                  value={registerFormik.values.email}
                  onChange={registerFormik.handleChange}
                  onBlur={registerFormik.handleBlur}
                  placeholder="e.g. officer@bank.com" 
                  style={{ paddingLeft: '2.5rem', borderColor: registerFormik.touched.email && registerFormik.errors.email ? 'var(--danger)' : '' }}
                />
              </div>
              {registerFormik.touched.email && registerFormik.errors.email ? (
                <div style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '0.25rem' }}>{registerFormik.errors.email}</div>
              ) : null}
            </div>

            <div className="form-group">
              <label htmlFor="regPassword">Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={{ position: 'absolute', left: '12px', top: '15px', color: 'var(--text-tertiary)' }} />
                <input 
                  type="password" 
                  id="regPassword" 
                  name="password"
                  value={registerFormik.values.password}
                  onChange={registerFormik.handleChange}
                  onBlur={registerFormik.handleBlur}
                  placeholder="Create a password" 
                  style={{ paddingLeft: '2.5rem', borderColor: registerFormik.touched.password && registerFormik.errors.password ? 'var(--danger)' : '' }}
                />
              </div>
              {registerFormik.touched.password && registerFormik.errors.password ? (
                <div style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '0.25rem' }}>{registerFormik.errors.password}</div>
              ) : null}
            </div>

            <button type="submit" disabled={isLoading} style={{ width: '100%', justifyContent: 'center', marginBottom: '1rem' }}>
              {isLoading ? 'Sending Registration Request...' : 'Register & Request OTP'}
            </button>

            <div style={{ display: 'flex', justifyContent: 'center', fontSize: '0.85rem', marginTop: '1rem' }}>
              <span onClick={() => handleModeChange('LOGIN_PASSWORD')} style={{ color: 'var(--text-secondary)', cursor: 'pointer' }}>
                Already registered? <strong style={{ color: 'var(--primary)' }}>Login</strong>
              </span>
            </div>
          </form>
        )}

        {authMode === 'VERIFY_OTP' && (
          <form onSubmit={verifyOtpFormik.handleSubmit}>
            <div className="form-group" style={{ textAlign: 'center' }}>
              <label htmlFor="otp">Enter Verification Code</label>
              <input 
                type="text" 
                id="otp" 
                name="otp"
                value={verifyOtpFormik.values.otp}
                onChange={verifyOtpFormik.handleChange}
                onBlur={verifyOtpFormik.handleBlur}
                placeholder="e.g. 123456" 
                maxLength={6}
                style={{ textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.2em', fontWeight: 'bold', padding: '1rem', borderColor: verifyOtpFormik.touched.otp && verifyOtpFormik.errors.otp ? 'var(--danger)' : '' }}
              />
              {verifyOtpFormik.touched.otp && verifyOtpFormik.errors.otp ? (
                <div style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '0.5rem', textAlign: 'center' }}>{verifyOtpFormik.errors.otp}</div>
              ) : null}
            </div>

            <button type="submit" disabled={isLoading} style={{ width: '100%', justifyContent: 'center', marginBottom: '1rem' }}>
              {isLoading ? 'Verifying...' : 'Verify OTP Code'}
            </button>

            <div style={{ display: 'flex', justifyContent: 'center', fontSize: '0.85rem', marginTop: '1rem' }}>
              <span onClick={() => handleModeChange('LOGIN_PASSWORD')} style={{ color: 'var(--text-secondary)', cursor: 'pointer' }}>
                Cancel and back to <strong style={{ color: 'var(--primary)' }}>Login</strong>
              </span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AuthPage;
