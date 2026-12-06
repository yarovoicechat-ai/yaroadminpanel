// API Client with automatic token injection and error handling

export const getApiBaseUrl = () => {
    if (typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname)) {
        return process.env.NEXT_PUBLIC_LOCAL_API_BASE_URL || 'http://localhost:3101';
    }
    return process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.yaroapp.in';
};

const API_BASE_URL = getApiBaseUrl();

console.log("API_BASE_URL =", API_BASE_URL);

export interface ApiResponse<T = any> {
    success: boolean;
    message: string;
    data?: T;
}

export interface ApiError {
    success: false;
    message: string;
    error?: string;
}

class ApiClient {
    private baseURL: string;

    constructor(baseURL: string) {
        this.baseURL = baseURL;
    }

    private getEffectiveBaseUrl(): string {
        if (typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname)) {
            return process.env.NEXT_PUBLIC_LOCAL_API_BASE_URL || 'http://localhost:3101';
        }
        return process.env.NEXT_PUBLIC_API_BASE_URL || this.baseURL || 'http://localhost:3001';
    }

    private getRequestUrl(endpoint: string): string {
        // Public application forms use the admin site's proxy so mobile
        // browsers do not need a separate cross-origin API connection.
        if (typeof window !== 'undefined' && /^\/api\/recruitment(?:\/|\?|$)/.test(endpoint)) {
            return `${window.location.origin}${endpoint}`;
        }
        return `${this.getEffectiveBaseUrl()}${endpoint}`;
    }

    private getHeaders(): HeadersInit {
        const headers: HeadersInit = {
            'Content-Type': 'application/json',
        };

        // Get token from localStorage
        if (typeof window !== 'undefined') {
            const token = localStorage.getItem('admin_token');
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }
        }

        return headers;
    }

    private async handleResponse<T>(response: Response): Promise<ApiResponse<T>> {
        if (response.status === 413) {
            throw { success: false, message: 'The attached documents are too large. Please choose smaller files and submit again.' };
        }
        if ([502, 503, 504].includes(response.status)) {
            throw { success: false, message: 'The application service is temporarily unavailable. Please try again shortly.' };
        }
        let data: any;
        const contentType = response.headers.get('content-type');

        try {
            if (contentType && contentType.includes('application/json')) {
                data = await response.json();
            } else {
                const text = await response.text();
                data = { message: text || `HTTP ${response.status} ${response.statusText}` };
            }
        } catch (e: any) {
            data = { message: `Failed to parse response: ${e.message}` };
        }

        if (!response.ok) {
            // Handle unauthorized - only redirect if not already on auth or public apply pages
            if (response.status === 401 && typeof window !== 'undefined') {
                const currentPath = window.location.pathname;
                const isAuthOrApplyPage = currentPath === '/login' || currentPath.startsWith('/login/') || currentPath.startsWith('/apply/') || currentPath === '/';
                
                localStorage.removeItem('admin_token');
                localStorage.removeItem('admin_refresh_token');
                localStorage.removeItem('admin_user');
                document.cookie = 'admin_token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;';
                document.cookie = 'admin_refresh_token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;';
                
                if (!isAuthOrApplyPage) {
                    window.location.href = '/login';
                }
            }

            throw {
                success: false,
                message: typeof data === 'object' && (data?.message || data?.error)
                    ? (data.message || data.error)
                    : `Request failed with status ${response.status}`,
                error: typeof data === 'object' ? data?.error : undefined,
            };
        }

        // If data doesn't have a success property, but response is OK, wrap it
        if (typeof data === 'object' && data !== null && !('success' in data)) {
            return {
                success: true,
                message: 'Success',
                data: data as T
            };
        }

        return data;
    }

    private async fetchWithTimeout(url: string, options: RequestInit, timeoutMs = 15000): Promise<Response> {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            return await fetch(url, { ...options, signal: controller.signal });
        } catch (error: any) {
            if (error?.name === 'AbortError') {
                throw {
                    success: false,
                    message: 'Request timed out. Please try again.',
                };
            }
            throw error;
        } finally {
            clearTimeout(timer);
        }
    }

    private catchNetworkError(error: any): never {
        if (error instanceof TypeError && /fetch|network|load failed/i.test(error.message)) {
            throw {
                success: false,
                message: 'Could not connect. Please check your internet connection and try again.',
            };
        }
        throw error;
    }

    async get<T = any>(endpoint: string, params?: Record<string, any>): Promise<ApiResponse<T>> {
        try {
            const url = new URL(this.getRequestUrl(endpoint));
            if (params) {
                const actualParams: Record<string, any> = (params.params && typeof params.params === 'object' && !Array.isArray(params.params))
                    ? (params.params as Record<string, any>)
                    : params;
                Object.keys(actualParams).forEach(key => {
                    if (actualParams[key] !== undefined && actualParams[key] !== null) {
                        url.searchParams.append(key, String(actualParams[key]));
                    }
                });
            }

            const response = await this.fetchWithTimeout(url.toString(), {
                method: 'GET',
                headers: this.getHeaders(),
                cache: 'no-store',
            });

            return await this.handleResponse<T>(response);
        } catch (error) {
            this.catchNetworkError(error);
        }
    }

    async post<T = any>(endpoint: string, body?: any): Promise<ApiResponse<T>> {
        try {
            const response = await this.fetchWithTimeout(this.getRequestUrl(endpoint), {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(body),
            });

            return await this.handleResponse<T>(response);
        } catch (error) {
            this.catchNetworkError(error);
        }
    }

    async patch<T = any>(endpoint: string, body?: any): Promise<ApiResponse<T>> {
        try {
            const response = await this.fetchWithTimeout(this.getRequestUrl(endpoint), {
                method: 'PATCH',
                headers: this.getHeaders(),
                body: JSON.stringify(body),
            });

            return await this.handleResponse<T>(response);
        } catch (error) {
            this.catchNetworkError(error);
        }
    }

    async put<T = any>(endpoint: string, body?: any): Promise<ApiResponse<T>> {
        try {
            const response = await this.fetchWithTimeout(this.getRequestUrl(endpoint), {
                method: 'PUT',
                headers: this.getHeaders(),
                body: JSON.stringify(body),
            });

            return await this.handleResponse<T>(response);
        } catch (error) {
            this.catchNetworkError(error);
        }
    }

    async delete<T = any>(endpoint: string): Promise<ApiResponse<T>> {
        try {
            const response = await this.fetchWithTimeout(this.getRequestUrl(endpoint), {
                method: 'DELETE',
                headers: this.getHeaders(),
            });

            return await this.handleResponse<T>(response);
        } catch (error) {
            this.catchNetworkError(error);
        }
    }

    async uploadFile<T = any>(endpoint: string, formData: FormData): Promise<ApiResponse<T>> {
        try {
            const headers: HeadersInit = {};

            if (typeof window !== 'undefined') {
                const token = localStorage.getItem('admin_token');
                if (token) {
                    headers['Authorization'] = `Bearer ${token}`;
                }
            }

            const response = await fetch(this.getRequestUrl(endpoint), {
                method: 'POST',
                headers,
                body: formData,
            });

            return await this.handleResponse<T>(response);
        } catch (error) {
            this.catchNetworkError(error);
        }
    }
}

export const apiClient = new ApiClient(API_BASE_URL);
