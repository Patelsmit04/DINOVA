import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-muted/30 text-foreground py-12 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-4" />
          Back to Home
        </Link>

        <div className="bg-card border rounded-3xl p-4 sm:p-6 md:p-10 shadow-sm prose prose-sm sm:prose-base dark:prose-invert max-w-none">
          <h1 className="text-3xl font-bold tracking-tight mb-2">Privacy Policy</h1>
          <p className="text-muted-foreground mb-8 text-sm">Effective Date: July 20, 2026</p>

          <p>
            Welcome to <strong>Dinova</strong> (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;). We are committed to protecting your personal information and your right to privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our digital menu and restaurant management platform.
          </p>

          <h2 className="text-xl font-semibold mt-8 mb-4">1. Information We Collect</h2>
          <p>
            We collect information that you voluntarily provide to us when you register on the platform, express an interest in obtaining information about us or our products and services, or otherwise contact us.
          </p>
          <h3 className="text-lg font-medium mt-6 mb-2">A. Information from Restaurant Administrators</h3>
          <p>When you sign up as a restaurant administrator (Shop owner), we collect:</p>
          <ul className="list-disc pl-6 space-y-1 my-4">
            <li><strong>Account Details:</strong> Email address and a securely hashed password.</li>
            <li><strong>Business Information:</strong> Business name, contact numbers (including WhatsApp), physical address, GST number (if applicable), and banking/UPI details for payment processing.</li>
            <li><strong>Operational Data:</strong> Menu items, pricing, store settings, and operational preferences.</li>
          </ul>

          <h3 className="text-lg font-medium mt-6 mb-2">B. Information from End Customers</h3>
          <p>When a customer interacts with a restaurant&apos;s digital menu, we may collect:</p>
          <ul className="list-disc pl-6 space-y-1 my-4">
            <li><strong>Order Information:</strong> Name, phone number, table number, and delivery address (depending on the restaurant&apos;s specific settings).</li>
            <li><strong>Usage Data:</strong> Standard web analytics, IP addresses, browser types, and device information to ensure smooth functionality.</li>
          </ul>
          <p className="italic text-sm text-muted-foreground">
            Note: Restaurant administrators choose whether customer order data is saved to our database via their dashboard settings.
          </p>

          <h2 className="text-xl font-semibold mt-8 mb-4">2. How We Use Your Information</h2>
          <p>We use the information we collect or receive for the following purposes:</p>
          <ul className="list-disc pl-6 space-y-1 my-4">
            <li><strong>To Facilitate Account Creation and Logon Process:</strong> To manage your shop&apos;s digital menu and dashboard.</li>
            <li><strong>To Provide the Service:</strong> Allowing customers to browse your menu, place orders, and track order statuses.</li>
            <li><strong>To Process Payments:</strong> Facilitating the generation of bills and displaying your preferred UPI/Bank details to your customers.</li>
            <li><strong>To Send Administrative Information:</strong> Sending you product, service, and new feature information, as well as OTPs for password resets.</li>
            <li><strong>To Enforce Terms, Conditions, and Policies:</strong> For business purposes, legal reasons, and contractual obligations.</li>
          </ul>

          <h2 className="text-xl font-semibold mt-8 mb-4">3. How We Share Your Information</h2>
          <p>We only share information with your consent, to comply with laws, to provide you with services, to protect your rights, or to fulfill business obligations.</p>
          <ul className="list-disc pl-6 space-y-1 my-4">
            <li><strong>Third-Party Integrations:</strong> Orders sent via WhatsApp are processed through WhatsApp&apos;s native applications. We do not control WhatsApp&apos;s data practices.</li>
            <li><strong>Legal Obligations:</strong> We may disclose your information where we are legally required to do so in order to comply with applicable law, governmental requests, a judicial proceeding, court order, or legal process.</li>
          </ul>

          <h2 className="text-xl font-semibold mt-8 mb-4">4. Data Security</h2>
          <p>
            We use administrative, technical, and physical security measures to help protect your personal information (such as utilizing bcrypt for password hashing and secure token-based authentication). While we have taken reasonable steps to secure the personal information you provide to us, please be aware that despite our efforts, no security measures are perfect or impenetrable.
          </p>

          <h2 className="text-xl font-semibold mt-8 mb-4">5. Data Retention</h2>
          <p>
            We will only keep your personal information for as long as it is necessary for the purposes set out in this privacy policy, unless a longer retention period is required or permitted by law (such as tax, accounting, or other legal requirements).
          </p>

          <h2 className="text-xl font-semibold mt-8 mb-4">6. Your Privacy Rights</h2>
          <p>Depending on your location, you may have the right to:</p>
          <ul className="list-disc pl-6 space-y-1 my-4">
            <li>Request access and obtain a copy of your personal information.</li>
            <li>Request rectification or erasure of your account and shop data.</li>
            <li>Restrict the processing of your personal information.</li>
          </ul>
          <p>To exercise these rights, restaurant administrators can contact us directly or manage their data within the Admin Settings dashboard.</p>

          <h2 className="text-xl font-semibold mt-8 mb-4">7. Contact Us</h2>
          <p>
            If you have questions or comments about this policy, you may email us at:<br />
            <strong>supportdinova@gmail.com</strong>
          </p>
        </div>
      </div>
    </div>
  );
}
