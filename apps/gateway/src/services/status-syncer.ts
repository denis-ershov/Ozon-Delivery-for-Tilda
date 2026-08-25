/**
 * Фоновый сервис синхронизации статусов заказов с Ozon Seller API.
 * @see docs/GATEWAY_ARCHITECTURE.md
 */

import { inArray, eq } from 'drizzle-orm';
import { db, schema } from '../db/index.js';
import { ozonServiceManager } from './ozon-service.js';

const ACTIVE_STATUSES = ['NEW', 'CREATED_IN_OZON', 'IN_TRANSIT', 'ARRIVED_AT_PICKUP'];

export class StatusSyncerWorker {
  private timer: NodeJS.Timeout | null = null;
  private isRunning = false;
  private intervalMs: number;

  constructor(intervalMinutes = 15) {
    this.intervalMs = intervalMinutes * 60 * 1000;
  }

  public start(): void {
    if (this.timer) return;

    // Первый запуск через 1 минуту после старта сервера
    setTimeout(() => {
      this.syncActiveOrders();
    }, 60000);

    this.timer = setInterval(() => {
      this.syncActiveOrders();
    }, this.intervalMs);

    console.log(`[StatusSyncerWorker] Background worker started (interval: ${this.intervalMs / 60000}m)`);
  }

  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  public async syncActiveOrders(): Promise<void> {
    if (this.isRunning) return;
    this.isRunning = true;

    try {
      const activeOrders = await db.query.orders.findMany({
        where: inArray(schema.orders.status, ACTIVE_STATUSES),
        limit: 50,
      });

      if (activeOrders.length === 0) {
        this.isRunning = false;
        return;
      }

      console.log(`[StatusSyncerWorker] Syncing ${activeOrders.length} active orders...`);

      for (const order of activeOrders) {
        if (!order.ozonPostingNumber) continue;

        try {
          const { provider } = await ozonServiceManager.getProviderForSite({ siteId: order.siteId });
          const info = await provider.getOrderInfo(order.ozonPostingNumber);

          if (info.status && info.status !== order.status) {
            console.log(
              `[StatusSyncerWorker] Order #${order.tildaTranId} status updated: ${order.status} -> ${info.status}`
            );

            await db
              .update(schema.orders)
              .set({
                status: info.status,
                trackingHistory: info.trackingHistory,
                lastSyncedAt: new Date(),
                updatedAt: new Date(),
              })
              .where(eq(schema.orders.id, order.id));
          } else {
            await db
              .update(schema.orders)
              .set({
                lastSyncedAt: new Date(),
              })
              .where(eq(schema.orders.id, order.id));
          }
        } catch (err: any) {
          console.warn(
            `[StatusSyncerWorker] Error syncing order #${order.tildaTranId} (${order.ozonPostingNumber}):`,
            err.message
          );
        }
      }
    } catch (err: any) {
      console.warn('[StatusSyncerWorker] Database query skipped (PostgreSQL offline or auth pending):', err?.message || err);
    } finally {
      this.isRunning = false;
    }
  }
}

export const statusSyncerWorker = new StatusSyncerWorker();
