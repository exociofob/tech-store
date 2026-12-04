import { redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatUaPhone } from "@/lib/phone";
import { liqpayEnabled } from "@/lib/liqpay";
import CheckoutForm from "./CheckoutForm";

export const metadata = { title: "Оформлення замовлення — TechStore" };

export default async function CheckoutPage() {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) redirect("/login?callbackUrl=/checkout");

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, phone: true },
  });
  if (!user) redirect("/login?callbackUrl=/checkout");

  return (
    <CheckoutForm
      defaultName={user.name}
      defaultPhone={user.phone ? formatUaPhone(user.phone) : ""}
      onlinePayment={liqpayEnabled()}
    />
  );
}
