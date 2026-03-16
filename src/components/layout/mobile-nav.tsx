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
import { useScheme } from "@/hooks/use-scheme";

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

export function MobileNav() {
  const pathname = usePathname();
  const { profile } = useScheme();
  const items = profile.role === "trustee" ? trusteeNav : ownerNav;

  return (
    <div>
      <div className="flex h-14 items-center border-b px-4">
        <span className="text-lg font-semibold">CommonGround</span>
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
    </div>
  );
}
