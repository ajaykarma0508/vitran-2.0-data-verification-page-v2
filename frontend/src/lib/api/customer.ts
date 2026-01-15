import { Customer } from "@/app/customer/customer";
import { client } from "../request-client";
import { ResponseWrapper } from "../types";

const URL_BASE = "/customers"

export const customerService = {

    list: (): Promise<ResponseWrapper<Customer[]>> => client(URL_BASE),

}