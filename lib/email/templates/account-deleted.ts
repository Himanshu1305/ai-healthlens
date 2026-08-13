import { baseTemplate } from "@/lib/email/base";
import { resolveName, escapeHtml } from "@/lib/email/util";

export interface AccountDeletedData {
  brand: string;
  name?: string | null;
  email?: string | null;
}

export function render(d: AccountDeletedData): { subject: string; html: string } {
  const name = escapeHtml(resolveName(d.name, d.email));
  const subject = `Your ${d.brand} account has been deleted`;
  // Short. Factual. No CTA, no unsubscribe link, no "we'll miss you".
  const body = `
    <p>Hi ${name},</p>
    <p>Your account and all associated data have been permanently deleted. You will not receive any further emails from us.</p>
  `;
  return {
    subject,
    html: baseTemplate({
      preheader: subject,
      bodyHtml: body,
      brandName: d.brand,
      appUrl: "",
      showUnsubscribe: false,
    }),
  };
}
