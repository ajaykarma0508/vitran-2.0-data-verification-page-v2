import { client } from "../request-client";
import { ResponseWrapper } from "../types";

const URL_BASE = "/data-verification"

export interface CardProduct {
    productId: number;
    imageUrl?: string;
    productName: string;
    inventoryId: number;
    quantity: number;
    price: number;
}

export interface DeliveryCard {
    id: number;
    status: string;
    products: CardProduct[];
    customerName: string;
    customerType: string;
    isCollected: boolean;
    area: string;
    phone: string;
    bill: number;
    expectedBill: number;
}

export interface ProductSummary {
    productId: number;
    imageUrl?: string;
    productName: string;
    workerTakenQuantity: number;
}

export interface ReturnProduct {
    productId: number;
    imageUrl?: string;
    productName: string;
    inventoryId: number;
    quantity: number;
    price: number;
}

export interface APIResponse {
    deliveryCards: DeliveryCard[];
    products: ProductSummary[];
    cashData: {
        cashCollected: number;
    };
    return: {
        products: ReturnProduct[];
    };
}

interface OverviewQuery {
    date?: string;
    workerId?: number;
    customerId?: number;
    areaId?: number;
}

export const dailyVerificationService = {

    overview: (query: OverviewQuery): Promise<ResponseWrapper<APIResponse>> => client(`${URL_BASE}/overview`, { query }),

    // cashSummary: (): Promise<ResponseWrapper<CashData[]>> => client(`${URL_BASE}/cash-summary`),

}