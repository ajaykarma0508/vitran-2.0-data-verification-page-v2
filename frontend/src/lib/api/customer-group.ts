import { CustomerGroup } from "@/app/areas/areas";
import { client } from "../request-client";
import { ResponseWrapper } from "../types";

const URL_BASE = "/customer-groups"

export const customerGroupService = {

    list: (): Promise<ResponseWrapper<CustomerGroup[]>> => client(URL_BASE),

}