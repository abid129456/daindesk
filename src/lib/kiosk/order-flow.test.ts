import assert from "node:assert/strict";
import test from "node:test";
import {
  getKioskOrderConfirmation,
  getKioskOrderConfirmationHref,
  KIOSK_ORDER_REVALIDATE_PATHS,
} from "@/lib/kiosk/order-flow";

test("successful checkout produces inline order confirmation and tracking link", () => {
  assert.deepEqual(
    getKioskOrderConfirmation(
      {
        success: true,
        message: "Order placed successfully.",
        orderNumber: "A1B2C",
        trackingToken: "secure_tracking_token",
        totalAmount: 640,
        currency: "BDT",
      },
      { totalAmount: 0, currency: "BDT" }
    ),
    {
      orderNumber: "A1B2C",
      trackingHref: "/track/secure_tracking_token",
      totalAmount: 640,
      currency: "BDT",
    }
  );
});

test("failed or incomplete checkout does not show a success confirmation", () => {
  assert.equal(
    getKioskOrderConfirmation(
      { success: false, message: "Table unavailable." },
      { totalAmount: 100, currency: "BDT" }
    ),
    null
  );
  assert.equal(
    getKioskOrderConfirmation(
      { success: true, message: "Order placed.", orderNumber: "A1B2C" },
      { totalAmount: 100, currency: "BDT" }
    ),
    null
  );
});

test("checkout navigation goes to durable confirmation only after a complete success", () => {
  assert.equal(
    getKioskOrderConfirmationHref({
      success: true,
      message: "Order placed.",
      orderNumber: "A1B2C",
      trackingToken: "secret/token",
    }),
    "/kiosk/confirmation/secret%2Ftoken"
  );
  assert.equal(
    getKioskOrderConfirmationHref({ success: false, message: "Unavailable." }),
    null
  );
  assert.equal(
    getKioskOrderConfirmationHref({
      success: true,
      message: "Order placed.",
      orderNumber: "A1B2C",
    }),
    null
  );
});

test("successful checkout does not revalidate the now-occupied menu route", () => {
  assert.deepEqual(KIOSK_ORDER_REVALIDATE_PATHS, [
    "/admin",
    "/admin/tables",
    "/kiosk",
    "/chef",
  ]);
  assert.equal(
    KIOSK_ORDER_REVALIDATE_PATHS.some(
      (path: string) => path === "/kiosk/[tableId]"
    ),
    false
  );
});
