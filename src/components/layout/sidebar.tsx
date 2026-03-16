"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  FileText,
  CreditCard,
  Settings,
  User,
  Receipt,
  ScrollText,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types";

const trusteeNav = [
  { label: "Overview", href: "/overview", icon: LayoutDashboard },
  { label: "Units", href: "/units", icon: Building2 },
  { label: "Levies", href: "/levies", icon: Settings },
  { label: "Invoices", href: "/invoices", icon: FileText },
  { label: "Statements", href: "/statements", icon: ScrollText },
  { label: "Payments", href: "/payments", icon: CreditCard },
  { label: "Settings", href: "/settings", icon: Receipt },
];

const ownerNav = [
  { label: "My Account", href: "/my-account", icon: User },
];

export function Sidebar({ role }: { role: UserRole }) {
  const pathname = usePathname();
  const items = role === "trustee" ? trusteeNav : ownerNav;

  return (
    <aside className="hidden w-60 border-r bg-card md:block">
      <div className="flex h-14 items-center border-b px-4">
        <Link href="/" className="text-lg font-semibold">
          CommonGround
        </Link>
      </div>
      <nav className="space-y-1 p-2">
        {items.map((item) => {
          const Icon = item.icon;
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
