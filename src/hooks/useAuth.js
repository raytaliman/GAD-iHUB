import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

const AUTH_KEY = 'csf-auth';

/**
 * Helper function to verify authentication status from local storage.
 * 
 * @private
 * @returns {boolean} True if the user is authenticated, false otherwise.
 */
function checkAuth() {
    try {
        const auth = localStorage.getItem(AUTH_KEY);
        if (auth) {
            const parsed = JSON.parse(auth);
            return parsed.loggedIn === true;
        }
    } catch (_) { }
    return false;
}

/**
 * Helper function to retrieve parsed user session data from local storage.
 * 
 * @private
 * @returns {Object|null} The user object or null if not authenticated.
 */
function getStoredUser() {
    try {
        const auth = localStorage.getItem(AUTH_KEY);
        if (auth) {
            const parsed = JSON.parse(auth);
            if (parsed.loggedIn === true) {
                return {
                    ...parsed,
                    username: parsed.username || (parsed.email ? parsed.email.split('@')[0] : 'User'),
                    fullName: parsed.fullName || parsed.username || parsed.email || 'User',
                    userLevel: (parsed.userLevel || parsed.user_level || 'assistant').toLowerCase(),
                };
            }
        }
    } catch (_) { }
    return null;
}

/**
 * Custom hook for managing authentication state.
 * Handles login, logout, user profile details, and storage synchronization across tabs.
 * 
 * @returns {Object} An object containing authentication state and methods.
 * @property {boolean} isAuthenticated - Current authentication status.
 * @property {Object|null} user - The currently authenticated user object.
 * @property {Function} login - Method to log in a user.
 * @property {Function} logout - Method to log out the user.
 * @property {Function} updateAuth - Method to update existing auth data.
 */
export function useAuth() {
    const [isAuthenticated, setIsAuthenticated] = useState(() => checkAuth());
    const [user, setUser] = useState(() => getStoredUser());

    useEffect(() => {
        const handleStorageChange = () => {
            setIsAuthenticated(checkAuth());
            setUser(getStoredUser());
        };

        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
    }, []);

    // Sync with backend session cookie and enrich user details
    useEffect(() => {
        async function syncAndEnrichSession() {
            try {
                // 1. Check backend session
                const res = await fetch('/api/auth/verify', { credentials: 'include' });
                if (res.ok) {
                    const data = await res.json();
                    if (data?.authenticated && data?.user) {
                        const existingRaw = localStorage.getItem(AUTH_KEY);
                        let existing = {};
                        try {
                            if (existingRaw) existing = JSON.parse(existingRaw);
                        } catch (_) {}

                        const resolvedUser = {
                            ...existing,
                            id: data.user.id || existing.userId || existing.id,
                            userId: data.user.id || existing.userId,
                            email: data.user.email || existing.email,
                            fullName: data.user.fullName || existing.fullName || data.user.email,
                            username: data.user.username || existing.username || (data.user.email ? data.user.email.split('@')[0] : 'User'),
                            userLevel: (data.user.userLevel || existing.userLevel || 'assistant').toLowerCase(),
                            loggedIn: true,
                        };
                        localStorage.setItem(AUTH_KEY, JSON.stringify(resolvedUser));
                        setIsAuthenticated(true);
                        setUser(resolvedUser);
                        return;
                    }
                }
            } catch (_) { }

            // 2. If already logged in locally via email/password, enrich missing username/role from Supabase
            try {
                const raw = localStorage.getItem(AUTH_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed?.loggedIn && parsed?.email && (!parsed.username || !parsed.userLevel || parsed.userLevel === 'assistant')) {
                        if (supabase) {
                            const { data: dbUser } = await supabase
                                .from('users')
                                .select('id, username, email, user_level')
                                .eq('email', parsed.email.toLowerCase().trim())
                                .maybeSingle();

                            if (dbUser) {
                                const enriched = {
                                    ...parsed,
                                    userId: dbUser.id || parsed.userId,
                                    username: dbUser.username || parsed.username || parsed.email.split('@')[0],
                                    fullName: dbUser.username || parsed.fullName || parsed.email,
                                    userLevel: (dbUser.user_level || parsed.userLevel || 'assistant').toLowerCase(),
                                };
                                localStorage.setItem(AUTH_KEY, JSON.stringify(enriched));
                                setUser(enriched);
                            }
                        }
                    }
                }
            } catch (_) {}
        }

        syncAndEnrichSession();
    }, []);

    /**
     * Persists user data to local storage and updates local state.
     * @param {Object} userData - Data to associate with the session.
     */
    const login = (userData) => {
        const resolvedUser = {
            ...userData,
            username: userData?.username || (userData?.email ? userData.email.split('@')[0] : 'User'),
            fullName: userData?.fullName || userData?.username || userData?.email || 'User',
            userLevel: (userData?.userLevel || userData?.user_level || 'assistant').toLowerCase(),
            loggedIn: true,
        };
        localStorage.setItem(AUTH_KEY, JSON.stringify(resolvedUser));
        setIsAuthenticated(true);
        setUser(resolvedUser);
    };

    /**
     * Removes session data and redirects to the landing page.
     */
    const logout = async () => {
        try {
            await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
        } catch (_) { }
        localStorage.removeItem(AUTH_KEY);
        setIsAuthenticated(false);
        setUser(null);
        window.location.href = '/';
    };

    /**
     * Updates specific fields in the existing auth data.
     * @param {Object} newUserData - Partial user data to merge.
     */
    const updateAuth = (newUserData) => {
        const auth = localStorage.getItem(AUTH_KEY);
        if (auth) {
            const parsed = JSON.parse(auth);
            const updated = {
                ...parsed,
                ...newUserData,
                userLevel: (newUserData.userLevel || newUserData.user_level || parsed.userLevel || parsed.user_level || 'assistant').toLowerCase(),
            };
            localStorage.setItem(AUTH_KEY, JSON.stringify(updated));
            setUser(updated);
            // Trigger storage event for same-tab updates
            window.dispatchEvent(new Event('storage'));
        }
    };

    return {
        isAuthenticated,
        user,
        login,
        logout,
        updateAuth,
    };
}
