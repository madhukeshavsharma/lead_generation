import { EventEmitter } from 'node:events';
import type { NotificationItem } from '../contracts/v5.js';

export type CompanyEventPayload =
  | { type: 'notification'; companyId: string; data: NotificationItem }
  | { type: 'audit'; companyId: string; data: { action: string; targetId: string } };

class PlatformEventBus extends EventEmitter {
  emitCompanyEvent(event: CompanyEventPayload): void {
    this.emit(`company:${event.companyId}`, event);
  }

  subscribeCompany(
    companyId: string,
    listener: (event: CompanyEventPayload) => void,
  ): () => void {
    const channel = `company:${companyId}`;
    this.on(channel, listener);
    return () => {
      this.off(channel, listener);
    };
  }
}

export const platformEventBus = new PlatformEventBus();
