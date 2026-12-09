"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface KioskCartItem {
  lineKey: string;
  menuItemId: string;
  variantId: string | null;
  name: string;
  variantName: string | null;
  unitPrice: number;
  quantity: number;
  notes?: string;
}

export interface TableCartSession {
  sessionId: string;
  items: KioskCartItem[];
  customerName: string;
  customerPhone: string;
  notes: string;
}

interface KioskCartStore {
  cartsByTable: Record<string, TableCartSession>;
  ensureTableSession: (tableCode: string) => void;
  addItem: (
    tableCode: string,
    item: Omit<KioskCartItem, "lineKey" | "quantity">,
    quantity?: number
  ) => void;
  updateQuantity: (tableCode: string, lineKey: string, quantity: number) => void;
  removeItem: (tableCode: string, lineKey: string) => void;
  setCustomerInfo: (
    tableCode: string,
    patch: Partial<Pick<TableCartSession, "customerName" | "customerPhone" | "notes">>
  ) => void;
  resetTableSession: (tableCode: string) => void;
}

function createSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function createEmptySession(): TableCartSession {
  return {
    sessionId: createSessionId(),
    items: [],
    customerName: "",
    customerPhone: "",
    notes: "",
  };
}

function normalizeCode(tableCode: string): string {
  return tableCode.trim().toUpperCase();
}

export function buildLineKey(menuItemId: string, variantId: string | null): string {
  return `${menuItemId}:${variantId ?? "base"}`;
}

export const useKioskCartStore = create<KioskCartStore>()(
  persist(
    (set) => ({
      cartsByTable: {},

      ensureTableSession: (tableCode) => {
        const code = normalizeCode(tableCode);
        set((state) => {
          if (state.cartsByTable[code]) {
            return state;
          }
          return {
            cartsByTable: {
              ...state.cartsByTable,
              [code]: createEmptySession(),
            },
          };
        });
      },

      addItem: (tableCode, item, quantity = 1) => {
        const code = normalizeCode(tableCode);
        const safeQty = Math.max(1, Math.min(50, Math.floor(quantity)));
        const lineKey = buildLineKey(item.menuItemId, item.variantId);

        set((state) => {
          const current = state.cartsByTable[code] ?? createEmptySession();
          const existingIndex = current.items.findIndex(
            (i) => i.lineKey === lineKey
          );

          let nextItems: KioskCartItem[];
          if (existingIndex >= 0) {
            nextItems = current.items.map((existing, idx) =>
              idx === existingIndex
                ? {
                    ...existing,
                    quantity: Math.min(50, existing.quantity + safeQty),
                  }
                : existing
            );
          } else {
            nextItems = [
              ...current.items,
              {
                ...item,
                lineKey,
                quantity: safeQty,
              },
            ];
          }

          return {
            cartsByTable: {
              ...state.cartsByTable,
              [code]: {
                ...current,
                items: nextItems,
              },
            },
          };
        });
      },

      updateQuantity: (tableCode, lineKey, quantity) => {
        const code = normalizeCode(tableCode);
        set((state) => {
          const current = state.cartsByTable[code];
          if (!current) return state;

          const nextItems =
            quantity <= 0
              ? current.items.filter((i) => i.lineKey !== lineKey)
              : current.items.map((i) =>
                  i.lineKey === lineKey
                    ? { ...i, quantity: Math.min(50, Math.floor(quantity)) }
                    : i
                );

          return {
            cartsByTable: {
              ...state.cartsByTable,
              [code]: {
                ...current,
                items: nextItems,
              },
            },
          };
        });
      },

      removeItem: (tableCode, lineKey) => {
        const code = normalizeCode(tableCode);
        set((state) => {
          const current = state.cartsByTable[code];
          if (!current) return state;

          return {
            cartsByTable: {
              ...state.cartsByTable,
              [code]: {
                ...current,
                items: current.items.filter((i) => i.lineKey !== lineKey),
              },
            },
          };
        });
      },

      setCustomerInfo: (tableCode, patch) => {
        const code = normalizeCode(tableCode);
        set((state) => {
          const current = state.cartsByTable[code] ?? createEmptySession();
          return {
            cartsByTable: {
              ...state.cartsByTable,
              [code]: {
                ...current,
                ...patch,
              },
            },
          };
        });
      },

      resetTableSession: (tableCode) => {
        const code = normalizeCode(tableCode);
        set((state) => ({
          cartsByTable: {
            ...state.cartsByTable,
            [code]: createEmptySession(),
          },
        }));
      },
    }),
    {
      name: "dinedesk-kiosk-sessions-v1",
      storage: createJSONStorage(() => sessionStorage),
    }
  )
);
