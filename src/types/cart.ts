export type BulkPricingTier = 'retailer' | 'distributor' | 'super-stockist';

export interface BulkItemPricing {
  isBulk: true;
  sno?: string;
  category?: string;
  size?: string;
  packingType?: string;
  pcsPerCarton: number;
  pcsLabel?: string;
  pricingTier: BulkPricingTier;
  billingCoToSS?: number;
  ssMargin?: number;
  billingSSToDist?: number;
  distMargin?: number;
  billingDistToRet?: number;
  billingPricePerCtn: number;
  gstRate: number;
  gstAmountPerCtn: number;
  retailPerCtn: number;
  retailPerPc: number;
  mrpPerPc: number;
  sourceFileName?: string;
}

export interface BulkPriceListItem {
  id: string;
  sno: string;
  particulars: string;
  category: string;
  size: string;
  packingType: string;
  pcsPerCarton: number;
  pcsLabel: string;
  billingCoToSS?: number;
  ssMargin?: number;
  billingSSToDist?: number;
  distMargin?: number;
  billingDistToRet: number;
  gstRate: number;
  gstAmountPerCtn: number;
  retailPerCtn: number;
  retailPerPc: number;
  mrpPerPc: number;
  defaultQty: number;
}

export interface CartItem {
  lineId: string;
  productId: string;
  name: string;
  shortName: string;
  packId: string;
  packLabel: string;
  unitPrice: number;
  originalUnitPrice: number;
  quantity: number;
  image?: string;
  customVisual?: 'monthly-box' | 'bogo-twin';
  customMixSummary?: string;
  bulkPricing?: BulkItemPricing;
}

export type PaymentMethod = 'upi-card' | 'cod';
export type PaymentGatewayProvider = 'sandbox' | 'razorpay';
export type OrderPaymentGateway = PaymentGatewayProvider | 'cod';
export type PaymentMode = 'test' | 'live';
export type PaymentStatus = 'paid' | 'cod_pending';

export interface PaymentGatewayConfig {
  provider: PaymentGatewayProvider;
  onlineEnabled: boolean;
  codEnabled: boolean;
  upiEnabled: boolean;
  cardEnabled: boolean;
  netbankingEnabled: boolean;
  walletEnabled: boolean;
}

export interface PaymentVerificationResult {
  paymentStatus: PaymentStatus;
  paymentGateway: OrderPaymentGateway;
  paymentMode: PaymentMode;
  paymentTransactionId: string;
  paymentInstrument: string;
}

export interface ShippingDetails {
  fullName: string;
  phone: string;
  address: string;
  city: string;
  pinCode: string;
}

export type OrderStatus =
  | 'Confirmed — Preparing Shipment'
  | 'Packed & Dispatched'
  | 'Delivered';

export interface OrderShipment {
  shipmentId: string;
  warehouseId: string;
  warehouseName: string;
  warehouseCity: string;
  warehousePinCode: string;
  etaLabel: string;
  expectedDateLabel: string;
  status: OrderStatus;
  itemLineIds: string[];
  itemsSummary: string[];
}

export interface OrderRecord {
  orderId: string;
  userId?: string;
  customerEmail?: string;
  createdAt: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus?: PaymentStatus;
  paymentGateway?: OrderPaymentGateway;
  paymentMode?: PaymentMode;
  paymentTransactionId?: string;
  paymentInstrument?: string;
  items: CartItem[];
  shipments?: OrderShipment[];
  subtotal: number;
  discount: number;
  promoCode: string | null;
  shippingFee: number;
  total: number;
  shipping: ShippingDetails;
}
