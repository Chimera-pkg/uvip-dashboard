import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { message } from "antd";
import { authService, type User } from "../api/auth.service";

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is already logged in
    const token = localStorage.getItem("access_token");
    const savedUser = localStorage.getItem("user");

    if (token && savedUser) {
      try {
        setUser(JSON.parse(savedUser));
        setIsAuthenticated(true);
      } catch (e) {
        localStorage.removeItem("user");
        localStorage.removeItem("access_token");
      }
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const response = await authService.login({
        email: email,
        password: password,
      });

      localStorage.setItem("access_token", response.access_token);

      const user = await authService.getCurrentUser();
      localStorage.setItem("user", JSON.stringify(user));

      const isTutorialHidden =
        localStorage.getItem(`hide_tutorial_${user.id}`) === "true";
      if (!isTutorialHidden) {
        sessionStorage.setItem("show_login_tutorial", "true");
      } else {
        sessionStorage.removeItem("show_login_tutorial");
      }

      setUser(user);
      setIsAuthenticated(true);
      message.success("Login berhasil! Selamat datang.");
      return true;
    } catch (error: any) {
      console.error("Login error:", error);
      message.error(
        error.response?.data?.detail || "Email atau password salah.",
      );
      return false;
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
      sessionStorage.removeItem("show_login_tutorial");
      setIsAuthenticated(false);
      setUser(null);
      message.info("Anda telah logout.");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const refreshUser = async (): Promise<User | null> => {
    try {
      const updatedUser = await authService.getCurrentUser();
      localStorage.setItem("user", JSON.stringify(updatedUser));
      setUser(updatedUser);
      return updatedUser;
    } catch (error) {
      console.error("Failed to refresh user:", error);
      return null;
    }
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <AuthContext.Provider
      value={{ isAuthenticated, user, login, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
