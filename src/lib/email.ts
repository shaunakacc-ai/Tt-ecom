import { Resend } from "resend";

type SendEmailArgs = {
  to: string;
  subject: string;
  html: string;
};

let client: Resend | null = null;

function getClient(): Resend | null {
  if (client) return client;
  if (!process.env.RESEND_API_KEY) return null;
  client = new Resend(process.env.RESEND_API_KEY);
  return client;
}

export async function sendEmail({ to, subject, html }: SendEmailArgs) {
  const resend = getClient();

  if (!resend) {
    console.log(`[email:skipped, no RESEND_API_KEY] to=${to} subject="${subject}"`);
    return;
  }

  await resend.emails.send({
    from: process.env.EMAIL_FROM || "orders@example.com",
    to,
    subject,
    html,
  });
}

export function renderOrderReceiptEmail(order: {
  id: string;
  totalCents: number;
  currency: string;
  items: { title: string; priceCents: number }[];
}) {
  const rows = order.items
    .map(
      (item) =>
        `<tr><td style="padding:4px 0">${item.title}</td><td style="padding:4px 0;text-align:right">${(
          item.priceCents / 100
        ).toFixed(2)}</td></tr>`,
    )
    .join("");

  return `
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto">
      <h2>Thanks for your order!</h2>
      <p>Order reference: ${order.id}</p>
      <table style="width:100%;border-collapse:collapse">
        ${rows}
        <tr><td style="padding-top:8px;font-weight:bold">Total</td><td style="padding-top:8px;text-align:right;font-weight:bold">${order.currency.toUpperCase()} ${(
          order.totalCents / 100
        ).toFixed(2)}</td></tr>
      </table>
      <p>You can download your files any time from your account&apos;s order history.</p>
    </div>
  `;
}
