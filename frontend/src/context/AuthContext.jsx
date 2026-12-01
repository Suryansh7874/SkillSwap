
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check whether a valid session already exists
  useEffect(() => {
    const verifySession = async () => {
      const token = sessionStorage.getItem("skillswap-token");

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await api.get("/api/auth/me");
        setUser(response.data.data);
      } catch {
        sessionStorage.removeItem("skillswap-token");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    verifySession();
  }, []);

  // Register
  const register = async ({
    name,
    email,
    password,
    college,
    department,
  }) => {
    const payload = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      ...(college?.trim() ? { college: college.trim() } : {}),
      ...(department?.trim()
        ? { department: department.trim() }
        : {}),
    };

    await api.post("/api/auth/register", payload);

    return login(payload.email, password);
  };

  // Login
  const login = async (email, password) => {
    const response = await api.post("/api/auth/login", {
      email,
      password,
    });

    const { user, token } = response.data.data;

    sessionStorage.setItem("skillswap-token", token);
    setUser(user);

    return user;
  };

  // Logout
  const logout = async () => {
    try {
      await api.post("/api/auth/logout");
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      sessionStorage.removeItem("skillswap-token");
      setUser(null);
    }
  };

  // Update user information after profile changes
  const updateUser = (updatedUser) => {
    setUser((currentUser) => ({
      ...currentUser,
      ...updatedUser,
    }));
  };

  // RBAC: Identify the current user's role
  const role = user?.role?.toUpperCase();

  const isAdmin = role === "ADMIN";
  const isStudent = role === "STUDENT";

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        loading,
        isAuthenticated: Boolean(user),

        // Role-based access
        isAdmin,
        isStudent,

        register,
        login,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
};
