import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { SchemeProvider } from "@/components/layout/scheme-provider";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) {
    redirect("/login");
  }

  const { data: scheme } = await supabase
    .from("schemes")
    .select("*")
    .eq("id", profile.scheme_id)
    .single();

  if (!scheme) {
    redirect("/login");
  }

  const ctx = {
    scheme: { id: scheme.id, name: scheme.name },
    profile: {
      id: profile.id,
      full_name: profile.full_name,
      email: profile.email,
      role: profile.role as "trustee" | "owner",
      unit_id: profile.unit_id,
    },
  };

  return (
    <SchemeProvider value={ctx}>
      <div className="flex h-screen">
        <Sidebar role={ctx.profile.role} />
        <div className="flex flex-1 flex-col overflow-hidden">
          <Topbar schemeName={ctx.scheme.name} userName={ctx.profile.full_name} />
          <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
        </div>
      </div>
    </SchemeProvider>
  );
}
