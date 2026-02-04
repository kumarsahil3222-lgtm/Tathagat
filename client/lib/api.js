import axios from 'axios';

const api = axios.create({
    baseURL: '/api',
    headers: {
        'Content-Type': 'application/json'
    }
});

// Add a request interceptor
api.interceptors.request.use(
    (config) => {
        if (typeof window !== 'undefined') {
            const token = localStorage.getItem('token');
            if (token) {
                config.headers['x-auth-token'] = token;
            }
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Add a response interceptor
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (typeof window !== 'undefined') {
            if (error.response?.status === 401) {
                // Prevent infinite redirect loops or conflicting redirects
                const path = window.location.pathname;
                if (!path.includes('/login')) {
                    if (path.startsWith('/admin')) {
                        window.location.href = '/admin/login';
                    } else {
                        // For students or general pages, maybe redirect to main login
                        // But wait, if a student gets 403 on admin page, they should go to admin login?
                        // Yes.
                        // If a student gets 401 on student page, go to /login.
                        if (path.startsWith('/admin')) {
                            window.location.href = '/admin/login';
                        } else {
                            window.location.href = '/login';
                        }
                    }
                }
            }
        }
        return Promise.reject(error);
    }
);

export default api;
