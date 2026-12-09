import { Resend } from "resend";

export interface ReservationEmailPayload {
  to: string;
  customerName: string;
  bookingId: string;
  reservationAt: Date;
  partySize: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  rejectionReason?: string | null;
}

function getResendClient(): { client: Resend; from: string } | null {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();

  if (
    !apiKey ||
    !from ||
    apiKey.includes("your_resend_api_key") ||
    apiKey === "re_your_resend_api_key"
  ) {
    return null;
  }

  return {
    client: new Resend(apiKey),
    from,
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDateTime(date: Date): string {
  return date.toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export async function sendReservationEmail(
  payload: ReservationEmailPayload
): Promise<{ sent: boolean; skipped?: boolean }> {
  const resendConfig = getResendClient();
  if (!resendConfig) {
    return { sent: false, skipped: true };
  }

  const safeName = escapeHtml(payload.customerName);
  const safeBookingId = escapeHtml(payload.bookingId);
  const formattedDate = escapeHtml(formatDateTime(payload.reservationAt));
  const safeReason = payload.rejectionReason
    ? escapeHtml(payload.rejectionReason)
    : null;

  let subject = `DineDesk Reservation Received (${payload.bookingId})`;
  let heading = "Reservation Request Received";
  let intro =
    "Thank you for requesting a table at DineDesk. Your reservation is currently pending review by our team.";

  if (payload.status === "APPROVED") {
    subject = `DineDesk Reservation Approved (${payload.bookingId})`;
    heading = "Your Reservation Is Approved";
    intro =
      "Great news! Your table reservation has been approved. Please share your Booking ID when you arrive.";
  } else if (payload.status === "REJECTED") {
    subject = `DineDesk Reservation Update (${payload.bookingId})`;
    heading = "Reservation Request Declined";
    intro =
      "We are sorry, but we could not accommodate your reservation request for the selected slot.";
  }

  const html = `
    <div style="font-family: Arial, sans-serif; color: #1f1916; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e6ddd2; border-radius: 12px;">
      <h2 style="color: #b44323; margin-top: 0;">${heading}</h2>
      <p>Hello ${safeName},</p>
      <p>${intro}</p>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0; background: #fcfaf7; border-radius: 8px;">
        <tr>
          <td style="padding: 8px 12px; font-weight: bold;">Booking ID</td>
          <td style="padding: 8px 12px; font-family: monospace; font-size: 16px;">${safeBookingId}</td>
        </tr>
        <tr>
          <td style="padding: 8px 12px; font-weight: bold;">Date &amp; Time</td>
          <td style="padding: 8px 12px;">${formattedDate}</td>
        </tr>
        <tr>
          <td style="padding: 8px 12px; font-weight: bold;">Guests</td>
          <td style="padding: 8px 12px;">${payload.partySize}</td>
        </tr>
        <tr>
          <td style="padding: 8px 12px; font-weight: bold;">Status</td>
          <td style="padding: 8px 12px; font-weight: bold;">${payload.status}</td>
        </tr>
      </table>
      ${
        safeReason
          ? `<p style="padding: 10px 12px; background: #fff5f5; border-left: 3px solid #c4312b;"><strong>Note:</strong> ${safeReason}</p>`
          : ""
      }
      <p style="font-size: 12px; color: #6b5e55; margin-top: 24px;">DineDesk Restaurant Platform</p>
    </div>
  `;

  try {
    await resendConfig.client.emails.send({
      from: resendConfig.from,
      to: payload.to,
      subject,
      html,
    });
    return { sent: true };
  } catch (error) {
    console.error("Resend reservation email failed:", error);
    return { sent: false };
  }
}
