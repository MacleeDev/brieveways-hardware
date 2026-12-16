import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Sidebar } from "@/components/admin/Sidebar";

export const dynamic = "force-dynamic";
export const metadata = { title: { default: "Admin", template: "%s · Admin | BRIEVEWAYS" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdmin(); // full DB-verified check, not just the middleware JWT check
  if (!admin) redirect("/admin/login");
  const [pendingOrders, lowStock, messages] = await Promise.all([
    prisma.order.count({ where: { status: { in: ["PENDING", "AWAITING_PAYMENT", "PAYMENT_CONFIRMED"] } } }),
    prisma.product.count({ where: { isActive: true, stock: { lte: prisma.product.fields.lowStockThreshold } } }),
    prisma.contactMessage.count({ where: { handled: false } }),
  ]);
  return (
    <div className="min-h-screen bg-sand">
      <Sidebar name={admin.name} counts={{ pendingOrders, lowStock, messages }} />
      <div className="lg:pl-64">
        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
