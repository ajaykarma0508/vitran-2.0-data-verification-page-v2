import { Customer } from "../customer/customer";

export interface CustomerGroup {
    id: number;
    name: string;
    description: string;
    members?: GroupAssignment[];
    assignments?: [];
    createdAt: string;
    updatedAt: string;
    _count?: {
        members?: number;
        assignments?: number;
    };
}

interface ResponseWrapper<T> {
    success: boolean;
    message: string;
    data: T;
}

export interface GroupAssignment {
    id: number,
    customerGroupId: number,
    customerId: number,
    customer: {
        customerId: number,
        firstName: string,
        lastName: string,
        address1: string,
        address2: string,
        phoneNumber: string,
        role: string,
        city: string,
        pincode: string,
        classification: string,
        createdAt: string,
        updatedAt: string,
        primaryCustomerGroupId: string
    }
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

const getHeaders = () => {
    const token = localStorage.getItem('token');
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
};

export const areaApi = {
    // Groups
    getAll: async (): Promise<ResponseWrapper<CustomerGroup[]>> => {
        const res = await fetch(`${API_URL}/customer-groups`, { headers: getHeaders() });
        if (!res.ok) throw new Error('Failed to fetch areas');
        return res.json();
    },

    getOne: async (id: number): Promise<ResponseWrapper<CustomerGroup>> => {
        const res = await fetch(`${API_URL}/customer-groups/${id}`, { headers: getHeaders() });
        if (!res.ok) throw new Error('Failed to fetch area details');
        return res.json();
    },

    create: async (data: { name: string; description?: string }): Promise<ResponseWrapper<CustomerGroup>> => {
        const res = await fetch(`${API_URL}/customer-groups`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data)
        });
        if (!res.ok) throw new Error('Failed to create area');
        return res.json();
    },

    update: async (id: number, data: { name?: string; description?: string }): Promise<ResponseWrapper<CustomerGroup>> => {
        const res = await fetch(`${API_URL}/customer-groups/${id}`, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify(data)
        });
        if (!res.ok) throw new Error('Failed to update area');
        return res.json();
    },

    delete: async (id: number): Promise<ResponseWrapper<CustomerGroup>> => {
        const res = await fetch(`${API_URL}/customer-groups/${id}`, {
            method: 'DELETE',
            headers: getHeaders()
        });
        if (!res.ok) throw new Error('Failed to delete area');
        return res.json();
    },

    // Members
    addMembers: async (groupId: number, customerIds: number[]): Promise<ResponseWrapper<CustomerGroup>> => {
        const res = await fetch(`${API_URL}/customer-groups/${groupId}/members`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ customerIds })
        });
        if (!res.ok) throw new Error('Failed to add members');
        return res.json();
    },

    removeMembers: async (groupId: number, customerIds: number[]): Promise<ResponseWrapper<CustomerGroup>> => {
        const res = await fetch(`${API_URL}/customer-groups/${groupId}/members`, {
            method: 'DELETE',
            headers: getHeaders(),
            body: JSON.stringify({ customerIds })
        });
        if (!res.ok) throw new Error('Failed to remove members');
        return res.json();
    },

    // Products/Customers
    getAllCustomers: async (): Promise<ResponseWrapper<Customer[]>> => {
        const res = await fetch(`${API_URL}/customers`, { headers: getHeaders() });
        if (!res.ok) throw new Error('Failed to fetch customers');
        return res.json();
    },

    // Worker Assignment
    assignWorker: async (groupId: number, workerId: number): Promise<ResponseWrapper<CustomerGroup>> => {
        const res = await fetch(`${API_URL}/customer-groups/${groupId}/assign-worker`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ workerId })
        });
        if (!res.ok) throw new Error('Failed to assign worker');
        return res.json();
    },

    unassignWorker: async (id: number, workerId: number): Promise<ResponseWrapper<CustomerGroup>> => {
        const res = await fetch(`${API_URL}/customer-groups/${id}/assignments/${workerId}/unassign`, {
            method: 'PATCH',
            headers: getHeaders()
        });
        if (!res.ok) throw new Error('Failed to unassign worker');
        return res.json();
    }
};
