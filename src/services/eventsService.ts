import type { LeadEvent } from '../types';
import { storage } from './storage';

const delay = () => new Promise<void>((resolve) => setTimeout(resolve, 300));

export const eventsService = {
  async list(leadId?: string) {
    await delay();
    const allEvents = storage.events();
    return leadId ? allEvents.filter((event) => event.leadId === leadId) : allEvents;
  },
  async get(id: string) {
    await delay();
    return storage.events().find((event) => event.id === id);
  },
  async create(event: LeadEvent) {
    await delay();
    storage.saveEvents([...storage.events(), event]);
    return event;
  },
  async update(id: string, patch: Partial<LeadEvent>) {
    await delay();
    const allEvents = storage
      .events()
      .map((event) => (event.id === id ? { ...event, ...patch } : event));
    storage.saveEvents(allEvents);
    return allEvents.find((event) => event.id === id);
  },
  async remove(id: string) {
    await delay();
    storage.saveEvents(storage.events().filter((event) => event.id !== id));
  },
};
