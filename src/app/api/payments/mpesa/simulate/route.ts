import { z } from "zod";
import { prisma } from "@/lib/db";
import { handler, HttpError, json, limit, parseBody } from "@/lib/api";
import { canAccessOrder } from "@/lib/order-access";
import { paymentMode, processMpesaCallback } from "@/lib/payments";

const schema = z.object({ paymentId: z.string().max(40), outcome: z.enum(["success", "cancelled", "insufficient"]), t: z.string().max(64).optional() });

/**
 * SANDBOX ONLY. Builds a Daraja-format callback for a DEMO payment and runs it through the same
 * processing code as real callbacks. Refused whenever live payments are configured.
 */
export const POST = handler(async (req: Request) => {
  limit(req, "mpesa-sim", 20, 10 * 60_000);
  if (paymentMode("MPESA") !== "demo") throw new HttpError(403, "Simulation is disabled in live mode.");
  const body = await parseBody(req, schema);
  const payment = await prisma.payment.findUnique({ where: { id: body.paymentId }, include: { order: true } });
  if (!payment || !payment.isDemo || !(await canAccessOrder(payment.order, body.t))) throw new HttpError(404, "Demo payment not found.");

  const codes = { success: [0, "The service request is processed successfully."], cancelled: [1032, "Request cancelled by user"], insufficient: [1, "The balance is insufficient for the transaction"] } as const;
  const [code, desc] = codes[body.outcome];
  const callback = {
    Body: {
      stkCallback: {
        MerchantRequestID: payment.merchantRequestId,
        CheckoutRequestID: payment.checkoutRequestId,
        ResultCode: code,
        ResultDesc: desc,
        ...(code === 0
          ? {
              CallbackMetadata: {
                Item: [
                  { Name: "Amount", Value: payment.amount },
                  { Name: "MpesaReceiptNumber", Value: `DEMO${Math.random().toString(36).slice(2, 8).toUpperCase()}` },
                  { Name: "TransactionDate", Value: Number(new Date().toISOString().replace(/\D/g, "").slice(0, 14)) },
                  { Name: "PhoneNumber", Value: Number(payment.phone) },
                ],
              },
            }
          : {}),
      },
    },
  };
  const status = await processMpesaCallback(callback, { simulated: true });
  return json({ status });
});
