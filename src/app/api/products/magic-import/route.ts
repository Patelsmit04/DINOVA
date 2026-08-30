import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { GoogleGenerativeAI } from "@google/generative-ai";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.shopId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured in the environment." },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const image = formData.get("image") as File | null;
    const text = formData.get("text") as string | null;

    if (!image && !text) {
      return NextResponse.json(
        { error: "Please provide either a menu image or menu text." },
        { status: 400 }
      );
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = `
      You are an expert restaurant menu parser. 
      Your job is to read the provided menu (which might be an image of a menu card, or pasted raw text) and extract all the food items.
      
      You must return ONLY a raw JSON object with this exact structure:
      {
        "categories": [
          { "name": "Starters" },
          { "name": "Main Course" }
        ],
        "items": [
          {
            "categoryName": "Starters",
            "name": "Tomato Soup",
            "description": "Rich and creamy tomato soup",
            "price": 120,
            "foodType": "VEG" // Must be exactly "VEG", "NON_VEG", or "NA"
          }
        ]
      }
      
      Rules:
      1. ONLY return the raw JSON object. Do not include markdown formatting like \`\`\`json.
      2. If you find a price like "$10" or "₹120", extract just the number (10 or 120). If price is not found, use 0.
      3. Try to intelligently guess the foodType (VEG or NON_VEG) based on the name/ingredients. If it's a drink or you can't tell, use "NA".
      4. Ensure every item's categoryName exactly matches one of the categories you provide in the categories list.
    `;

    const parts: any[] = [prompt];

    if (text) {
      parts.push(`Here is the raw menu text:\n\n${text}`);
    } else if (image) {
      const buffer = await image.arrayBuffer();
      const base64Data = Buffer.from(buffer).toString("base64");
      
      parts.push({
        inlineData: {
          data: base64Data,
          mimeType: image.type,
        },
      });
    }

    const result = await model.generateContent(parts);
    const responseText = result.response.text();
    
    // Clean up potential markdown formatting if the model still includes it
    const cleanedText = responseText.replace(/```json/g, "").replace(/```/g, "").trim();
    
    let parsedData;
    try {
      parsedData = JSON.parse(cleanedText);
    } catch (e) {
      console.error("Failed to parse AI response:", responseText);
      return NextResponse.json({ error: "Failed to parse the menu from the image. Please try a clearer image." }, { status: 500 });
    }

    // Now insert into database
    const { categories, items } = parsedData;
    let importedCount = 0;

    // 1. Ensure categories exist
    const categoryMap = new Map<string, string>(); // categoryName -> categoryId
    
    // Get existing categories
    const existingCats = await prisma.category.findMany({
      where: { shopId: session.shopId }
    });
    
    for (const ec of existingCats) {
      categoryMap.set(ec.name.toLowerCase(), ec.id);
    }
    
    // Create new categories if they don't exist
    if (categories && Array.isArray(categories)) {
      for (const cat of categories) {
        if (!cat.name) continue;
        
        const catNameLower = cat.name.toLowerCase();
        if (!categoryMap.has(catNameLower)) {
          const newCat = await prisma.category.create({
            data: {
              shopId: session.shopId,
              name: cat.name,
              sortOrder: 0
            }
          });
          categoryMap.set(catNameLower, newCat.id);
        }
      }
    }

    // 2. Create products
    if (items && Array.isArray(items)) {
      for (const item of items) {
        if (!item.name || !item.categoryName) continue;
        
        const catNameLower = item.categoryName.toLowerCase();
        const categoryId = categoryMap.get(catNameLower);
        
        if (!categoryId) continue; // Skip if category couldn't be resolved
        
        // Basic validation
        const price = typeof item.price === 'number' ? item.price : parseFloat(item.price) || 0;
        const foodType = ["VEG", "NON_VEG", "NA"].includes(item.foodType) ? item.foodType : "NA";
        
        await prisma.product.create({
          data: {
            shopId: session.shopId,
            categoryId: categoryId,
            name: item.name,
            description: item.description || null,
            price: price,
            foodType: foodType,
            isAvailable: true,
            isVisible: true,
            sortOrder: 0
          }
        });
        
        importedCount++;
      }
    }

    return NextResponse.json({ success: true, count: importedCount, message: `Successfully imported ${importedCount} items!` });

  } catch (error) {
    console.error("[MAGIC_IMPORT]", error);
    return NextResponse.json(
      { error: "An error occurred while importing the menu." },
      { status: 500 }
    );
  }
}
