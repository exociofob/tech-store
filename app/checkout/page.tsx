import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatUaPhone } from "@/lib/phone";
import { liqpayEnabled } from "@/lib/liqpay";
import { listAddresses } from "@/lib/addresses";
import CheckoutForm from "./CheckoutForm";

export const metadata = { title: "Оформлення замовлення — TechStore" };

/** Оформление доступно и гостю: имя и телефон тогда вводятся вручную. */
export default async function CheckoutPage() {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;

  const user = userId
    ? await prisma.user.findUnique({ where: { id: userId }, select: { name: true, phone: true } })
    : null;
  const addresses = user && userId ? await listAddresses(userId) : [];

  return (
    <CheckoutForm
      isGuest={!user}
      defaultName={user?.name ?? ""}
      defaultPhone={user?.phone ? formatUaPhone(user.phone) : ""}
      onlinePayment={liqpayEnabled()}
      savedAddresses={addresses}
    />
  );
}
