"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase/client";
import { checkAdminAccess } from "../../lib/adminAuth";

export default function AdminLayout({ children }) {
  const router = useRouter();

  useEffect(() => {
    const verifyAccess = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || !checkAdminAccess(user.email)) {
        router.replace("/");
      }
    };
    verifyAccess();
  }, [router]);

  return (
    <div>
      <header>
        <h1>Admin Dashboard</h1>
      </header>
      <main>{children}</main>
    </div>
  );
}
