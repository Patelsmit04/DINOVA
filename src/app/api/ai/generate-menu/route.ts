import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { GoogleGenerativeAI } from "@google/generative-ai";

interface GeneratedProduct {
  name: string;
  description: string;
  price: number;
  foodType: "VEG" | "NON_VEG" | "NA";
  imageUrl: string;
}

interface GeneratedCategory {
  name: string;
  products: GeneratedProduct[];
}

const PRESET_DATA: Record<string, GeneratedCategory[]> = {
  italian: [
    {
      name: "Antipasti & Starters",
      products: [
        {
          name: "Truffle & Wild Mushroom Arancini",
          description: "Golden crispy risotto spheres filled with forest mushrooms, melted fontina cheese & black truffle aioli.",
          price: 490,
          foodType: "VEG",
          imageUrl: "https://images.unsplash.com/photo-1541529086526-db283c563270?auto=format&fit=crop&w=600&q=80",
        },
        {
          name: "Heritage Tomato & Burrata Caprese",
          description: "Creamy Artisanal Burrata, heirloom tomatoes, fresh basil pesto & 12-year aged balsamic drizzle.",
          price: 580,
          foodType: "VEG",
          imageUrl: "https://images.unsplash.com/photo-1608897013039-887f21d8c804?auto=format&fit=crop&w=600&q=80",
        },
      ],
    },
    {
      name: "Handcrafted Pasta & Risotto",
      products: [
        {
          name: "Slow-Cooked Tuscan Ragù Pappardelle",
          description: "Wide ribbon pasta tossed in 8-hour braised tender lamb ragù with rosemary & aged Parmigiano Reggiano.",
          price: 720,
          foodType: "NON_VEG",
          imageUrl: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=600&q=80",
        },
        {
          name: "Saffron & Wild Prawn Risotto",
          description: "Creamy Carnaroli rice infused with Iranian saffron, grilled jumbo prawns, sweet peas & lemon zest.",
          price: 850,
          foodType: "NON_VEG",
          imageUrl: "https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?auto=format&fit=crop&w=600&q=80",
        },
      ],
    },
    {
      name: "Wood-Fired Artisanal Pizza",
      products: [
        {
          name: "Prosciutto Di Parma & Arugula",
          description: "San Marzano tomato sauce, fresh fior di latte mozzarella, 24-month aged prosciutto & peppery arugula.",
          price: 790,
          foodType: "NON_VEG",
          imageUrl: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=80",
        },
        {
          name: "Quattro Formaggi & Honey Drizzle",
          description: "White sourdough pizza with Mozzarella, Gorgonzola, Scamorza, Parmigiano & hot chili honey.",
          price: 680,
          foodType: "VEG",
          imageUrl: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=600&q=80",
        },
      ],
    },
    {
      name: "Dolci & Beverages",
      products: [
        {
          name: "Classic Venetian Tiramisu",
          description: "Layers of espresso-soaked savoiardi, mascarpone cream & Valrhona cocoa dust.",
          price: 390,
          foodType: "VEG",
          imageUrl: "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=600&q=80",
        },
        {
          name: "Sparkling Blood Orange Granita",
          description: "Refreshing Sicilian blood orange granita topped with fresh mint sprig.",
          price: 240,
          foodType: "VEG",
          imageUrl: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=600&q=80",
        },
      ],
    },
  ],
  indian: [
    {
      name: "Royal Appetizers & Kebabs",
      products: [
        {
          name: "Smoked Butter Chicken Tikka",
          description: "Succulent chicken thigh marinated in Hung curd & Kashmiri chili, charred over hot charcoal coals.",
          price: 490,
          foodType: "NON_VEG",
          imageUrl: "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=600&q=80",
        },
        {
          name: "Dahi Ke Sholey & Mint Chutney",
          description: "Crispy fried bread rolls stuffed with hung curd, bell peppers, fresh cilantro & roasted cumin.",
          price: 380,
          foodType: "VEG",
          imageUrl: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80",
        },
      ],
    },
    {
      name: "Signature Mains & Curries",
      products: [
        {
          name: "Old Delhi Velvet Butter Chicken",
          description: "Tender tandoori chicken simmered in a silky tomato, cashew cream & fenugreek gravy.",
          price: 640,
          foodType: "NON_VEG",
          imageUrl: "https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?auto=format&fit=crop&w=600&q=80",
        },
        {
          name: "Paneer Lababdar & Garlic Naan",
          description: "Cottage cheese cubes tossed in rich onion-tomato gravy with chopped coriander & green chili.",
          price: 520,
          foodType: "VEG",
          imageUrl: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=600&q=80",
        },
      ],
    },
    {
      name: "Biryani & Breads",
      products: [
        {
          name: "Awadhi Dum Gosht Biryani",
          description: "Fragrant long-grain Basmati rice slow-cooked in a sealed clay pot with spiced tender mutton.",
          price: 750,
          foodType: "NON_VEG",
          imageUrl: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80",
        },
        {
          name: "Truffle Garlic Butter Naan",
          description: "Tandoori leavened flatbread brushed with black truffle butter & toasted garlic flakes.",
          price: 180,
          foodType: "VEG",
          imageUrl: "https://images.unsplash.com/photo-1626074353765-517a681e40be?auto=format&fit=crop&w=600&q=80",
        },
      ],
    },
  ],
  cafe: [
    {
      name: "Artisanal Coffee & Brews",
      products: [
        {
          name: "Iced Spanish Cortado",
          description: "Double shot of single-origin Arabica espresso shaken with sweet condensed milk & whole milk over ice.",
          price: 280,
          foodType: "VEG",
          imageUrl: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=600&q=80",
        },
        {
          name: "Salted Caramel Cold Brew",
          description: "18-hour slow steep cold brew layered with house-made salted caramel syrup & velvety cold foam.",
          price: 320,
          foodType: "VEG",
          imageUrl: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=600&q=80",
        },
      ],
    },
    {
      name: "Brunch & Sandwiches",
      products: [
        {
          name: "Avocado & Poached Egg Sourdough",
          description: "Smashed Haas avocado, poached free-range egg, feta cheese, radish & chili flakes on toasted sourdough.",
          price: 460,
          foodType: "VEG",
          imageUrl: "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=600&q=80",
        },
        {
          name: "Smoked Turkey & Swiss Croissant",
          description: "Flaky butter croissant layered with oven-roasted turkey breast, melted Swiss cheese & honey mustard.",
          price: 520,
          foodType: "NON_VEG",
          imageUrl: "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=600&q=80",
        },
      ],
    },
    {
      name: "Bakery & Desserts",
      products: [
        {
          name: "Valrhona Dark Chocolate Tart",
          description: "70% Dark chocolate ganache tart dusted with sea salt crystals & served with fresh raspberries.",
          price: 380,
          foodType: "VEG",
          imageUrl: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=600&q=80",
        },
      ],
    },
  ],
  burgers: [
    {
      name: "Smash Burgers",
      products: [
        {
          name: "Double Bacon Truffle Smash",
          description: "Two 100% Angus beef smashed patties, crispy applewood bacon, melted cheddar & truffle mayo on brioche.",
          price: 590,
          foodType: "NON_VEG",
          imageUrl: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80",
        },
        {
          name: "Crispy Fiery Buffalo Chicken",
          description: "Buttermilk fried chicken breast drenched in spicy buffalo sauce, house slaw & dill pickles.",
          price: 490,
          foodType: "NON_VEG",
          imageUrl: "https://images.unsplash.com/photo-1625813506062-0aeb1d7a094b?auto=format&fit=crop&w=600&q=80",
        },
        {
          name: "Portobello & Black Bean Burger",
          description: "Grilled Portobello mushroom, spiced black bean patty, vegan cheese, avocado & chipotle sauce.",
          price: 450,
          foodType: "VEG",
          imageUrl: "https://images.unsplash.com/photo-1520072959219-c595dc870360?auto=format&fit=crop&w=600&q=80",
        },
      ],
    },
    {
      name: "Sides & Shakes",
      products: [
        {
          name: "Loaded Parmesan Truffle Fries",
          description: "Hand-cut potato fries tossed in white truffle oil, shaved parmesan & fresh parsley.",
          price: 290,
          foodType: "VEG",
          imageUrl: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=600&q=80",
        },
        {
          name: "Nutella Pretzel Monster Shake",
          description: "Rich Nutella milkshake topped with whipped cream, crushed pretzels & chocolate drizzle.",
          price: 340,
          foodType: "VEG",
          imageUrl: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=600&q=80",
        },
      ],
    },
  ],
};

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { type, preset, prompt, rawText } = body;

    // 1. Preset option
    if (type === "preset" && preset && PRESET_DATA[preset]) {
      return NextResponse.json({ categories: PRESET_DATA[preset] });
    }

    // 2. Gemini AI generation option
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && (prompt || rawText)) {
      try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        const promptText = `
You are an expert restaurant menu designer. Return ONLY a valid JSON object matching this TypeScript format (no markdown, no backticks, just JSON):
{
  "categories": [
    {
      "name": "Category Name",
      "products": [
        {
          "name": "Dish Name",
          "description": "Appetizing 1-2 sentence description",
          "price": 350,
          "foodType": "VEG" | "NON_VEG" | "NA",
          "imageUrl": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80"
        }
      ]
    }
  ]
}

Create 3-4 categories with 2-3 realistic menu items each for this request:
"${prompt || rawText}"
`;

        const result = await model.generateContent(promptText);
        const text = result.response.text();
        const cleanedText = text.replace(/```json/g, "").replace(/```/g, "").trim();
        const parsed = JSON.parse(cleanedText);
        
        if (parsed.categories && Array.isArray(parsed.categories)) {
          return NextResponse.json(parsed);
        }
      } catch (err) {
        console.error("Gemini API Error:", err);
      }
    }

    // 3. Fallback Smart Generator if no Gemini key or error
    if (prompt || rawText) {
      const query = (prompt || rawText).toLowerCase();
      let matchPreset = "italian";
      if (query.includes("indian") || query.includes("curry") || query.includes("biryani") || query.includes("kebab")) {
        matchPreset = "indian";
      } else if (query.includes("cafe") || query.includes("coffee") || query.includes("breakfast") || query.includes("bakery")) {
        matchPreset = "cafe";
      } else if (query.includes("burger") || query.includes("fast food") || query.includes("fries") || query.includes("shake")) {
        matchPreset = "burgers";
      }

      return NextResponse.json({ categories: PRESET_DATA[matchPreset] });
    }

    return NextResponse.json({ categories: PRESET_DATA.italian });
  } catch (error) {
    console.error("AI Generation Error:", error);
    return NextResponse.json({ error: "Failed to generate menu" }, { status: 500 });
  }
}
