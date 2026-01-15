import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe, HttpCode, HttpStatus } from '@nestjs/common';
import { CustomerGroupService } from './customer-group.service';

@Controller('customer-groups')
export class CustomerGroupController {
    constructor(private readonly customerGroupService: CustomerGroupService) { }

    @Post()
    @HttpCode(HttpStatus.CREATED)
    async create(@Body() body: { name: string; description?: string }) {
        try {
            const result = await this.customerGroupService.create(body);
            return {
                success: true,
                message: 'Customer group created successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to create customer group',
                data: null
            };
        }
    }

    @Get()
    @HttpCode(HttpStatus.OK)
    async findAll() {
        try {
            const result = await this.customerGroupService.findAll();
            return {
                success: true,
                message: 'Customer groups retrieved successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to retrieve customer groups',
                data: null
            };
        }
    }

    @Get(':id')
    @HttpCode(HttpStatus.OK)
    async findOne(@Param('id', ParseIntPipe) id: number) {
        try {
            const result = await this.customerGroupService.findOne(id);
            return {
                success: true,
                message: 'Customer group retrieved successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to retrieve customer group',
                data: null
            };
        }
    }

    @Patch(':id')
    @HttpCode(HttpStatus.OK)
    async update(
        @Param('id', ParseIntPipe) id: number,
        @Body() body: { name?: string; description?: string }
    ) {
        try {
            const result = await this.customerGroupService.update(id, body);
            return {
                success: true,
                message: 'Customer group updated successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update customer group',
                data: null
            };
        }
    }

    @Delete(':id')
    @HttpCode(HttpStatus.OK)
    async remove(@Param('id', ParseIntPipe) id: number) {
        try {
            const result = await this.customerGroupService.remove(id);
            return {
                success: true,
                message: 'Customer group deleted successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to delete customer group',
                data: null
            };
        }
    }

    @Post(':id/members')
    @HttpCode(HttpStatus.OK)
    async addMembers(
        @Param('id', ParseIntPipe) id: number,
        @Body() body: { customerIds: number[] }
    ) {
        try {
            const result = await this.customerGroupService.addMembers(id, body.customerIds);
            return {
                success: true,
                message: 'Members added to group successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to add members to group',
                data: null
            };
        }
    }

    @Delete(':id/members')
    @HttpCode(HttpStatus.OK)
    async removeMembers(
        @Param('id', ParseIntPipe) id: number,
        @Body() body: { customerIds: number[] }
    ) {
        try {
            const result = await this.customerGroupService.removeMembers(id, body.customerIds);
            return {
                success: true,
                message: 'Members removed from group successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to remove members from group',
                data: null
            };
        }
    }

    @Get(':id/members')
    @HttpCode(HttpStatus.OK)
    async getMembers(@Param('id', ParseIntPipe) id: number) {
        try {
            const result = await this.customerGroupService.getMembers(id);
            return {
                success: true,
                message: 'Group members retrieved successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to retrieve group members',
                data: null
            };
        }
    }

    @Post(':id/assign-worker')
    @HttpCode(HttpStatus.OK)
    async assignWorker(
        @Param('id', ParseIntPipe) id: number,
        @Body() body: { workerId: number }
    ) {
        try {
            const result = await this.customerGroupService.assignWorker(id, body.workerId);
            return {
                success: true,
                message: 'Worker assigned to group successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to assign worker to group',
                data: null
            };
        }
    }

    @Patch(':id/assignments/:workerId/unassign')
    @HttpCode(HttpStatus.OK)
    async unassignWorker(
        @Param('id', ParseIntPipe) id: number,
        @Param('workerId', ParseIntPipe) workerId: number
    ) {
        try {
            const result = await this.customerGroupService.unassignWorker(workerId, id);
            return {
                success: true,
                message: 'Worker unassigned from group successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to unassign worker from group',
                data: null
            };
        }
    }
}