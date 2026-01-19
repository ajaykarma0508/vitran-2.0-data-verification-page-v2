import { client } from "../request-client";
import { ResponseWrapper } from "../types";

export interface AuditMonth {
    id: number;
    month: number;
    year: number;
    openingBalance: number;
    closingBalance: number;
    totalRevenue: number;
    totalCommission: number;
    avgOnlinePayment: number;
    avgCashPayment: number;
    isClosed: boolean;
    updatedAt: string;
}

export interface PaymentDetail {
    id: number;
    date: string;
    previousBalance: number;
    todayBill: number;
    totalBalance: number;
    onlinePayment: number;
    cashPayment: number;
    commission: number;
    finalBalance: number;
}

export interface PaymentReport {
    month: number;
    year: number;
    totalRecords: number;
    payments: PaymentDetail[];
}

export interface StockReceived {
    id: number;
    productName: string;
    quantityReceived: number;
    litres: number;
    date: string;
}

export interface DailySummary {
    date: string;
    month: number;
    year: number;
    payment: PaymentDetail | null;
    stock: StockReceived[];
}

const URL_BASE = "/audit";

export const auditService = {
    // Month APIs
    getMonth: (month: number, year: number): Promise<ResponseWrapper<AuditMonth>> =>
        client(`${URL_BASE}/month/${month}/${year}`),

    getCurrentMonth: (): Promise<ResponseWrapper<AuditMonth>> =>
        client(`${URL_BASE}/month/current`),


    getStockReport: (month: number, year: number): Promise<ResponseWrapper<any[]>> =>
        client(`${URL_BASE}/stock/${month}/${year}`),

    updatePayment: (id: number, data: any): Promise<ResponseWrapper<PaymentDetail>> =>
        client(`${URL_BASE}/payment/update/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

    // Summary/Report API (Unified)
    getSummary: (params: { month?: number; year?: number; from?: string; to?: string }): Promise<ResponseWrapper<any>> => {
        const query = new URLSearchParams();
        if (params.month) query.append('month', params.month.toString());
        if (params.year) query.append('year', params.year.toString());
        if (params.from) query.append('from', params.from);
        if (params.to) query.append('to', params.to);
        return client(`${URL_BASE}/summary?${query.toString()}`);
    },

    getDailySummary: (date: string): Promise<ResponseWrapper<DailySummary>> =>
        client(`${URL_BASE}/summary/date/${date}`),

    recalculate: (month: number, year: number): Promise<ResponseWrapper<any>> =>
        client(`${URL_BASE}/calculate/month/${month}/${year}`, { method: 'POST' }),

    createMonth: (data: { month: number, year: number }): Promise<ResponseWrapper<AuditMonth>> =>
        client(`${URL_BASE}/month/create`, { method: 'POST', body: JSON.stringify(data) }),

    // Stock APIs
    addStock: (data: any): Promise<ResponseWrapper<StockReceived>> =>
        client(`${URL_BASE}/stock/add`, { method: 'POST', body: JSON.stringify(data) }),

    updateStock: (id: number, data: any): Promise<ResponseWrapper<StockReceived>> =>
        client(`${URL_BASE}/stock/update/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

    addPayment: (data: any): Promise<ResponseWrapper<PaymentDetail>> =>
        client(`${URL_BASE}/payment/add`, { method: 'POST', body: JSON.stringify(data) }),

}
