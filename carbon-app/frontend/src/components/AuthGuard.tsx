'use client';

import { useState, useEffect, createContext, useContext, useCallback } from 'react';

/**
 * AuthGuard: Sistema de login para rutas protegidas.
 *
 * Protege /treasury y /admin/monitor con credenciales hasheadas.
 *
 * SEGURIDAD:
 *   - Credenciales via env vars (NEXT_PUBLIC_AUTH_USERS)
 *   - Passwords almacenados como SHA-256 hash (nunca en plano)
 *   - Session con expiración de 8 horas
 *   - No hay defaults hardcoded — sin env = sin acceso
 *
 * Configuracion (.env.local):
 *   NEXT_PUBLIC_AUTH_USERS=admin:<sha256_hash>,treasury:<sha256_hash>
 *
 * Generar hash:
 *   echo -n "tu_password_seguro" | sha256sum
 */

// --- Auth Context ---

interface AuthContextType {
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  username: string;
}

const AuthContext = createContext<AuthContextType>({
  isAuthenticated: false,
  login: async () => false,
  logout: () => {},
  username: '',
});

export function useAuth() {
  return useContext(AuthContext);
}

// --- SHA-256 hash (Web Crypto API, available in all modern browsers) ---

async function sha256(message: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// --- Credential store (from env, hashed) ---

interface HashedCredential {
  username: string;
  passwordHash: string;
}

function loadCredentials(): HashedCredential[] {
  const raw = process.env.NEXT_PUBLIC_AUTH_USERS || '';
  if (!raw) {
    console.warn('[AuthGuard] NEXT_PUBLIC_AUTH_USERS not set. No users configured.');
    return [];
  }
  // Format: "admin:<sha256>,treasury:<sha256>"
  return raw.split(',').map(entry => {
    const [username, passwordHash] = entry.trim().split(':');
    if (!username || !passwordHash || passwordHash.length < 64) {
      console.warn(`[AuthGuard] Invalid credential entry: "${username}" — skipping`);
      return null;
    }
    return { username: username.toLowerCase(), passwordHash };
  }).filter((c): c is HashedCredential => c !== null);
}

const CREDENTIALS = loadCredentials();

// Session expiration: 8 hours
const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000;

// --- Auth Provider ---

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState('');

  useEffect(() => {
    // Restaurar sesion de sessionStorage (with expiry check)
    const stored = sessionStorage.getItem('cf_auth');
    if (stored) {
      try {
        const data = JSON.parse(stored);
        const age = Date.now() - (data.loginAt || 0);
        if (data.authenticated && data.username && age < SESSION_MAX_AGE_MS) {
          setIsAuthenticated(true);
          setUsername(data.username);
        } else {
          // Session expired
          sessionStorage.removeItem('cf_auth');
        }
      } catch {
        sessionStorage.removeItem('cf_auth');
      }
    }
  }, []);

  const login = useCallback(async (user: string, pass: string): Promise<boolean> => {
    if (CREDENTIALS.length === 0) {
      console.error('[AuthGuard] No credentials configured. Set NEXT_PUBLIC_AUTH_USERS in .env.local');
      return false;
    }

    const normalizedUser = user.trim().toLowerCase();
    const inputHash = await sha256(pass.trim());

    const match = CREDENTIALS.find(
      (c) => c.username === normalizedUser && c.passwordHash === inputHash,
    );

    if (match) {
      setIsAuthenticated(true);
      setUsername(match.username);
      sessionStorage.setItem('cf_auth', JSON.stringify({
        authenticated: true,
        username: match.username,
        loginAt: Date.now(),
      }));
      return true;
    }
    return false;
  }, []);

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    setUsername('');
    sessionStorage.removeItem('cf_auth');
  }, []);

  return (
    <AuthContext.Provider value={{ isAuthenticated, login, logout, username }}>
      {children}
    </AuthContext.Provider>
  );
}

// --- Login Form ---

function LoginForm() {
  const { login } = useAuth();
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const success = await login(user, pass);
      if (!success) {
        setError('Credenciales invalidas');
      }
    } catch {
      setError('Error de autenticacion');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-white">
            <span className="text-emerald-400">Carbon</span>
            <span className="text-gray-300">-Flow</span>
          </h1>
          <p className="text-sm text-gray-500 mt-2">Acceso restringido — Admin</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Usuario</label>
              <input
                type="text"
                value={user}
                onChange={(e) => setUser(e.target.value)}
                className="w-full px-3 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:border-emerald-500"
                placeholder="admin"
                autoComplete="username"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Contrasena</label>
              <input
                type="password"
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                className="w-full px-3 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:border-emerald-500"
                placeholder="********"
                autoComplete="current-password"
              />
            </div>

            {error && (
              <p className="text-red-400 text-sm">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading || !user || !pass}
              className={`
                w-full py-2.5 rounded-lg text-sm font-medium transition-colors
                ${loading
                  ? 'bg-gray-600 text-gray-400 cursor-wait'
                  : 'bg-emerald-600 text-white hover:bg-emerald-500'
                }
              `}
            >
              {loading ? 'Verificando...' : 'Iniciar Sesion'}
            </button>
          </div>
        </form>

        <p className="text-xs text-gray-600 text-center mt-4">
          BSV TestNet — Protocolo Chronicle
        </p>
      </div>
    </div>
  );
}

// --- Auth Guard Wrapper ---

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <LoginForm />;
  }

  return <>{children}</>;
}
