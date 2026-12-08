export type RecipientRole = "client" | "driver" | "admin" | "all";
export type NotificationType =
  | "new_order"
  | "express_order"
  | "delivery_due_no_driver"
  | "overdue_unassigned"
  | "order_update"
  | "driver_alert"
  | "system"
  // the backend may add new types — the UI falls back to a default look
  | (string & {});

export interface NotificationData {
  orderId?: string;
  orderNumber?: string;
  event?: string;
  status?: string;
  clientName?: string;
  /** the client's name in each language (order events) */
  clientNameAr?: string | null;
  clientNameEn?: string | null;
  clientPhone?: string;
  driverName?: string;
  driverPhone?: string;
  deliverySlotStart?: string;
  deliverySlotEnd?: string;
}

export interface Notification {
  _id: string;
  type: NotificationType;
  title: string;
  titleAr: string;
  body: string;
  bodyAr: string;
  data?: NotificationData;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationPagination {
  page: number;
  limit: number;
  total: number;
}

export interface NotificationsResponse {
  success: boolean;
  message: string;
  data: Notification[];
  pagination: NotificationPagination;
}

export type CreateNotificationType = "system" | "promo" | "order_update" | "driver_alert";

export interface CreateNotificationBody {
  recipientId: string;
  recipientRole: RecipientRole;
  title: string;
  titleAr: string;
  body: string;
  bodyAr: string;
  type: CreateNotificationType;
  data?: Record<string, unknown>;
  /** only with recipientId "all" + recipientRole "client": send to the customers carrying this label */
  labelId?: string;
}

export interface CreateNotificationResponse {
  success: boolean;
  message: string;
  /** HTTP status, set when the request failed */
  status?: number;
  /** a broadcast returns how many recipients it reached instead of the notification */
  data?: Partial<Notification> & { broadcast?: boolean; recipientCount?: number };
}
