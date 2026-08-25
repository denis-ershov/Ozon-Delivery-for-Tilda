/**
 * Доменные DTO и типы для слоя доставки.
 * @see docs/OZON_API_ARCHITECTURE.md
 */

export interface DeliveryItem {
  sku?: string | number;
  offerId?: string;
  name: string;
  quantity: number;
  price: number;
  weightGrams?: number;
}

export interface DeliveryPoint {
  id: string | number;
  name: string;
  address: string;
  lat: number;
  lng: number;
  type: 'pvz' | 'postamat' | 'courier';
  workingHours?: string;
  hasFittingRoom?: boolean;
  hasCardPayment?: boolean;
  hasCashPayment?: boolean;
  minDeliveryDays?: number;
  maxDeliveryDays?: number;
  price?: number;
}

export interface PointDetail extends DeliveryPoint {
  howToGet?: string;
  phones?: string[];
  schedule?: Record<string, string>;
  photos?: string[];
  maxDimensions?: {
    weightKg?: number;
    lengthCm?: number;
    widthCm?: number;
    heightCm?: number;
  };
}

export interface DeliveryCheckParams {
  phone: string;
}

export interface DeliveryCheckResult {
  isPossible: boolean;
  reason?: string;
}

export interface DeliveryPointsParams {
  city: string;
  hasFittingRoom?: boolean;
  isPostamat?: boolean;
}

export interface DeliveryMapParams {
  topLeft: { latitude: number; longitude: number };
  bottomRight: { latitude: number; longitude: number };
  zoom?: number;
  filter?: {
    hasFittingRoom?: boolean;
    isPostamat?: boolean;
  };
}

export interface DeliveryCheckoutParams {
  phone: string;
  city: string;
  items: DeliveryItem[];
  mapPointId?: string | number;
}

export interface DeliveryCheckoutResult {
  sessionId: string;
  price: number;
  ttlSeconds: number;
  splits?: Array<{
    splitId: string;
    deliverySchema: string;
    price: number;
  }>;
}

export interface CreateOrderParams {
  tildaTranId: string;
  tildaFormId?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  pvzId: string | number;
  pvzAddress?: string;
  deliveryPrice: number;
  cartTotal?: number;
  siteToken?: string;
  items: DeliveryItem[];
}

export interface CreateOrderResult {
  success: boolean;
  ozonOrderId?: string;
  postingNumber?: string;
  status: string;
  errorMessage?: string;
}

export interface CancelReason {
  id: number;
  title: string;
  typeId?: number;
  description?: string;
}

export interface OrderCancelCheckResult {
  canCancel: boolean;
  orderId: string | number;
  currentStatus?: string;
  reason?: string;
}

export interface OrderCancelResult {
  operationId: string;
  status: string;
}

export interface PostingMarksResult {
  postingNumber: string;
  items: Array<{
    productId: number;
    sku?: number;
    name?: string;
    marks: Array<{ mark: string; type: string }>;
  }>;
}
