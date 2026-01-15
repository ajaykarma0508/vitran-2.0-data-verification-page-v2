import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DataVerificationService {
  private readonly logger = new Logger(DataVerificationService.name);

  constructor(private prisma: PrismaService) { }

  private createDateFromString(dateInput?: Date | string): Date {
    if (!dateInput) {
      const now = new Date();
      const todayString = now.getFullYear() + '-' +
        String(now.getMonth() + 1).padStart(2, '0') + '-' +
        String(now.getDate()).padStart(2, '0');
      return new Date(todayString + 'T00:00:00.000Z');
    }

    if (typeof dateInput === 'string') {
      return new Date(dateInput + 'T00:00:00.000Z');
    }

    const dateStr = dateInput.getFullYear() + '-' +
      String(dateInput.getMonth() + 1).padStart(2, '0') + '-' +
      String(dateInput.getDate()).padStart(2, '0');
    return new Date(dateStr + 'T00:00:00.000Z');
  }

  /**
   * Get simple worker cash summary - worker ID, name and cash collected
   */
  async getWorkerCashSummary(date?: Date, workerId?: number) {
    const targetDate = this.createDateFromString(date);
    const endDate = new Date(targetDate.getTime() + 24 * 60 * 60 * 1000);
    this.logger.log(`Getting worker cash summary for ${targetDate.toDateString()}`);

    // Get cash in hand for all workers for the day
    const cashData = await this.prisma.cashInHand.findMany({
      where: {
        date: {
          gte: targetDate,
          lt: endDate
        }
      },
      include: {
        worker: {
          select: {
            workerId: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });

    // Return format with IDs included
    return cashData.map(cash => ({
      workerId: cash.worker.workerId,
      workerName: `${cash.worker.firstName} ${cash.worker.lastName}`,
      cashCollected: cash.amount
    }));
  }

  async getDailyDeliveriesOverview(filters: {
    date?: Date | string;
    customerId?: number;
    areaId?: number;
    workerId?: number;
  }) {
    if (!filters.workerId) {
      throw new Error('workerId is required');
    }

    const targetDate = this.createDateFromString(filters.date);
    const endDate = new Date(targetDate.getTime() + 86400000); // 24h in ms

    this.logger.log(`Getting daily deliveries overview for ${targetDate.toDateString()}`);

    // Build customer filter
    const customerWhere: any = {};
    if (filters.customerId) {
      customerWhere.customerId = filters.customerId;
    }
    if (filters.areaId) {
      customerWhere.groupMemberships = {
        some: { customerGroupId: filters.areaId, thruDate: null }
      };
    }

    // Parallel queries for optimal performance
    const [products, workerInventories, customerInventories, payments] = await Promise.all([
      // Load all products in memory (max ~20 products)
      this.prisma.product.findMany({
        select: {
          productId: true,
          productName: true,
          currentProductPrice: true,
          imageUrl: true
        }
      }),

      // Worker inventory for the day
      this.prisma.workerInventory.findMany({
        where: {
          workerId: filters.workerId,
          date: { gte: targetDate, lt: endDate }
        },
        select: {
          inventoryId: true,
          totalPickedQuantity: true
        }
      }),

      // Customer deliveries with all needed data
      this.prisma.customerInventory.findMany({
        where: {
          date: { gte: targetDate, lt: endDate },
          workerId: filters.workerId,
          customer: customerWhere
        },
        select: {
          customerId: true,
          inventoryId: true,
          deliveredQuantity: true,
          verificationId: true,
          customer: {
            select: {
              customerId: true,
              firstName: true,
              lastName: true,
              phoneNumber: true,
              classification: true,
              groupMemberships: {
                where: { thruDate: null },
                include: {
                  group: { select: { name: true } }
                },
                take: 1
              }
            }
          }
        }
      }),

      // Payment data
      this.prisma.paymentReceived.findMany({
        where: {
          date: { gte: targetDate, lt: endDate },
          workerId: filters.workerId,
          customer: customerWhere
        },
        select: {
          customerId: true,
          inventoryId: true,
          bill: true,
          isCollected: true
        }
      })
    ]);

    // Get inventory to product mapping
    const inventoryIds = [
      ...new Set([
        ...workerInventories.map(wi => wi.inventoryId),
        ...customerInventories.map(ci => ci.inventoryId)
      ])
    ];

    const inventories = await this.prisma.inventory.findMany({
      where: { inventoryId: { in: inventoryIds } },
      select: {
        inventoryId: true,
        productId: true
      }
    });

    // Create efficient lookup maps
    const productMap = new Map(
      products.map(p => [
        p.productId,
        {
          productId: p.productId,
          productName: p.productName,
          price: Number(p.currentProductPrice),
          imageUrl: p.imageUrl || undefined
        }
      ])
    );

    const inventoryToProductMap = new Map(
      inventories.map(inv => [inv.inventoryId, inv.productId])
    );

    const workerInventoryMap = new Map(
      workerInventories.map(wi => [
        wi.inventoryId,
        Number(wi.totalPickedQuantity) || 0
      ])
    );

    const paymentMap = new Map(
      payments.map(p => [
        `${p.customerId}-${p.inventoryId}`,
        {
          bill: Number(p.bill),
          isCollected: p.isCollected
        }
      ])
    );

    // Calculate cash collected (only from verified and collected payments)
    const cashCollected = payments
      .filter(p => p.isCollected)
      .reduce((sum, p) => sum + Number(p.bill), 0);

    // Process delivery cards grouped by customer
    const customerMap = new Map<number, any>();

    for (const delivery of customerInventories) {
      const { customerId, inventoryId, deliveredQuantity, verificationId, customer } = delivery;
      const productId = inventoryToProductMap.get(inventoryId);
      const product = productId ? productMap.get(productId) : null;

      if (!product) continue;

      // Initialize customer entry
      if (!customerMap.has(customerId)) {
        const paymentKey = `${customerId}-${inventoryId}`;
        const payment = paymentMap.get(paymentKey);

        customerMap.set(customerId, {
          id: customerId,
          status: verificationId ? 'Confirmed' : 'Pending',
          products: [],
          customerName: `${customer.firstName} ${customer.lastName || ''}`.trim(),
          customerType: customer.classification,
          isCollected: payment?.isCollected || false,
          area: customer.groupMemberships[0]?.group?.name || 'Unknown',
          phone: customer.phoneNumber || '',
          bill: 0,
          expectedBill: 0
        });
      }

      const customerData = customerMap.get(customerId)!;
      const quantity = Number(deliveredQuantity) || 0;

      // Add product to customer
      customerData.products.push({
        productId: product.productId,
        imageUrl: product.imageUrl,
        productName: product.productName,
        inventoryId,
        quantity,
        price: product.price
      });

      // Update bills
      customerData.expectedBill += quantity * product.price;

      // Get payment for this delivery
      const paymentKey = `${customerId}-${inventoryId}`;
      const payment = paymentMap.get(paymentKey);
      if (payment) {
        customerData.bill += payment.bill;
      }

      // Update status (if any delivery is not verified, status is Pending)
      if (!verificationId) {
        customerData.status = 'Pending';
      }
    }

    // Calculate products worker picked - GROUP BY PRODUCT ID to avoid duplicates
    const productQuantityMap = new Map<number, number>();

    for (const wi of workerInventories) {
      const productId = inventoryToProductMap.get(wi.inventoryId);
      if (productId) {
        const currentQty = productQuantityMap.get(productId) || 0;
        productQuantityMap.set(
          productId,
          currentQty + (Number(wi.totalPickedQuantity) || 0)
        );
      }
    }

    const productsWorkerPicked = Array.from(productQuantityMap.entries()).map(([productId, totalQty]) => {
      const product = productMap.get(productId);
      return {
        productId: product?.productId || 0,
        imageUrl: product?.imageUrl,
        productName: product?.productName || 'Unknown',
        workerTakenQuantity: totalQty
      };
    });

    // Calculate returns: worker picked - total delivered per inventory
    const deliveryTotals = new Map<number, number>();
    for (const delivery of customerInventories) {
      const inventoryId = delivery.inventoryId;
      const delivered = Number(delivery.deliveredQuantity) || 0;
      deliveryTotals.set(
        inventoryId,
        (deliveryTotals.get(inventoryId) || 0) + delivered
      );
    }

    const returnProducts = [];
    for (const [inventoryId, totalDelivered] of deliveryTotals.entries()) {
      const picked = workerInventoryMap.get(inventoryId) || 0;
      const returnQty = picked - totalDelivered;

      if (returnQty > 0) {
        const productId = inventoryToProductMap.get(inventoryId);
        const product = productId ? productMap.get(productId) : null;

        if (product) {
          returnProducts.push({
            productId: product.productId,
            imageUrl: product.imageUrl,
            productName: product.productName,
            inventoryId,
            quantity: returnQty,
            price: product.price
          });
        }
      }
    }

    // Build final response
    return {
      deliveryCards: Array.from(customerMap.values()),
      products: productsWorkerPicked,
      cashData: {
        cashCollected
      },
      return: {
        products: returnProducts
      }
    };
  }
}
