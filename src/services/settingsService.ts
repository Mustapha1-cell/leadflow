import type { DisplayCurrency } from '../types';
import { storage } from './storage';

export const settingsService = {
  displayCurrency: () => storage.displayCurrency(),
  saveDisplayCurrency: (currency: DisplayCurrency) => storage.saveDisplayCurrency(currency),
  readNotificationIds: () => storage.readNotifications(),
  markNotificationsRead: (ids: string[]) => storage.saveReadNotifications(ids),
};
