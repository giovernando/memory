export type OrderHistoryLine = {
  id: string;
  name: string;
  price: string;
  quantity: number;
  size?: string;
  sizeSurcharge?: number;
  sugar?: string;
  ice?: string;
  instructions?: string;
};

export type OrderHistoryRecord = {
  id?: string;
  order_code?: string;
  customer_name: string;
  customer_phone: string;
  fulfillment_type: string;
  payment_method?: string | null;
  order_items: OrderHistoryLine[];
  subtotal: number;
  status: string;
  created_at: string;
};

const HISTORY_STORAGE_KEY = "coffee_order_history";
const LEGACY_ORDERS_STORAGE_KEY = "coffee_local_orders";

export function createDemoOrderCode() {
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, "0");
  return `DEMO-${Date.now().toString(36).toUpperCase()}-${suffix}`;
}

export function saveDemoOrderHistory(order: OrderHistoryRecord) {
  const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
  const parsed: unknown = saved ? JSON.parse(saved) : [];
  if (!Array.isArray(parsed)) {
    throw new Error("Format riwayat pesanan lokal tidak valid.");
  }
  localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify([order, ...parsed]));
}

export function normalizePhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return digits.startsWith("62") ? `0${digits.slice(2)}` : digits;
}

function readOrderList(storageKey: string): OrderHistoryRecord[] {
  const saved = localStorage.getItem(storageKey);
  if (!saved) return [];

  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed)) return [];

  return parsed.filter((order): order is OrderHistoryRecord =>
    typeof order === "object" &&
    order !== null &&
    "customer_phone" in order &&
    typeof order.customer_phone === "string" &&
    "order_items" in order &&
    Array.isArray(order.order_items) &&
    "subtotal" in order &&
    typeof order.subtotal === "number" &&
    "status" in order &&
    typeof order.status === "string" &&
    "created_at" in order &&
    typeof order.created_at === "string" &&
    "customer_name" in order &&
    typeof order.customer_name === "string" &&
    "fulfillment_type" in order &&
    typeof order.fulfillment_type === "string",
  );
}

export function getAllDemoOrders() {
  const history = readOrderList(HISTORY_STORAGE_KEY);
  const legacyOrders = readOrderList(LEGACY_ORDERS_STORAGE_KEY);
  const seen = new Set<string>();

  return [...history, ...legacyOrders]
    .filter((order) => {
      const key = order.order_code || order.id || order.created_at;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export function findDemoOrders(phone: string) {
  const normalizedPhone = normalizePhone(phone);
  return getAllDemoOrders().filter(
    (order) => normalizePhone(order.customer_phone) === normalizedPhone,
  );
}

export function updateDemoOrderStatus(id: string, orderCode: string | undefined, status: string) {
  for (const storageKey of [HISTORY_STORAGE_KEY, LEGACY_ORDERS_STORAGE_KEY]) {
    const saved = localStorage.getItem(storageKey);
    if (!saved) continue;

    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) {
      throw new Error(`Format penyimpanan ${storageKey} tidak valid.`);
    }

    const updated = parsed.map((entry: unknown) => {
      if (typeof entry !== "object" || entry === null) return entry;
      const record = entry as Record<string, unknown>;
      return record.id === id || (orderCode && record.order_code === orderCode)
        ? { ...record, status }
        : entry;
    });
    localStorage.setItem(storageKey, JSON.stringify(updated));
  }
}
