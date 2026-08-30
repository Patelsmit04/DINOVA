import Link from "next/link";
import { ArrowLeft, FileText, Shield, AlertTriangle, CreditCard, Scale, CheckCircle2 } from "lucide-react";

export default function TermsAndConditionsPage() {
  return (
    <div className="min-h-screen bg-muted/30 text-foreground py-12 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-4" />
            Back to Home
          </Link>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <Link href="/terms" className="text-primary underline underline-offset-4">
              Terms & Conditions
            </Link>
            <Link href="/privacy" className="text-muted-foreground hover:text-foreground transition-colors">
              Privacy Policy
            </Link>
          </div>
        </div>

        <div className="bg-card border rounded-3xl p-4 sm:p-6 md:p-10 shadow-sm prose prose-sm sm:prose-base dark:prose-invert max-w-none">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2.5 rounded-2xl bg-primary/10 border border-primary/20 text-primary">
              <FileText className="size-6" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight m-0">Terms & Conditions</h1>
              <p className="text-muted-foreground text-xs m-0 mt-1">Last Updated: August 2, 2026</p>
            </div>
          </div>

          <hr className="my-6 border-border/60" />

          <p>
            Welcome to <strong>DINOVA</strong> (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;). These Terms and Conditions (&quot;Terms&quot;) govern your access to and use of the DINOVA website, digital menu platform, ordering dashboard, QR code generator, customer OTP verification, and related software services (collectively, the &quot;Service&quot;).
          </p>

          <h2 className="text-xl font-semibold mt-8 mb-4">1. Acceptance of Terms</h2>
          <p>
            By creating an account, setting up a digital restaurant menu, or accessing any part of DINOVA, you agree to comply with and be bound by these Terms and our <Link href="/privacy">Privacy Policy</Link>. If you do not agree to these Terms, you may not use our Service.
          </p>

          <h2 className="text-xl font-semibold mt-8 mb-4">2. Account Registration & Security</h2>
          <ul className="list-disc pl-6 space-y-2 my-4">
            <li><strong>Account Eligibility:</strong> You must be at least 18 years of age and authorized to act on behalf of your business entity to register a shop on DINOVA.</li>
            <li><strong>Credential Security:</strong> You are responsible for keeping your login credentials and password confidential. You must notify us immediately of any unauthorized access to your account.</li>
            <li><strong>Account Information:</strong> You agree to provide accurate, truthful, and up-to-date information (business name, WhatsApp number, email, and UPI/bank details).</li>
          </ul>

          <h2 className="text-xl font-semibold mt-8 mb-4">3. Platform Role & Disclaimer of Restaurant Transactions</h2>
          <ul className="list-disc pl-6 space-y-2 my-4">
            <li><strong>SaaS Technology Provider:</strong> DINOVA operates solely as a software-as-a-service (SaaS) provider enabling restaurants to host digital menus and receive customer orders. DINOVA is <strong>not a party</strong> to any transaction between restaurants and their customers.</li>
            <li><strong>Food Quality & Order Fulfillment:</strong> The restaurant owner is strictly responsible for food quality, preparation, allergy warnings, pricing accuracy, stock availability, and timely order delivery.</li>
            <li><strong>Customer Disputes & Refunds:</strong> Any order cancellations, refunds, payment disputes, or customer complaints must be resolved directly between the customer and the restaurant.</li>
          </ul>

          <h2 className="text-xl font-semibold mt-8 mb-4">4. WhatsApp & Third-Party Messaging Services</h2>
          <p>
            Orders dispatched via WhatsApp rely on WhatsApp&apos;s native software applications and Meta Cloud APIs. DINOVA has no control over third-party network outages, message delivery delays, or policy changes enacted by WhatsApp.
          </p>

          <h2 className="text-xl font-semibold mt-8 mb-4">5. Customer Email OTP Verification</h2>
          <p>
            DINOVA provides an optional/required 6-digit Email OTP verification system during customer checkout. This system is designed solely to confirm customer email validity, prevent spam/fake orders, and enhance transaction security for restaurants.
          </p>

          <h2 className="text-xl font-semibold mt-8 mb-4">6. Subscriptions, Fees & Table Limits</h2>
          <ul className="list-disc pl-6 space-y-2 my-4">
            <li><strong>Subscription Tiers:</strong> Access to advanced features, live table ordering, and QR code generation is governed by your active subscription plan (Free, Starter, Pro, Enterprise).</li>
            <li><strong>Table Cap Enforcement:</strong> Table count configuration is strictly limited by your current plan tier. Generating QR codes beyond your plan allowance requires an upgrade.</li>
            <li><strong>No Refund Policy:</strong> Subscription fees paid to DINOVA are non-refundable once activated, unless required by mandatory local consumer protection laws.</li>
          </ul>

          <h2 className="text-xl font-semibold mt-8 mb-4">7. Acceptable Use & Content Guidelines</h2>
          <p>When operating a digital shop on DINOVA, you agree <strong>NOT</strong> to:</p>
          <ul className="list-disc pl-6 space-y-2 my-4">
            <li>List illegal, prohibited, counterfeit, or harmful goods or services.</li>
            <li>Upload fraudulent menu pricing, misrepresent your business identity, or infringe on third-party trademarks.</li>
            <li>Attempt to hack, reverse-engineer, scan vulnerability, or compromise the integrity of DINOVA servers or databases.</li>
          </ul>

          <h2 className="text-xl font-semibold mt-8 mb-4">8. Intellectual Property</h2>
          <p>
            All platform code, user interface designs, logo assets, software features, and database structures belong exclusively to DINOVA. Restaurant owners retain ownership over their custom business logos, food photos, and menu item descriptions.
          </p>

          <h2 className="text-xl font-semibold mt-8 mb-4">9. Account Termination & Suspension</h2>
          <p>
            DINOVA reserves the right to suspend, lock, or terminate any account or digital shop immediately without prior notice if we detect fraudulent conduct, abusive activity, non-payment, or a breach of these Terms.
          </p>

          <h2 className="text-xl font-semibold mt-8 mb-4">10. Limitation of Liability</h2>
          <p>
            To the fullest extent permitted by applicable law, DINOVA shall not be liable for any indirect, special, incidental, or consequential damages, including loss of profits, revenue, customer data, or business interruption arising from the use of or inability to use our platform.
          </p>

          <h2 className="text-xl font-semibold mt-8 mb-4">11. Governing Law & Dispute Resolution</h2>
          <p>
            These Terms shall be governed by and construed in accordance with the laws of India, without regard to its conflict of law provisions. Any disputes shall be subject to the exclusive jurisdiction of the courts located in Gujarat, India.
          </p>

          <h2 className="text-xl font-semibold mt-8 mb-4">12. Contact Information</h2>
          <p>
            For questions, legal notices, or feedback regarding these Terms & Conditions, please contact us at:
          </p>
          <div className="bg-muted/50 rounded-2xl p-4 border border-border/60 mt-4 font-mono text-sm space-y-1">
            <p className="m-0"><strong>Email:</strong> supportdinova@gmail.com</p>
            <p className="m-0"><strong>Platform:</strong> DINOVA Digital Menu & Restaurant Suite</p>
          </div>
        </div>
      </div>
    </div>
  );
}
