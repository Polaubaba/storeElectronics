import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminTabs } from "@/components/admin/AdminTabs";

export const metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/signin?callbackUrl=/admin");
  if (session.user.role !== "admin") {
    return (
      <div className="container-x py-24 text-center">
        <h1 className="h-section">Admins only.</h1>
        <p className="lead mt-3">
          Add <code className="font-pixel text-[14px]">{session.user.email}</code> to ADMIN_EMAILS to get access.
        </p>
        <Link href="/" className="btn-primary mt-8">
          Back to store
        </Link>
      </div>
    );
  }
  return (
    <div className="min-h-[80vh] bg-cloud">
      <div className="container-wide max-w-[1200px] px-5 pt-10 pb-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-accent">Store admin</p>
            <h1 className="mt-1 text-[32px] font-semibold tracking-tight">Dashboard</h1>
          </div>
          <AdminTabs />
        </div>
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}
