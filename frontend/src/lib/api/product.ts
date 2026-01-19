import { client } from "../request-client";
import { ResponseWrapper } from "../types";

export interface Product {
    id: number;
    name: string;
    description?: string;
    price: number;
    unit: string;
    litresPerUnit: number;
    imageUrl?: string;
}

export const productService = {
    findAll: (): Promise<ResponseWrapper<Product[]>> => client("/products"),
}
