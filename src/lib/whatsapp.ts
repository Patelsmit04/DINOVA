export async function sendWhatsAppMessage(toNumber: string, messageText: string): Promise<boolean> {
  const provider = process.env.WHATSAPP_PROVIDER || "MOCK";
  
  // Format phone number to clean up any spaces or non-digit chars
  let cleanNumber = toNumber.replace(/\D/g, "");
  if (!cleanNumber) {
    console.warn("[WhatsApp Mock] No valid phone number provided.");
    return false;
  }

  // Prepend default Indian country code '91' if a 10-digit national number was supplied
  if (cleanNumber.length === 10) {
    cleanNumber = `91${cleanNumber}`;
  }

  if (provider === "TWILIO") {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_FROM_NUMBER;

    if (!accountSid || !authToken || !fromNumber) {
      console.error("[WhatsApp Twilio] Missing credentials. Fallback to logging.");
      console.log(`[WhatsApp Mock to ${cleanNumber}]:\n${messageText}`);
      return false;
    }

    try {
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
        method: "POST",
        headers: {
          "Authorization": "Basic " + Buffer.from(accountSid + ":" + authToken).toString("base64"),
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          From: `whatsapp:${fromNumber}`,
          To: `whatsapp:${cleanNumber}`,
          Body: messageText,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        console.error("[WhatsApp Twilio Error]:", errText);
        return false;
      }
      return true;
    } catch (e) {
      console.error("[WhatsApp Twilio Exception]:", e);
      return false;
    }
  }

  if (provider === "META") {
    const accessToken = process.env.META_WA_ACCESS_TOKEN;
    const phoneNumberId = process.env.META_WA_PHONE_NUMBER_ID;

    if (!accessToken || !phoneNumberId) {
      console.error("[WhatsApp Meta] Missing credentials. Fallback to logging.");
      console.log(`[WhatsApp Mock to ${cleanNumber}]:\n${messageText}`);
      return false;
    }

    try {
      const res = await fetch(`https://graph.facebook.com/v17.0/${phoneNumberId}/messages`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: cleanNumber,
          type: "text",
          text: { body: messageText },
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        console.error("[WhatsApp Meta Error]:", JSON.stringify(errJson));
        return false;
      }
      return true;
    } catch (e) {
      console.error("[WhatsApp Meta Exception]:", e);
      return false;
    }
  }

  // Default: MOCK mode
  console.log(`\n--- 📱 AUTOMATED WHATSAPP MESSAGE SENT TO ${cleanNumber} ---`);
  console.log(messageText);
  console.log("----------------------------------------------------------\n");
  return true;
}
