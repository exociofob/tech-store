import { NextResponse, after } from "next/server";
import { applyLiqpayResult, decodeData, verifySignature } from "@/lib/liqpay";
import { sendOrderEmail } from "@/lib/orderEmails";

/** Сервер LiqPay сообщает сюда результат платежа (server_url). */
export async function POST(req: Request) {
  try {
    const form = await req.formData().catch(() => null);
    const data = form?.get("data");
    const signature = form?.get("signature");

    if (typeof data !== "string" || typeof signature !== "string" || !verifySignature(data, signature)) {
      return NextResponse.json({ message: "Invalid signature" }, { status: 400 });
    }

    const result = decodeData(data);
    if (!result) return NextResponse.json({ message: "Invalid data" }, { status: 400 });

    const justPaid = await applyLiqpayResult(result);
    if (justPaid && result.order_id) {
      const orderId = result.order_id;
      after(() => sendOrderEmail(orderId, "paid"));
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("LiqPay callback error:", error);
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}
