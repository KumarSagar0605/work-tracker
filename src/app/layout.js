'use client';
import './globals.css';
import { SessionContextProvider } from '@supabase/auth-helpers-react';
import { supabase } from './lib/supabase/client';
import { AuthProvider } from '@/context/AuthContext';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
        <SessionContextProvider supabaseClient={supabase}>
          {children}
        </SessionContextProvider>
        </AuthProvider>
      </body>
    </html>
  );
}