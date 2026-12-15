"use client";

import { useEffect } from "react";
import { rememberOrder } from "@/lib/recent-orders";

/** Remembers the order on this device so the customer finds it again under "Track my order" (number + token only). */
export function RememberOrder({ orderNumber, token }: { orderNumber: number; token: string }) {
  useEffect(() => rememberOrder(orderNumber, token), [orderNumber, token]);
  return null;
}
