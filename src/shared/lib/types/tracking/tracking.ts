import { OrderStatus } from "../orders/order";

/** the step the driver is on for an order */
export type TaskType = "pickup" | "laundry_dropoff" | "laundry_pickup" | "delivery";

export interface LatLng {
  lat: number;
  lng: number;
}

/* ── GET /api/admin/drivers/locations ── */

export interface DriverLastLocation extends LatLng {
  accuracy?: number | null;
  /** m/s */
  speed?: number | null;
  /** degrees, 0 = north, clockwise */
  heading?: number | null;
  recordedAt: string;
}

export interface DriverCurrentOrder {
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
  currentTaskType: TaskType | null;
  isLate: boolean;
}

export interface DriverLocation {
  driverId: string;
  name: string;
  phone: string;
  isOnline: boolean;
  lastLocation: DriverLastLocation | null;
  lastSeenAt: string | null;
  /** the last location is more than 5 minutes old */
  isStale: boolean;
  activeOrdersCount: number;
  lateOrdersCount: number;
  currentOrder: DriverCurrentOrder | null;
}

export interface DriverLocationsResponse {
  success: boolean;
  message: string;
  data: DriverLocation[];
  serverTime: string;
}

/* ── GET /api/admin/drivers/:id/route ── */

export interface RoutePoint extends LatLng {
  recordedAt: string;
}

export interface RouteStop extends LatLng {
  from: string;
  to: string;
  durationMinutes: number;
}

export interface RouteEvent {
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
  at: string;
  location: LatLng | null;
}

export interface DriverRoute {
  driver: { _id: string; name: string; phone: string };
  driverId: string;
  from: string;
  to: string;
  simplified: boolean;
  pointsCount: number;
  points: RoutePoint[];
  stats: {
    distanceKm: number;
    durationMinutes: number;
    stops: RouteStop[];
  };
  events: RouteEvent[];
}

export interface DriverRouteResponse {
  success: boolean;
  message: string;
  data: DriverRoute;
}

/* ── GET /api/admin/orders/:id/route ── */

export type OrderLegKey = "to_pickup" | "to_laundry" | "to_laundry_pickup" | "to_customer";

export interface OrderRouteLeg {
  key: OrderLegKey;
  phase: "pickup" | "delivery";
  driver: { _id: string; name: string | null; phone: string | null };
  from: string;
  to: string;
  inProgress: boolean;
  /** an admin or the system changed the status: the times may not be the real ones */
  approximate: boolean;
  /** longer than 24 h: only its first 24 h are here */
  truncated: boolean;
  points: RoutePoint[];
  pointsCount: number;
  /** why there are no points */
  unavailableReason: "expired" | "no_points" | null;
  distanceKm: number;
  durationMinutes: number;
  stops: RouteStop[];
  /** the driver's other orders during the same trip */
  sharedWith: { orderId: string; orderNumber: string }[];
}

export interface OrderRoute {
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
  /** days the driver's points are kept */
  retentionDays: number;
  places: {
    pickup: LatLng | null;
    delivery: LatLng | null;
    laundry: (LatLng & { name: string; nameAr: string | null }) | null;
  };
  totals: { distanceKm: number; durationMinutes: number };
  legs: OrderRouteLeg[];
  events: { status: OrderStatus; at: string; location: LatLng | null }[];
}

export interface OrderRouteResponse {
  success: boolean;
  data: OrderRoute;
}

/* ── GET /api/admin/orders/late-count ── */

export interface LateCountResponse {
  success: boolean;
  message: string;
  data: { count: number };
}
