import { auth0 } from "@/lib/auth0";

/**
 * Whether the signed-in user may send transfers: their email must be verified
 * and listed in TRANSFER_ALLOWED_EMAILS (comma separated). Nobody can send
 * while the list is empty.
 */
export async function canSendTransfers(): Promise<boolean> {
  const user = (await auth0.getSession())?.user;
  // Auth0 lets people sign up with an address they don't own until it's verified.
  if (!user?.email || user.email_verified !== true) return false;

  const allowed = (process.env.TRANSFER_ALLOWED_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(user.email.toLowerCase());
}
