import { createContext, useContext, useState } from 'react';

const AUTH_STORAGE_KEY = 'swiftparcel_auth';

const AuthContext = createContext(null);

function isTokenExpired(token) {
  try {
    const payloadBase64 = token.split('.')[1];
    if (!payloadBase64) return true;
    const normalized = payloadBase64.replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(normalized));
    if (!payload.exp) return false;
    return Date.now() >= payload.exp * 1000;
  } catch {
    return true;
  }
}

function loadStoredAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      return { customer: null, token: null, role: null };
    }
    const parsed = JSON.parse(raw);
    if (!parsed?.token || isTokenExpired(parsed.token)) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      return { customer: null, token: null, role: null };
    }
    return {
      customer: parsed.customer || null,
      token: parsed.token,
      role: parsed.role || parsed.customer?.role || null
    };
  } catch {
    return { customer: null, token: null, role: null };
  }
}

export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(loadStoredAuth);

  function login({ customer, token }) {
    const nextState = {
      customer,
      token,
      role: customer?.role || null
    };
    setAuthState(nextState);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextState));
  }

  function logout() {
    setAuthState({ customer: null, token: null, role: null });
    localStorage.removeItem(AUTH_STORAGE_KEY);
  }

  return (
    <AuthContext.Provider
      value={{
        customer: authState.customer,
        token: authState.token,
        role: authState.role,
        login,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}
