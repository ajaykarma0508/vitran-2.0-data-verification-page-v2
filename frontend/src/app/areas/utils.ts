import { Customer } from "../customer/customer";
import { GroupAssignment } from "./areas";

export const diffMembers = (currentMembers: GroupAssignment[], allCustomers: Customer[]) => {
    const memberIds = new Set(currentMembers.map(m => m.customerId));
    const available = allCustomers.filter(c => !memberIds.has(c.customerId));
    return available;
};
