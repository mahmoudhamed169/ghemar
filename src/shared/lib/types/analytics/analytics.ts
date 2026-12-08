/* ── GET /api/admin/analytics/client-locations ── */

export interface ClientLocationPoint {
  clientId: string;
  name: string;
  phone: string;
  clientCode: string | null;
  areaCode: string | null;
  lat: number;
  lng: number;
  addressLabel: string | null;
  availableBags: number;
  subscriptionsCount: number;
  lastSubscriptionAt: string | null;
  lastOrderAt: string | null;
}

export interface ClientLocationsResponse {
  success: boolean;
  data: {
    count: number;
    /** only the first 10,000 clients were sent */
    truncated: boolean;
    points: ClientLocationPoint[];
  };
}

/* ── GET /api/admin/analytics/subscriptions-by-area ── */

export interface GeoPolygon {
  type: "Polygon";
  /** GeoJSON: rings of [lng, lat] */
  coordinates: number[][][];
}

export type SubscriptionsGroupBy = "district" | "zone";

export interface AreaSubscriptions {
  /** null = the payments whose area is unknown. In district mode: the district key ("النرجس") */
  areaCode: string | null;
  areaName: string | null;
  areaNameAr: string | null;
  cityId: string | null;
  cityName: string | null;
  polygon: GeoPolygon | null;
  subscriptions: number;
  uniqueClients: number;
  amount: number;
  /** district mode: where the district's clients are; null when none has a location */
  center?: { lat: number; lng: number } | null;
  /** district mode: the client-written spellings merged into this district */
  spellings?: string[];
}

export interface SubscriptionsByAreaResponse {
  success: boolean;
  data: {
    from: string;
    to: string;
    totalSubscriptions: number;
    areas: AreaSubscriptions[];
    groupBy?: SubscriptionsGroupBy;
  };
}

/* ── GET /api/admin/analytics/driver-punctuality ── */

export interface PunctualityStats {
  total: number;
  onTime: number;
  late: number;
  /** percent, 0–100 */
  lateRate: number;
  avgDelayMinutes: number;
}

export interface DriverPunctuality {
  driverId: string;
  name: string;
  phone: string;
  pickups: PunctualityStats;
  deliveries: PunctualityStats;
  overall: PunctualityStats;
}

export interface DriverPunctualityResponse {
  success: boolean;
  data: {
    from: string;
    to: string;
    lateThresholdMinutes: number;
    drivers: DriverPunctuality[];
  };
}

/* ── GET / PUT /api/admin/settings/driver-app ── */

export interface DriverAppSettings {
  lateThresholdMinutes: number;
  scheduledOrdersInApp: boolean;
}

export interface DriverAppSettingsResponse {
  success: boolean;
  message?: string;
  data: DriverAppSettings;
}
