import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Desi Swaad database (idempotent production mode)...");

  // 1. Idempotent Restaurant Upsert (Preserves orders, sessions, and tables)
  let restaurant = await prisma.restaurant.findFirst();
  if (!restaurant) {
    restaurant = await prisma.restaurant.create({
      data: {
        name: "DESI SWAAD",
        tagline: "The Eatery",
        address: "Kulkarni Baug, Nashik, Maharashtra",
        phone: "+91 98765 43210",
        currency: "₹",
        taxRate: 5.0, // 5% GST
        serviceChargeRate: 0.0,
        enableAudioAlerts: true,
      },
    });
  } else {
    restaurant = await prisma.restaurant.update({
      where: { id: restaurant.id },
      data: {
        name: "DESI SWAAD",
        tagline: "The Eatery",
        address: "Kulkarni Baug, Nashik, Maharashtra",
        taxRate: 5.0,
      },
    });
  }

  // 2. Create or Update Initial OWNER Account
  const ownerEmail = (process.env.INITIAL_ADMIN_EMAIL || "owner@desiswaad.com").toLowerCase().trim();
  const ownerPassword = process.env.INITIAL_ADMIN_PASSWORD || "DesiSwaadOwner2026!";
  const passwordHash = await bcrypt.hash(ownerPassword, 10);

  let supabaseUserId: string | null = null;

  // If Supabase service role key is configured, create or get user in Supabase Auth
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && serviceRoleKey && !supabaseUrl.includes("placeholder")) {
    try {
      const { createClient } = await import("@supabase/supabase-js");
      const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      const { data: userRecord, error: userError } = await supabaseAdmin.auth.admin.createUser({
        email: ownerEmail,
        password: ownerPassword,
        email_confirm: true,
        user_metadata: { role: "OWNER", name: "Desi Swaad Owner" },
      });

      if (!userError && userRecord?.user) {
        supabaseUserId = userRecord.user.id;
        console.log(`Created Supabase Auth user for ${ownerEmail}`);
      } else if (userError) {
        console.warn(`Supabase Auth notice: ${userError.message}`);
      }
    } catch (e: any) {
      console.warn("Could not provision Supabase Auth user:", e?.message);
    }
  }

  await prisma.adminUser.upsert({
    where: { email: ownerEmail },
    update: {
      passwordHash,
      role: "OWNER",
      ...(supabaseUserId ? { supabaseUserId } : {}),
    },
    create: {
      restaurantId: restaurant.id,
      supabaseUserId,
      username: ownerEmail.split("@")[0],
      email: ownerEmail,
      name: "Desi Swaad Owner",
      passwordHash,
      role: "OWNER",
    },
  });

  // 3. Upsert Tables T01 to T15
  const tables = [];
  for (let i = 1; i <= 15; i++) {
    const tableNum = i < 10 ? `T0${i}` : `T${i}`;
    const table = await prisma.table.upsert({
      where: { tableNumber: tableNum },
      update: {
        displayName: `Table ${i}`,
        capacity: i % 4 === 0 ? 6 : 4,
      },
      create: {
        restaurantId: restaurant.id,
        tableNumber: tableNum,
        displayName: `Table ${i}`,
        capacity: i % 4 === 0 ? 6 : 4,
        qrToken: `ds-qr-${tableNum.toLowerCase()}-7728`,
        status: "AVAILABLE",
      },
    });
    tables.push(table);
  }

  // 4. Upsert Categories
  const categoriesData = [
    { name: "Sandwich", slug: "sandwich", icon: "🥪", displayOrder: 1 },
    { name: "Noodles", slug: "noodles", icon: "🍜", displayOrder: 2 },
    { name: "Korean Noodles", slug: "korean-noodles", icon: "🥢", displayOrder: 3 },
    { name: "Pizza", slug: "pizza", icon: "🍕", displayOrder: 4 },
    { name: "Pasta", slug: "pasta", icon: "🍝", displayOrder: 5 },
    { name: "Rice", slug: "rice", icon: "🍚", displayOrder: 6 },
    { name: "Soup", slug: "soup", icon: "🍲", displayOrder: 7 },
    { name: "Beverages", slug: "beverages", icon: "☕", displayOrder: 8 },
    { name: "Desi Coolers", slug: "desi-coolers", icon: "🍹", displayOrder: 9 },
  ];

  const categoryMap = new Map<string, string>();
  for (const cat of categoriesData) {
    const created = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        icon: cat.icon,
        displayOrder: cat.displayOrder,
      },
      create: {
        restaurantId: restaurant.id,
        name: cat.name,
        slug: cat.slug,
        icon: cat.icon,
        displayOrder: cat.displayOrder,
      },
    });
    categoryMap.set(cat.slug, created.id);
  }

  // 7. Seed Authentic Desi Swaad Menu Items
  // High quality Unsplash food photography carefully curated for Indian restaurant context
  const menuItemsData = [
    // --- SANDWICHES ---
    {
      categoryId: categoryMap.get("sandwich")!,
      name: "Cheese Chilli Toast",
      slug: "cheese-chilli-toast",
      description: "Crispy golden toast loaded with melted processed cheese, chopped green chillies, and herb seasoning.",
      price: 59,
      imageUrl: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: true,
      spiceLevel: 2,
      displayOrder: 1,
    },
    {
      categoryId: categoryMap.get("sandwich")!,
      name: "Cheese Garlic Toast",
      slug: "cheese-garlic-toast",
      description: "Golden crusty toast infused with aromatic roasted garlic butter, oregano flakes, and bubbling cheese.",
      price: 59,
      imageUrl: "https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: false,
      spiceLevel: 1,
      displayOrder: 2,
    },
    {
      categoryId: categoryMap.get("sandwich")!,
      name: "Veg Grill Sandwich",
      slug: "veg-grill-sandwich",
      description: "Classic grilled sandwich layered with spiced potato mash, crunchy cucumber, tomatoes, and zesty mint chutney.",
      price: 89,
      imageUrl: "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: true,
      spiceLevel: 1,
      displayOrder: 3,
    },
    {
      categoryId: categoryMap.get("sandwich")!,
      name: "Veg Cheese Grill Sandwich",
      slug: "veg-cheese-grill-sandwich",
      description: "Layered garden vegetables and spiced potato slice grilled with generous melted processed cheese.",
      price: 109,
      imageUrl: "https://images.unsplash.com/photo-1528736235302-52922df5c122?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: false,
      spiceLevel: 1,
      displayOrder: 4,
    },
    {
      categoryId: categoryMap.get("sandwich")!,
      name: "Cheesy Potato Masala Sandwich",
      slug: "cheesy-potato-masala-sandwich",
      description: "Spiced Desi aloo masala topped with golden cheddar cheese and toasted to perfection.",
      price: 109,
      imageUrl: "https://images.unsplash.com/photo-1619096252214-ef06c45683e3?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: true,
      spiceLevel: 2,
      displayOrder: 5,
    },
    {
      categoryId: categoryMap.get("sandwich")!,
      name: "Chilli Milly Sandwich",
      slug: "chilli-milly-sandwich",
      description: "Spicy and tangy filling of bell peppers, corn, cabbage, melted cheese, and house chilli sauce.",
      price: 119,
      imageUrl: "https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: true,
      spiceLevel: 3,
      displayOrder: 6,
    },
    {
      categoryId: categoryMap.get("sandwich")!,
      name: "Spicy Mushroom Cheese Sandwich",
      slug: "spicy-mushroom-cheese-sandwich",
      description: "Sautéed fresh button mushrooms in garlic herb sauce with melted mozzarella and green chillies.",
      price: 139,
      imageUrl: "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: true,
      spiceLevel: 2,
      displayOrder: 7,
    },
    {
      categoryId: categoryMap.get("sandwich")!,
      name: "Paneer Tikka Sandwich",
      slug: "paneer-tikka-sandwich",
      description: "Chargrilled tandoori paneer cubes tossed in spicy tikka marinade, sliced onions, and fresh mint mayo.",
      price: 139,
      imageUrl: "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: true,
      spiceLevel: 2,
      displayOrder: 8,
    },
    {
      categoryId: categoryMap.get("sandwich")!,
      name: "Peri Peri Cheese Sandwich",
      slug: "peri-peri-cheese-sandwich",
      description: "Fiery peri-peri dusted paneer and bell peppers with a velvety layer of melted cheese.",
      price: 139,
      imageUrl: "https://images.unsplash.com/photo-1541832676-9b763b0239ab?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: true,
      spiceLevel: 3,
      displayOrder: 9,
    },
    {
      categoryId: categoryMap.get("sandwich")!,
      name: "American Grilled Cheese Sandwich",
      slug: "american-grilled-cheese-sandwich",
      description: "Triple layered butter-toasted brioche bread packed with overflowing cheddar and mozzarella cheese.",
      price: 149,
      imageUrl: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: false,
      spiceLevel: 0,
      displayOrder: 10,
    },
    {
      categoryId: categoryMap.get("sandwich")!,
      name: "Bombay Special Sandwich",
      slug: "bombay-special-sandwich",
      description: "Famous Mumbai street sandwich loaded with beetroot, potato, cucumber, tomato, cheese, and crunchy ratlami sev.",
      price: 159,
      imageUrl: "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: true,
      spiceLevel: 2,
      displayOrder: 11,
    },
    {
      categoryId: categoryMap.get("sandwich")!,
      name: "Indori Paneer Loaded Sandwich",
      slug: "indori-paneer-loaded-sandwich",
      description: "Special Indori jeeravan spiced paneer stuffing, onions, melted cheese, and extra nylon sev topping.",
      price: 169,
      imageUrl: "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: true,
      spiceLevel: 2,
      displayOrder: 12,
    },
    {
      categoryId: categoryMap.get("sandwich")!,
      name: "Exotic Club Sandwich",
      slug: "exotic-club-sandwich",
      description: "Triple-decker sandwich with roasted bell peppers, black olives, pickled jalapenos, paneer, and herb cream.",
      price: 169,
      imageUrl: "https://images.unsplash.com/photo-1567234669003-dce7a7a88821?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: false,
      spiceLevel: 1,
      displayOrder: 13,
    },

    // --- NOODLES ---
    {
      categoryId: categoryMap.get("noodles")!,
      name: "Hakka Noodles",
      slug: "hakka-noodles",
      description: "Wok-tossed noodles with shredded cabbage, crunchy carrots, bell peppers, and scallions in light soy dressing.",
      price: 189,
      imageUrl: "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: false,
      spiceLevel: 1,
      displayOrder: 1,
    },
    {
      categoryId: categoryMap.get("noodles")!,
      name: "Chatpata Chowmein",
      slug: "chatpata-chowmein",
      description: "Desi street style spicy chowmein tossed with tangy red chilli garlic sauces and crunchy vegetables.",
      price: 189,
      imageUrl: "https://images.unsplash.com/photo-1612927601601-6638404737ce?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: true,
      spiceLevel: 2,
      displayOrder: 2,
    },
    {
      categoryId: categoryMap.get("noodles")!,
      name: "Chinese Bhel",
      slug: "chinese-bhel",
      description: "Crisp fried noodles tossed with shredded vegetables, sweet-spicy schezwan dressing, and fresh coriander.",
      price: 189,
      imageUrl: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: true,
      spiceLevel: 2,
      displayOrder: 3,
    },
    {
      categoryId: categoryMap.get("noodles")!,
      name: "Schezwan Noodles",
      slug: "schezwan-noodles",
      description: "Fiery noodles tossed in freshly ground Sichuan pepper paste, garlic, and crisp seasonal veggies.",
      price: 199,
      imageUrl: "https://images.unsplash.com/photo-1552611052-33e04de081de?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: true,
      spiceLevel: 3,
      displayOrder: 4,
    },
    {
      categoryId: categoryMap.get("noodles")!,
      name: "Burnt Chilli Garlic Noodles",
      slug: "burnt-chilli-garlic-noodles",
      description: "Smoky wok-charred garlic chips, dried Kashmiri chillies, and noodles tossed in sesame oil.",
      price: 209,
      imageUrl: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: true,
      spiceLevel: 2,
      displayOrder: 5,
    },
    {
      categoryId: categoryMap.get("noodles")!,
      name: "Pad Thai Flat Noodles",
      slug: "pad-thai-flat-noodles",
      description: "Broad flat rice noodles stir-fried with bean sprouts, scallions, crushed peanuts, and sweet tamarind sauce.",
      price: 219,
      imageUrl: "https://images.unsplash.com/photo-1559314809-0d155014e29e?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: false,
      spiceLevel: 1,
      displayOrder: 6,
    },
    {
      categoryId: categoryMap.get("noodles")!,
      name: "Spicy Chilli Flat Noodles",
      slug: "spicy-chilli-flat-noodles",
      description: "Ribbon noodles glazed in fiery chilli bean oil, garlic crisps, and tossed with bell peppers.",
      price: 219,
      imageUrl: "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: true,
      spiceLevel: 3,
      displayOrder: 7,
    },
    {
      categoryId: categoryMap.get("noodles")!,
      name: "Extra Schezwan Chutney",
      slug: "extra-schezwan-chutney",
      description: "Signature house-made fiery Sichuan chilli garlic dip.",
      price: 15,
      imageUrl: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: true,
      spiceLevel: 3,
      displayOrder: 8,
    },

    // --- KOREAN NOODLES ---
    {
      categoryId: categoryMap.get("korean-noodles")!,
      name: "Spicy Korean Ramen",
      slug: "spicy-korean-ramen",
      description: "Chewy Korean ramyun tossed in fiery gochujang paste, garnished with toasted sesame seeds and scallions.",
      price: 159,
      imageUrl: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: true,
      spiceLevel: 3,
      displayOrder: 1,
    },
    {
      categoryId: categoryMap.get("korean-noodles")!,
      name: "Cheesy Korean Ramen",
      slug: "cheesy-korean-ramen",
      description: "Fiery Korean noodles smothered in melted mozzarella and cheddar cheese slice for the ultimate comfort.",
      price: 179,
      imageUrl: "https://images.unsplash.com/photo-1612927601601-6638404737ce?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: true,
      spiceLevel: 2,
      displayOrder: 2,
    },
    {
      categoryId: categoryMap.get("korean-noodles")!,
      name: "Creamy & Spicy Coconut Curry Ramen",
      slug: "creamy-spicy-coconut-curry-ramen",
      description: "Fragrant coconut milk curry broth infused with lemongrass, kaffir lime, and tender ramen noodles.",
      price: 199,
      imageUrl: "https://images.unsplash.com/photo-1552611052-33e04de081de?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: true,
      spiceLevel: 2,
      displayOrder: 3,
    },

    // --- PIZZA ---
    {
      categoryId: categoryMap.get("pizza")!,
      name: "Classic Onion Capsicum Pizza",
      slug: "classic-onion-capsicum-pizza",
      description: "Old school Desi cafe pizza loaded with diced onions, crunchy green capsicum, bubbling cheese, and ketchup sauce.",
      price: 199,
      imageUrl: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: false,
      spiceLevel: 1,
      displayOrder: 1,
    },
    {
      categoryId: categoryMap.get("pizza")!,
      name: "Veggies Pizza",
      slug: "veggies-pizza",
      description: "Hand-stretched crust loaded with sweet corn, capsicum, red onions, diced tomatoes, and mozzarella.",
      price: 199,
      imageUrl: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: false,
      spiceLevel: 1,
      displayOrder: 2,
    },
    {
      categoryId: categoryMap.get("pizza")!,
      name: "4 Cheese Margarita",
      slug: "4-cheese-margarita",
      description: "Classic Margherita featuring a 4-cheese blend of mozzarella, cheddar, gouda, and parmesan with basil.",
      price: 199,
      imageUrl: "https://images.unsplash.com/photo-1604382355076-af4b0eb60143?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: false,
      spiceLevel: 0,
      displayOrder: 3,
    },
    {
      categoryId: categoryMap.get("pizza")!,
      name: "Farmhouse Pizza",
      slug: "farmhouse-pizza",
      description: "Rustic pizza topped with onion, capsicum, black olives, button mushrooms, jalapenos, and ripe tomatoes.",
      price: 199,
      imageUrl: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: false,
      spiceLevel: 1,
      displayOrder: 4,
    },
    {
      categoryId: categoryMap.get("pizza")!,
      name: "Tandoor Paneer Pizza",
      slug: "tandoor-paneer-pizza",
      description: "Signature best seller pizza with combination of spicy tandoori paneer, red paprika, and coriander.",
      price: 219,
      imageUrl: "https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: true,
      spiceLevel: 2,
      displayOrder: 5,
    },

    // --- PASTA ---
    {
      categoryId: categoryMap.get("pasta")!,
      name: "Alfredo White Sauce Pasta",
      slug: "alfredo-white-sauce-pasta",
      description: "Penne pasta bathed in luxurious garlic cream, melted butter, parmesan cheese, and Italian oregano.",
      price: 229,
      imageUrl: "https://images.unsplash.com/photo-1645112411341-6c4fd023714a?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: false,
      spiceLevel: 0,
      displayOrder: 1,
    },
    {
      categoryId: categoryMap.get("pasta")!,
      name: "Arrabbiata Red Sauce Pasta",
      slug: "arrabbiata-red-sauce-pasta",
      description: "Spicy plum tomato concasse sauce with crushed garlic, fresh basil, and fiery red pepper flakes.",
      price: 229,
      imageUrl: "https://images.unsplash.com/photo-1621996346565-e3adc644d942?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: true,
      spiceLevel: 2,
      displayOrder: 2,
    },
    {
      categoryId: categoryMap.get("pasta")!,
      name: "Cheesy Masala Pasta",
      slug: "cheesy-masala-pasta",
      description: "Desi fusion penne tossed in spiced onion-tomato gravy, garam masala, sweet corn, and melted cheese.",
      price: 229,
      imageUrl: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: true,
      spiceLevel: 2,
      displayOrder: 3,
    },
    {
      categoryId: categoryMap.get("pasta")!,
      name: "Pink Sauce Pasta",
      slug: "pink-sauce-pasta",
      description: "Perfect harmony of silky white Alfredo sauce and tangy Arrabbiata tomato sauce with bell peppers.",
      price: 229,
      imageUrl: "https://images.unsplash.com/photo-1555949258-eb67b1ef0ceb?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: false,
      spiceLevel: 1,
      displayOrder: 4,
    },
    {
      categoryId: categoryMap.get("pasta")!,
      name: "Thecha Pesto Pasta",
      slug: "thecha-pesto-pasta",
      description: "Maharashtra inspired fusion specialty with fiery green chilli-garlic thecha blended into olive oil pesto.",
      price: 229,
      imageUrl: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: true,
      spiceLevel: 3,
      displayOrder: 5,
    },
    {
      categoryId: categoryMap.get("pasta")!,
      name: "Mac & Cheese",
      slug: "mac-and-cheese",
      description: "Classic elbow macaroni drenched in three cheese fondue, topped with herb breadcrumbs.",
      price: 249,
      imageUrl: "https://images.unsplash.com/photo-1543339308-43e59d6b73a6?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: false,
      spiceLevel: 0,
      displayOrder: 6,
    },
    {
      categoryId: categoryMap.get("pasta")!,
      name: "Baked Alfredo Pasta",
      slug: "baked-alfredo-pasta",
      description: "Velvety white sauce pasta topped with a thick layer of mozzarella and baked until golden and bubbly.",
      price: 249,
      imageUrl: "https://images.unsplash.com/photo-1645112411341-6c4fd023714a?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: false,
      spiceLevel: 0,
      displayOrder: 7,
    },
    {
      categoryId: categoryMap.get("pasta")!,
      name: "Baked Pink Sauce Pasta",
      slug: "baked-pink-sauce-pasta",
      description: "Pink sauce pasta baked under a blanket of mozzarella and cheddar cheese with Italian herbs.",
      price: 249,
      imageUrl: "https://images.unsplash.com/photo-1555949258-eb67b1ef0ceb?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: false,
      spiceLevel: 1,
      displayOrder: 8,
    },
    {
      categoryId: categoryMap.get("pasta")!,
      name: "Baked Pasta",
      slug: "baked-pasta",
      description: "Chef's signature oven baked pasta loaded with roasted garden vegetables, sweet corn, and double cheese.",
      price: 249,
      imageUrl: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: false,
      spiceLevel: 1,
      displayOrder: 9,
    },

    // --- RICE ---
    {
      categoryId: categoryMap.get("rice")!,
      name: "Veg Fried Rice",
      slug: "veg-fried-rice",
      description: "Fragrant basmati rice tossed in a scorching wok with finely diced seasonal vegetables and mild soy.",
      price: 179,
      imageUrl: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: false,
      spiceLevel: 1,
      displayOrder: 1,
    },
    {
      categoryId: categoryMap.get("rice")!,
      name: "Schezwan Fried Rice",
      slug: "schezwan-fried-rice",
      description: "Spicy wok-tossed rice flavored with fiery schezwan sauce and crispy spring onion greens.",
      price: 189,
      imageUrl: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: true,
      spiceLevel: 2,
      displayOrder: 2,
    },
    {
      categoryId: categoryMap.get("rice")!,
      name: "Burnt Garlic Fried Rice",
      slug: "burnt-garlic-fried-rice",
      description: "Aromatic fried rice loaded with crunchy golden brown garlic flakes and scallions.",
      price: 199,
      imageUrl: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: true,
      spiceLevel: 1,
      displayOrder: 3,
    },
    {
      categoryId: categoryMap.get("rice")!,
      name: "Dal Khichdi Tadka",
      slug: "dal-khichdi-tadka",
      description: "Soul-soothing homestyle yellow dal and rice tempered with cumin seeds, garlic, and pure desi ghee.",
      price: 189,
      imageUrl: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: false,
      spiceLevel: 1,
      displayOrder: 4,
    },

    // --- SOUP ---
    {
      categoryId: categoryMap.get("soup")!,
      name: "Manchow Soup",
      slug: "manchow-soup",
      description: "Thick savory soup loaded with chopped vegetables, garlic, and served with crispy fried noodles.",
      price: 139,
      imageUrl: "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: true,
      spiceLevel: 2,
      displayOrder: 1,
    },
    {
      categoryId: categoryMap.get("soup")!,
      name: "Hot & Sour Soup",
      slug: "hot-and-sour-soup",
      description: "Tangy and spicy broth with shredded cabbage, carrots, bamboo shoots, and cracked black pepper.",
      price: 139,
      imageUrl: "https://images.unsplash.com/photo-1541832676-9b763b0239ab?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: true,
      spiceLevel: 2,
      displayOrder: 2,
    },
    {
      categoryId: categoryMap.get("soup")!,
      name: "Sweet Corn Veg Soup",
      slug: "sweet-corn-veg-soup",
      description: "Delicate cream of golden sweet corn with soft vegetables and a gentle touch of white pepper.",
      price: 139,
      imageUrl: "https://images.unsplash.com/photo-1603105037880-880cd4edfb0d?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: false,
      spiceLevel: 0,
      displayOrder: 3,
    },

    // --- BEVERAGES ---
    {
      categoryId: categoryMap.get("beverages")!,
      name: "Cold Coffee with Ice Cream",
      slug: "cold-coffee-with-ice-cream",
      description: "Rich blended espresso cold coffee topped with a thick scoop of vanilla ice cream and chocolate drizzle.",
      price: 119,
      imageUrl: "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: false,
      spiceLevel: 0,
      displayOrder: 1,
    },
    {
      categoryId: categoryMap.get("beverages")!,
      name: "Classic Cold Coffee",
      slug: "classic-cold-coffee",
      description: "Chilled creamy frothy cold coffee shaken with chocolate powder.",
      price: 99,
      imageUrl: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: false,
      spiceLevel: 0,
      displayOrder: 2,
    },
    {
      categoryId: categoryMap.get("beverages")!,
      name: "Masala Chai (Pot)",
      slug: "masala-chai-pot",
      description: "Authentic cutting tea brewed with fresh ginger, green cardamom, cloves, and whole milk.",
      price: 69,
      imageUrl: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: false,
      spiceLevel: 1,
      displayOrder: 3,
    },

    // --- DESI COOLERS ---
    {
      categoryId: categoryMap.get("desi-coolers")!,
      name: "Kokum Jeera Cooler",
      slug: "kokum-jeera-cooler",
      description: "Traditional refreshing Konkani kokum infusion with roasted cumin powder, black salt, and mint.",
      price: 99,
      imageUrl: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: false,
      spiceLevel: 0,
      displayOrder: 1,
    },
    {
      categoryId: categoryMap.get("desi-coolers")!,
      name: "Masala Lemonade (Nimbu Shikanji)",
      slug: "masala-lemonade-nimbu-shikanji",
      description: "Freshly squeezed lemon juice, rock salt, roasted cumin, and sweet syrup topped with sparkling soda.",
      price: 89,
      imageUrl: "https://images.unsplash.com/photo-1523371067-1ac3844b3355?auto=format&fit=crop&w=800&q=80",
      isBestseller: false,
      isSpicy: false,
      spiceLevel: 0,
      displayOrder: 2,
    },
    {
      categoryId: categoryMap.get("desi-coolers")!,
      name: "Mint Mojito Cooler",
      slug: "mint-mojito-cooler",
      description: "Muddled fresh garden mint sprigs, lime wedges, cane sugar, and chilled sparkling soda.",
      price: 109,
      imageUrl: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80",
      isBestseller: true,
      isSpicy: false,
      spiceLevel: 0,
      displayOrder: 3,
    },
  ];

  // Insert items and options
  for (const item of menuItemsData) {
    const createdItem = await prisma.menuItem.upsert({
      where: { slug: item.slug },
      update: {
        restaurantId: restaurant.id,
        categoryId: item.categoryId,
        name: item.name,
        description: item.description,
        price: item.price,
        imageUrl: item.imageUrl,
        isVegetarian: true,
        isBestseller: item.isBestseller,
        isSpicy: item.isSpicy,
        spiceLevel: item.spiceLevel,
        preparationTime: 15,
        displayOrder: item.displayOrder,
      },
      create: {
        restaurantId: restaurant.id,
        categoryId: item.categoryId,
        name: item.name,
        slug: item.slug,
        description: item.description,
        price: item.price,
        imageUrl: item.imageUrl,
        isVegetarian: true,
        isBestseller: item.isBestseller,
        isSpicy: item.isSpicy,
        spiceLevel: item.spiceLevel,
        preparationTime: 15,
        displayOrder: item.displayOrder,
      },
    });

    const existingOptionsCount = await prisma.menuOption.count({
      where: { menuItemId: createdItem.id },
    });

    if (existingOptionsCount === 0) {
      // Customization options for Pizza
      if (item.slug.includes("pizza")) {
        const sizeOpt = await prisma.menuOption.create({
          data: {
            menuItemId: createdItem.id,
            name: "Choose Size",
            minSelect: 1,
            maxSelect: 1,
            isRequired: true,
          },
        });
        await prisma.menuOptionValue.createMany({
          data: [
            { menuOptionId: sizeOpt.id, name: "Regular (7 inch)", price: 0, isDefault: true, displayOrder: 1 },
            { menuOptionId: sizeOpt.id, name: "Medium (9 inch)", price: 90, isDefault: false, displayOrder: 2 },
            { menuOptionId: sizeOpt.id, name: "Large (11 inch)", price: 170, isDefault: false, displayOrder: 3 },
          ],
        });

        const extrasOpt = await prisma.menuOption.create({
          data: {
            menuItemId: createdItem.id,
            name: "Add Extras",
            minSelect: 0,
            maxSelect: 4,
            isRequired: false,
          },
        });
        await prisma.menuOptionValue.createMany({
          data: [
            { menuOptionId: extrasOpt.id, name: "Extra Cheese", price: 30, isDefault: false, displayOrder: 1 },
            { menuOptionId: extrasOpt.id, name: "Jalapeño", price: 20, isDefault: false, displayOrder: 2 },
            { menuOptionId: extrasOpt.id, name: "Black Olives", price: 20, isDefault: false, displayOrder: 3 },
            { menuOptionId: extrasOpt.id, name: "Extra Tandoori Paneer", price: 40, isDefault: false, displayOrder: 4 },
          ],
        });
      }

      // Customization options for Korean Ramen (Dry vs Soupy)
      if (item.slug.includes("ramen")) {
        const styleOpt = await prisma.menuOption.create({
          data: {
            menuItemId: createdItem.id,
            name: "Preparation Style",
            minSelect: 1,
            maxSelect: 1,
            isRequired: true,
          },
        });
        await prisma.menuOptionValue.createMany({
          data: [
            { menuOptionId: styleOpt.id, name: "Soupy (Warm Broth)", price: 0, isDefault: true, displayOrder: 1 },
            { menuOptionId: styleOpt.id, name: "Dry (Saucy Wok Tossed)", price: 0, isDefault: false, displayOrder: 2 },
          ],
        });

        const extraOpt = await prisma.menuOption.create({
          data: {
            menuItemId: createdItem.id,
            name: "Add-ons",
            minSelect: 0,
            maxSelect: 2,
            isRequired: false,
          },
        });
        await prisma.menuOptionValue.createMany({
          data: [
            { menuOptionId: extraOpt.id, name: "Extra Cheese Slice", price: 25, isDefault: false, displayOrder: 1 },
            { menuOptionId: extraOpt.id, name: "Crispy Fried Noodle Crisp", price: 20, isDefault: false, displayOrder: 2 },
          ],
        });
      }

      // Customization options for Sandwiches
      if (item.slug.includes("sandwich") || item.slug.includes("toast")) {
        const breadOpt = await prisma.menuOption.create({
          data: {
            menuItemId: createdItem.id,
            name: "Add Extras",
            minSelect: 0,
            maxSelect: 2,
            isRequired: false,
          },
        });
        await prisma.menuOptionValue.createMany({
          data: [
            { menuOptionId: breadOpt.id, name: "Extra Melted Cheese", price: 30, isDefault: false, displayOrder: 1 },
            { menuOptionId: breadOpt.id, name: "Extra Butter Toasting", price: 15, isDefault: false, displayOrder: 2 },
          ],
        });
      }
    }
  }

  // 8. Create a sample initial order for Table 12 to demonstrate multiple orders per session if not already present
  const table12 = tables.find((t) => t.tableNumber === "T12") || (await prisma.table.findUnique({ where: { tableNumber: "T12" } }));
  if (!table12) {
    console.log("Database seeded successfully with authentic Desi Swaad menu items!");
    return;
  }

  let session12 = await prisma.tableSession.findFirst({
    where: { tableId: table12.id, status: "ACTIVE" },
  });
  if (!session12) {
    session12 = await prisma.tableSession.create({
      data: {
        tableId: table12.id,
        sessionCode: "SESS-T12-9842",
        status: "ACTIVE",
        totalAmount: 0,
      },
    });
  }

  const existingOrder = await prisma.order.findUnique({ where: { orderNumber: "DS1024" } });
  const samplePizza = await prisma.menuItem.findUnique({ where: { slug: "tandoor-paneer-pizza" } });
  const sampleRamen = await prisma.menuItem.findUnique({ where: { slug: "spicy-korean-ramen" } });

  if (!existingOrder && samplePizza && sampleRamen) {
    const order1 = await prisma.order.create({
      data: {
        orderNumber: "DS1024",
        restaurantId: restaurant.id,
        tableId: table12.id,
        tableSessionId: session12.id,
        status: "PREPARING",
        subtotal: 378,
        tax: 18.9,
        total: 396.9,
        specialInstructions: "Please make the pizza slightly extra crispy.",
        customerName: "Guest (Table 12)",
        createdAt: new Date(Date.now() - 15 * 60 * 1000),
      },
    });

    await prisma.orderItem.create({
      data: {
        orderId: order1.id,
        menuItemId: samplePizza.id,
        quantity: 1,
        unitPrice: 219,
        totalItemPrice: 219,
        notes: "Extra crispy crust",
      },
    });

    await prisma.orderItem.create({
      data: {
        orderId: order1.id,
        menuItemId: sampleRamen.id,
        quantity: 1,
        unitPrice: 159,
        totalItemPrice: 159,
        notes: "Medium spicy",
      },
    });

    await prisma.orderStatusHistory.createMany({
      data: [
        { orderId: order1.id, fromStatus: null, toStatus: "NEW", timestamp: new Date(Date.now() - 15 * 60 * 1000) },
        { orderId: order1.id, fromStatus: "NEW", toStatus: "ACCEPTED", timestamp: new Date(Date.now() - 12 * 60 * 1000) },
        { orderId: order1.id, fromStatus: "ACCEPTED", toStatus: "PREPARING", timestamp: new Date(Date.now() - 8 * 60 * 1000) },
      ],
    });

    await prisma.tableSession.update({
      where: { id: session12.id },
      data: { totalAmount: 396.9 },
    });
  }

  console.log("Database seeded successfully with authentic Desi Swaad menu items!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
