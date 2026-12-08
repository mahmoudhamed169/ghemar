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

/* ── GET /api/admin/orders/late-count ── */

export interface LateCountResponse {
  success: boolean;
  message: string;
  data: { count: number };
}
