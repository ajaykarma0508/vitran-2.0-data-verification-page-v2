export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

interface RequestOptions extends RequestInit {
    data?: any;
    query?: Record<string, any>;
}

export const client = async <T>(endpoint: string, { data, query, headers: customHeaders, ...customConfig }: RequestOptions = {}): Promise<T> => {
    const token = localStorage.getItem('token');

    const headers = new Headers({
        'Content-Type': 'application/json',
    });

    if (token) {
        headers.set('Authorization', `Bearer ${token}`);
    }

    if (customHeaders) {
        Object.entries(customHeaders).forEach(([key, value]) => {
            headers.set(key, value as string);
        });
    }

    const config: RequestInit = {
        method: data ? 'POST' : 'GET',
        body: data ? JSON.stringify(data) : undefined,
        headers,
        ...customConfig,
    };

    const response = await fetch(`${API_BASE_URL}${endpoint}${toQueryString(query)}`, config);

    if (response.status === 401) {
        // localStorage.removeItem('token');
        // window.location.assign('/auth'); // Optional: force redirect or let AuthContext handle it
        return Promise.reject({ message: 'Unauthorized' });
    }

    const responseData = await response.json();

    if (response.ok) {
        return responseData as T;
    } else {
        return Promise.reject(responseData);
    }
};

function toQueryString(params?: Record<string, any>): string {
    if (!params) return "";
    const search = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value === undefined || value === null) return;

        if (Array.isArray(value)) {
            value.forEach(v => search.append(key, String(v)));
        } else {
            search.append(key, String(value));
        }
    });

    const qs = search.toString();
    return qs ? `?${qs}` : "";
}