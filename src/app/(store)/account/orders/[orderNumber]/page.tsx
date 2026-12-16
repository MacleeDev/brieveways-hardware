import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { orderAccessToken } from "@/lib/orders";

// Account order detail reuses the order page, authorised by ownership.
export default async function AccountOrder({ params }: { params: Promise<{ orderNumber: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/account/login");
  const { orderNumber } = await params;
  const order = await prisma.order.findUnique({ where: { orderNumber } });
  if (!order || order.userId !== user.id) notFound();
  redirect(`/order/${order.orderNumber}?t=${orderAccessToken(order.orderNumber)}`);
}
