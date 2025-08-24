"use client";

import { useEffect, useState } from "react";
import { supabase } from "../app/lib/supabase/client";
import { checkAdminAccess } from "../app/lib/supabase/adminauth";

export default function AdminPage() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
  const fetchUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    console.log("Logged-in user:", user?.email);
    console.log("Admin env email:", process.env.NEXT_PUBLIC_ADMIN_EMAIL);
    if (!user || !checkAdminAccess(user.email)) {
      setUser(null);
    } else {
      setUser(user);
    }
    setLoading(false);
  };
  fetchUser();
}, []);


  if (loading) {
    return <p>Loading admin data...</p>;
  }

  if (!user) {
    return <p>Access denied. You do not have admin permissions.</p>;
  }

  return (
    <div>
      <h2>Welcome Admin: {user.email}</h2>
      <p>Here you can manage the system and view admin controls.</p>
    </div>
  );
}
