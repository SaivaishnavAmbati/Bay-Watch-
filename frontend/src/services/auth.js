import axios from 'axios';

const API_BASE = 'http://localhost:8080';

export const loginWithPassword = async (email, password) => {
  const response = await axios.post(`${API_BASE}/auth/login/password`, { email, password });
  return response.data;
};

export const registerSendOtp = async (firstName, lastName, email, password) => {
  const response = await axios.post(`${API_BASE}/auth/register/send-otp`, {
    firstName,
    lastName,
    email,
    password,
    role: 'OFFICER' // Standard default signup role
  });
  return response.data;
};

export const registerVerifyOtp = async (email, otp) => {
  const response = await axios.post(`${API_BASE}/auth/register/verify-otp`, { email, otp });
  return response.data;
};

export const loginSendOtp = async (email) => {
  const response = await axios.post(`${API_BASE}/auth/login/send-otp`, { email });
  return response.data;
};

export const loginVerifyOtp = async (email, otp) => {
  const response = await axios.post(`${API_BASE}/auth/login/verify-otp`, { email, otp });
  return response.data;
};
