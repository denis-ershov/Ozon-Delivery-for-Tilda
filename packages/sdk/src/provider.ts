/**
 * Контракт провайдера доставки.
 * @see docs/OZON_API_ARCHITECTURE.md
 */

export interface DeliveryProvider {
  check(params: CheckParams): Promise<CheckResult>;
  getPoints(params: PointsParams): Promise<Point[]>;
  checkout(params: CheckoutParams): Promise<CheckoutResult>;
  calculate(params: CalculateParams): Promise<CalculateResult>;
  createOrder(params: CreateOrderParams): Promise<OrderResult>;
}

export interface CheckParams {
  phone: string;
}

export interface CheckResult {
  isPossible: boolean;
}

export interface PointsParams {
  city: string;
}

export interface Point {
  mapPointId: number;
  lat: number;
  long: number;
}

export interface CheckoutParams {
  phone: string;
  items: CheckoutItem[];
}

export interface CheckoutItem {
  sku: number;
  offerId: string;
  quantity: number;
}

export interface CheckoutResult {
  splits: unknown[];
}

export interface CalculateParams {
  phone: string;
  mapPointId?: number;
  items: CheckoutItem[];
}

export interface CalculateResult {
  price: number;
  splits: unknown[];
}

export interface CreateOrderParams {
  buyer: unknown;
  recipient: unknown;
  delivery: unknown;
  splits: unknown[];
}

export interface OrderResult {
  orderNumber: string;
  postings: string[];
}
