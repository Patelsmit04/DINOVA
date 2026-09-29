import PDFDocument from "pdfkit";
import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";
import { existsSync } from "fs";
import { join } from "path";
import { consolidateOrders } from "@/lib/billing-calc";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    
    // Find bill and related orders
    const bill = await prisma.bill.findUnique({
      where: { token },
      include: {
        orders: true,
        shop: {
          include: { taxes: true }
        },
      },
    });

    if (!bill) {
      return new NextResponse("Bill not found", { status: 404 });
    }

    // Create a PDF Document
    const doc = new PDFDocument({ margin: 50 });

    // Collect the PDF data in a buffer
    const chunks: Buffer[] = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    
    // Design the PDF
    // Top Logo
    if (bill.shop.logoUrl) {
      try {
        if (bill.shop.logoUrl.startsWith("data:")) {
          const base64Data = bill.shop.logoUrl.split(",")[1];
          if (base64Data) {
            const logoBuffer = Buffer.from(base64Data, "base64");
            doc.image(logoBuffer, (595 - 60) / 2, 40, { width: 60 });
            doc.y = 110;
          }
        } else if (bill.shop.logoUrl.startsWith("/uploads/")) {
          const logoPath = join(process.cwd(), "public", bill.shop.logoUrl);
          if (existsSync(logoPath)) {
            doc.image(logoPath, (595 - 60) / 2, 40, { width: 60 });
            doc.y = 110;
          }
        } else if (bill.shop.logoUrl.startsWith("http://") || bill.shop.logoUrl.startsWith("https://")) {
          if (isSafePublicImageUrl(bill.shop.logoUrl)) {
            const res = await fetch(bill.shop.logoUrl, { signal: AbortSignal.timeout(3000) });
            const contentType = res.headers.get("content-type") || "";
            if (res.ok && contentType.startsWith("image/")) {
              const logoBuffer = Buffer.from(await res.arrayBuffer());
              doc.image(logoBuffer, (595 - 60) / 2, 40, { width: 60 });
              doc.y = 110;
            }
          }
        }
      } catch (e) {
        console.error("Error drawing logo in PDF:", e);
      }
    }

    // Title / Shop details
    doc.fontSize(16).text(bill.shop.businessName, { align: "center" });
    doc.fontSize(9);
    if (bill.shop.address) {
      doc.text(bill.shop.address, { align: "center" });
    }
    if (bill.shop.gstNumber) {
      doc.text(`GSTIN: ${bill.shop.gstNumber}`, { align: "center" });
    }
    doc.moveDown(1.5);

    // Divider
    doc.moveTo(50, doc.y).lineTo(550, doc.y).strokeColor("#e4e4e7").lineWidth(1).stroke();
    doc.y += 10;

    // Invoice info
    doc.fontSize(10).text(`Invoice Number: ${bill.billNumber}`, 50, doc.y);
    doc.text(`Date: ${new Date(bill.createdAt).toLocaleDateString("en-IN")} ${new Date(bill.createdAt).toLocaleTimeString("en-IN")}`, 50, doc.y + 15);
    if (bill.tableNumber) {
      doc.text(`Table: ${bill.tableNumber}`, 50, doc.y + 30);
    }
    doc.text(`Payment Status: ${bill.paymentStatus}`, 50, doc.y + 45);
    doc.y += 65;

    const discount = bill.discountValue && bill.discountType ? {
      type: bill.discountType as "PERCENTAGE" | "FLAT",
      value: bill.discountValue,
      note: bill.discountNote,
    } : null;

    // Consolidate items & calculate taxes via shared engine
    const consolidated = consolidateOrders(bill.orders, bill.shop.taxes, discount);

    // Table Headers
    const itemY = doc.y;
    doc.fontSize(10).text("Item", 50, itemY);
    doc.text("Qty", 300, itemY, { width: 40, align: "right" });
    doc.text("Price", 360, itemY, { width: 80, align: "right" });
    doc.text("Total", 460, itemY, { width: 80, align: "right" });
    
    doc.moveTo(50, itemY + 15).lineTo(550, itemY + 15).strokeColor("#e4e4e7").stroke();
    doc.y = itemY + 20;

    // Items
    consolidated.items.forEach((item) => {
      const currentY = doc.y;
      doc.text(item.name, 50, currentY, { width: 240 });
      doc.text(String(item.quantity), 300, currentY, { width: 40, align: "right" });
      doc.text(`INR ${item.price.toFixed(2)}`, 360, currentY, { width: 80, align: "right" });
      doc.text(`INR ${(item.quantity * item.price).toFixed(2)}`, 460, currentY, { width: 80, align: "right" });
      doc.y = currentY + 15;
    });

    doc.moveTo(50, doc.y + 5).lineTo(550, doc.y + 5).strokeColor("#e4e4e7").stroke();
    doc.y += 15;

    // Totals
    doc.text("Subtotal:", 300, doc.y, { width: 140, align: "right" });
    doc.text(`INR ${consolidated.subtotal.toFixed(2)}`, 460, doc.y, { width: 80, align: "right" });
    doc.y += 15;

    if (consolidated.discountAmount > 0) {
      const discountLabel = consolidated.discountType === "PERCENTAGE"
        ? `Discount (${consolidated.discountValue}%):`
        : "Discount:";
      doc.text(discountLabel, 300, doc.y, { width: 140, align: "right" });
      doc.text(`- INR ${consolidated.discountAmount.toFixed(2)}`, 460, doc.y, { width: 80, align: "right" });
      doc.y += 15;
    }

    consolidated.taxBreakdown.forEach((tax) => {
      doc.text(`${tax.name} (${tax.rate}):`, 300, doc.y, { width: 140, align: "right" });
      doc.text(`INR ${tax.amount.toFixed(2)}`, 460, doc.y, { width: 80, align: "right" });
      doc.y += 15;
    });

    doc.fontSize(12).text("Grand Total:", 300, doc.y, { width: 140, align: "right" });
    doc.text(`INR ${consolidated.grandTotal.toFixed(2)}`, 460, doc.y, { width: 80, align: "right" });
    doc.y += 25;

    // UPI payment info
    if (bill.shop.upiId) {
      doc.fontSize(10).text("Payment details:", 50, doc.y);
      doc.text(`UPI ID: ${bill.shop.upiId}`, 50, doc.y + 15);
    }

    // Return the buffer
    return await new Promise<NextResponse>((resolve, reject) => {
      doc.on("end", () => {
        const pdfBuffer = Buffer.concat(chunks);
        resolve(
          new NextResponse(pdfBuffer, {
            headers: {
              "Content-Type": "application/pdf",
              "Content-Disposition": `inline; filename="bill-${bill.billNumber}.pdf"`,
            },
          })
        );
      });
      doc.on("error", (err) => reject(err));

      // Finalize
      doc.end();
    });
  } catch (error) {
    console.error("PDF generation error:", error);
    return new NextResponse("Failed to generate PDF invoice", { status: 500 });
  }
}

function isSafePublicImageUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    // Block loopback, localhost, and link-local cloud metadata
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host === "169.254.169.254" ||
      host.endsWith(".local") ||
      host.endsWith(".internal")
    ) {
      return false;
    }
    // Block private RFC-1918 subnets
    if (
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}
