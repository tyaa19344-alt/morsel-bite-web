export type UserRole = "customer" | "mitra" | "admin";
export type UserStatus = "active" | "suspended";
export type VerificationStatus = "pending" | "approved" | "rejected";
export type ApprovalStatus = "pending" | "approved" | "rejected";
export type OrderType = "pickup" | "delivery";
export type OrderStatus =
  | "ordered"
  | "prepared"
  | "picked_up"
  | "on_delivery"
  | "arrived"
  | "declined"
  | "cancelled";
export type PaymentMethod = "cash" | "transfer" | "ewallet" | "qris";
export type TicketCategory =
  | "order_issue"
  | "partner_inquiry"
  | "refund_request"
  | "verification";
export type TicketPriority = "normal" | "urgent";
export type TicketStatus = "open" | "in_progress" | "resolved";

export interface UserRecord {
  user_id: number;
  role: UserRole;
  username: string;
  full_name: string | null;
  email: string;
  phone_number: string | null;
  password_hash: string;
  status: UserStatus;
  suspension_reason: string | null;
  created_at: string;
}

export interface MitraSummary {
  mitra_id: number;
  business_name: string;
  address: string | null;
  city: string | null;
  open_time: string | null;
  close_time: string | null;
  free_delivery: boolean;
  verification_status: VerificationStatus;
  verification_note: string | null;
}

export interface MitraRecord extends MitraSummary {
  user_id: number;
  latitude: string | null;
  longitude: string | null;
  nib_doc: string | null;
  ktp_doc: string | null;
  store_photo_url: string | null;
  submitted_at: string;
}

export interface SessionUser {
  user_id: number;
  role: UserRole;
  username: string;
  full_name: string | null;
  email: string;
  phone_number: string | null;
  status: UserStatus;
  mitra: MitraSummary | null;
}

export interface CategoryRecord {
  category_id: number;
  category_name: string;
  item_count?: number;
  avg_discount?: number;
}

export interface MenuItemRecord {
  item_id: number;
  mitra_id: number;
  category_id: number;
  item_name: string;
  description: string | null;
  original_price: string;
  discount_percent: number;
  stock_quantity: number;
  pickup_start: string | null;
  pickup_end: string | null;
  image_url: string | null;
  is_available: boolean;
  approval_status: ApprovalStatus;
  rejection_reason: string | null;
  created_at: string;
}

export interface MenuCatalogItem {
  item_id: number;
  category_id: number;
  category_name: string;
  item_name: string;
  description: string | null;
  mitra_id: number;
  business_name: string;
  city: string | null;
  free_delivery: boolean;
  original_price: number;
  discount_percent: number;
  discounted_price: number;
  rating: number;
  review_count: number;
  stock_quantity: number;
  pickup_start: string | null;
  pickup_end: string | null;
  image_url: string | null;
  is_available: boolean;
  approval_status: ApprovalStatus;
}

export interface CartItemRecord {
  cart_item_id: number;
  user_id: number;
  item_id: number;
  quantity: number;
  added_at: string;
}

export interface OrderRecord {
  order_id: number;
  tracking_code: string;
  customer_id: number;
  mitra_id: number;
  order_type: OrderType;
  status: OrderStatus;
  delivery_address: string | null;
  delivery_fee: string;
  platform_fee: string;
  net_mitra_payout: string;
  total_price: string;
  payment_method: PaymentMethod;
  pickup_pin: string | null;
  customer_note: string | null;
  rejection_reason: string | null;
  driver_name: string | null;
  driver_vehicle: string | null;
  created_at: string;
}

export interface OrderItemRecord {
  order_item_id: number;
  order_id: number;
  item_id: number;
  quantity: number;
  unit_price: string;
}

export interface OrderStatusHistoryRecord {
  history_id: number;
  order_id: number;
  status: OrderStatus;
  changed_at: string;
}

export interface ReviewRecord {
  review_id: number;
  order_id: number;
  user_id: number;
  item_id: number;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface MessageRecord {
  message_id: number;
  sender_id: number;
  receiver_id: number;
  order_id: number | null;
  message_text: string;
  is_read: boolean;
  sent_at: string;
}

export interface SupportTicketRecord {
  ticket_id: number;
  ticket_code: string;
  user_id: number;
  order_id: number | null;
  category: TicketCategory;
  subject: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  created_at: string;
}
