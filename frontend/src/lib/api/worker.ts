import { client } from "../request-client";
import { ResponseWrapper } from "../types";

export interface Worker {
    workerId: number;
    firstName: string;
    lastName: string;
    phoneNumber: string;
    password: string;
    role: 'WORKER';
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

const URL_BASE = "/workers"

export const workerService = {

    list: (): Promise<Worker[]> => client(URL_BASE),

}