// lib/adminAuth.js

const ADMIN_EMAILS = [process.env.NEXT_PUBLIC_ADMIN_EMAIL];

export function checkAdminAccess(email) {
  return ADMIN_EMAILS.includes(email);
}
