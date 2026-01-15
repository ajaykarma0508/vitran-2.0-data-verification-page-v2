import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CustomerGroupService {
    private readonly logger = new Logger(CustomerGroupService.name);

    constructor(private prisma: PrismaService) { }

    async create(data: { name: string; description?: string }) {
        try {
            return await this.prisma.customerGroup.create({
                data,
            });
        } catch (error) {
            this.logger.error(`Failed to create customer group: ${error.message}`);
            throw new Error('Failed to create customer group');
        }
    }

    async findAll() {
        try {
            return await this.prisma.customerGroup.findMany({
                include: {
                    _count: {
                        select: { members: { where: { thruDate: null } }, assignments: { where: { thruDate: null } } }
                    }
                },
                orderBy: { createdAt: 'desc' }
            });
        } catch (error) {
            this.logger.error(`Failed to retrieve customer groups: ${error.message}`);
            throw new Error('Failed to retrieve customer groups');
        }
    }

    async findOne(id: number) {
        try {
            const group = await this.prisma.customerGroup.findUnique({
                where: { id },
                include: {
                    members: {
                        include: {
                            customer: true
                        },
                        where: {
                            thruDate: null // Only active members
                        }
                    },
                    assignments: {
                        include: {
                            worker: true
                        },
                        where: {
                            thruDate: null // Only active assignments
                        }
                    }
                }
            });

            if (!group) {
                throw new Error(`Customer group with ID ${id} not found`);
            }

            return group;
        } catch (error) {
            this.logger.error(`Failed to retrieve customer group ${id}: ${error.message}`);
            throw error;
        }
    }

    async update(id: number, data: { name?: string; description?: string }) {
        try {
            // Check if group exists first
            await this.findOne(id);

            return await this.prisma.customerGroup.update({
                where: { id },
                data,
            });
        } catch (error) {
            this.logger.error(`Failed to update customer group ${id}: ${error.message}`);
            throw error;
        }
    }

    async remove(id: number) {
        try {
            // Check if group exists first
            await this.findOne(id);

            return await this.prisma.customerGroup.delete({
                where: { id },
            });
        } catch (error) {
            this.logger.error(`Failed to delete customer group ${id}: ${error.message}`);
            throw error;
        }
    }

    async addMembers(groupId: number, customerIds: number[]) {
        try {
            // Validate group exists
            await this.findOne(groupId);

            if (!customerIds || customerIds.length === 0) {
                throw new Error('No customer IDs provided');
            }

            return await this.prisma.$transaction(async (tx) => {

                // 2. Create new memberships
                const data = customerIds.map(cid => ({
                    customerGroupId: groupId,
                    customerId: cid,
                    fromDate: new Date(),
                    thruDate: null
                }));

                const result = await tx.customerGroupMember.createMany({
                    data: data,
                    skipDuplicates: false
                });

                return {
                    added: result.count,
                    customerIds
                };
            });
        } catch (error) {
            this.logger.error(`Failed to add members to group ${groupId}: ${error.message}`);
            throw error;
        }
    }

    async removeMembers(groupId: number, customerIds: number[]) {
        try {
            // Validate group exists
            await this.findOne(groupId);

            if (!customerIds || customerIds.length === 0) {
                throw new Error('No customer IDs provided');
            }

            const result = await this.prisma.customerGroupMember.updateMany({
                where: {
                    customerGroupId: groupId,
                    customerId: { in: customerIds }
                },
                data: {
                    thruDate: new Date()
                }
            });

            return {
                removed: result.count,
                customerIds
            };
        } catch (error) {
            this.logger.error(`Failed to remove members from group ${groupId}: ${error.message}`);
            throw error;
        }
    }

    async getMembers(groupId: number) {
        try {
            const group = await this.prisma.customerGroup.findUnique({
                where: { id: groupId },
                include: {
                    members: {
                        include: {
                            customer: true
                        }
                    }
                }
            });

            if (!group) {
                throw new Error(`Customer group with ID ${groupId} not found`);
            }

            return group.members.map(m => m.customer);
        } catch (error) {
            this.logger.error(`Failed to retrieve members for group ${groupId}: ${error.message}`);
            throw error;
        }
    }

    async assignWorker(groupId: number, workerId: number) {
        try {
            // Validate group exists
            await this.findOne(groupId);

            // Check if worker exists
            const worker = await this.prisma.worker.findUnique({
                where: { workerId }
            });

            if (!worker) {
                throw new Error(`Worker with ID ${workerId} not found`);
            }

            // Check if worker is already assigned to this group
            const existingAssignment = await this.prisma.workerGroupAssignment.findFirst({
                where: {
                    customerGroupId: groupId,
                    workerId: workerId,
                    thruDate: null // Active assignment
                }
            });

            if (existingAssignment) {
                throw new Error('Worker is already assigned to this group');
            }

            // Create assignment
            return await this.prisma.workerGroupAssignment.create({
                data: {
                    customerGroupId: groupId,
                    workerId: workerId,
                    fromDate: new Date(),
                },
                include: {
                    worker: true,
                    group: true
                }
            });
        } catch (error) {
            this.logger.error(`Failed to assign worker ${workerId} to group ${groupId}: ${error.message}`);
            throw error;
        }
    }

    async unassignWorker(workerId: number, customerGroupId: number) {
        try {
            // Check if assignment exists
            const assignment = await this.prisma.workerGroupAssignment.findFirst({
                where: {
                    workerId,
                    customerGroupId,
                    thruDate: null
                }
            });

            if (!assignment) {
                throw new Error(`Assignment with ID not found`);
            }

            if (assignment.thruDate !== null) {
                throw new Error('Assignment is already inactive');
            }

            // Update assignment with thruDate
            await this.prisma.workerGroupAssignment.updateMany({ where: { workerId, customerGroupId }, data: { thruDate: new Date() } });

            return {
                unassigned: 1,
                workerId,
                customerGroupId
            };
        } catch (error) {
            this.logger.error(`Failed to unassign worker assignment: ${error.message}`);
            throw error;
        }
    }
}