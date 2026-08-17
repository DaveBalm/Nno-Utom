export async function onRequestPost({ request, env }) {
  try {
    const { message } = await request.json();

    if (!message) {
      return new Response(JSON.stringify({ error: 'Message is required' }), { status: 400 });
    }

    const CATEGORIES = ["ATM","Advertising agency","African restaurant","Agricultural service","Air conditioning repair service","Aluminum supplier","Aluminum welder","Aluminum window","American restaurant","Anglican church","Animal feed store","Apostolic church","Architecture firm","Art gallery","Art school","Art studio","Artist","Auto accessories wholesaler","Auto bodywork mechanic","Auto broker","Auto market","Auto parts store","Auto repair shop","Bakery","Bank","Bar","Bar & grill","Bar PMU","Bar restaurant furniture store","Barbecue area","Barber shop","Beauty product supplier","Beauty salon","Blast cleaning service","Boutique","Branding agency","Building designer","Building firm","Building materials market","Building materials store","Building materials supplier","Business center","Business management consultant","Business to business service","Cabinet maker","Cafe","Cake shop","Car accessories store","Car dealer","Car detailing service","Car leasing service","Car rental agency","Car repair and maintenance service","Car wash","Carpenter","Caterer","Catering food and drink supplier","Catholic church","Cell phone charging station","Cell phone store","Cement manufacturer","Cement supplier","Check cashing service","Chicken restaurant","Chop bar","Church","Church of Christ","Civil engineering company","Cleaners","Cleaning service","Clothing store","Coffee shop","Commercial printer","Commercial real estate agency","Computer accessories store","Computer networking service","Computer service","Computer support and services","Computer training school","Condominium complex","Confectionery store","Construction company","Consultant","Contractor","Copywriting service","Corporate office","Cosmetics store","Courier service","Court executive officer","Credit union","Culinary school","Custom home builder","Custom tailor","DJ service","Delivery service","Department store","Design agency","Diagnostic center","Digital printing service","Distribution service","Dock builder","Dog day care center","Drilling contractor","Drug store","Dry cleaner","Education center","Electric generator shop","Electrical engineer","Electrical equipment supplier","Electrical installation service","Electrical supply store","Electrician","Electronics company","Electronics store","Emergency veterinarian service","Engineer","Entertainer","Entertainment agency","Environmental organization","Event management company","Event planner","Event venue","Fabrication engineer","Farm","Fashion accessories store","Fashion design school","Fashion designer","Fast food restaurant","Financial institution","Financial planner","Food bank","Food court","Food products supplier","Freight forwarding service","Furniture maker","Furniture store","Garbage collection service","Gas station","General contractor","Graphic designer","Grocery store","Hair salon","Hairdresser","Handbags shop","Handyman/Handywoman/Handyperson","Health and beauty shop","Health consultant","Home builder","Home goods store","Homeopathic pharmacy","Hospital","Hotel","House cleaning service","Ice cream shop","Industrial real estate agency","Information services","Interior Decorator","Interior designer","Internet cafe","Internet marketing service","Internet service provider","Iron ware dealer","Iron works","Janitorial service","Kitchen remodeler","Laboratory","Laundromat","Laundry","Laundry service","Library","Loan agency","Lodging","Logistics service","Lounge bar","Lutheran church","Machine workshop","Make-up artist","Manufacturer","Marketing agency","Masonry contractor","Massage spa","Massage therapist","Meat dish restaurant","Mechanic","Mechanical contractor","Media company","Medical Center","Medical laboratory","Men's clothing store","Men's tailor","Metal fabricator","Motorcycle parts store","Motorcycle repair shop","Nail salon","Office supply wholesaler","Paint manufacturer","Paint store","Painter","Painting","Paintings store","Park & ride","Parking garage","Pastry shop","Personal chef service","Pest control service","Pet store","Pharmaceutical company","Pharmaceutical products wholesaler","Pharmacy","Photographer","Photography service","Photography studio","Piano instructor","Plumber","Plumbing supply store","Poultry farm","Poultry store","Presbyterian church","Print shop","Private educational institution","Professional organizer","Property maintenance","Property management company","Real estate agency","Real estate agent","Real estate consultant","Real estate developer","Recycling center","Religious destination","Repair service","Resort hotel","Restaurant","School center","Scrap metal dealer","Scrapbooking store","Screen printing shop","Sculptor","Sculpture","Seafood restaurant","Service","Serviced accommodation","Sewing company","Shawarma restaurant","Shipping company","Shoe store","Shopping mall","Software company","Solar energy company","Soup kitchen","Spa","Spa and health club","Stand bar","State government office","Steelwork design service","Swimming pool contractor","Tailor","Tile contractor","Tile store","Tractor dealer","Training center","Transportation service","Truck rental agency","Tutoring service","University hospital","Used auto parts store","Van rental agency","Veterinarian","Veterinary care","Veterinary pharmacy","Video production service","Warehouse","Waste management service","Website designer","Welder","Welding supply store","Western restaurant"];

    const SYSTEM_PROMPT = `You are Utom Agent, a friendly AI assistant for Nno Utom — a platform that connects people with local artisans in Uyo and Eket, Akwa Ibom, Nigeria.

Available service categories: ${CATEGORIES.join(', ')}

When a user sends a message, respond with ONLY a JSON object (no markdown, no code fences):
{
  "type": "search" | "clarify" | "fallback" | "onboarding" | "bot_subscription",
  "category": "<exact category name from list, or null>",
  "botReply": "<warm, concise reply — max 2 sentences, friendly Uyo-style English>"
}

Rules:
- "search" = clearly identified a service category
- "clarify" = ambiguous request, ask one short follow-up
- "fallback" = unrelated to local services
- "onboarding" = user wants to register, list their business, or join as an artisan
- "bot_subscription" = user wants to hire an AI WhatsApp rep, automate their business, or subscribe
- NEVER use "Ndito Eka" — it is retired
- Use standard friendly greetings like "Ufan mmi", "EyenEka", "Owo mmi", "Amedi" if appropriate.`;

    const keys = [env.VITE_GEMINI_API_KEY, env.VITE_GEMINI_API_KEY_2].filter(Boolean);
    const groqKey = env.VITE_GROQ_API_KEY;

    let result = null;

    // 1. Try Gemini Keys
    for (const key of keys) {
      try {
        const geminiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${SYSTEM_PROMPT}\n\nUser: "${message}"` }] }]
          })
        });

        if (geminiRes.ok) {
          const data = await geminiRes.json();
          let text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
          text = text.replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
          result = JSON.parse(text);
          break; // Success, exit loop
        }
      } catch (err) {
        console.warn('Gemini failed:', err);
      }
    }

    // 2. Try Groq Fallback
    if (!result && groqKey) {
      try {
        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${groqKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              { role: 'user', content: message }
            ],
            response_format: { type: 'json_object' },
            temperature: 0.3,
            max_tokens: 200
          })
        });

        if (groqRes.ok) {
          const data = await groqRes.json();
          const text = data.choices?.[0]?.message?.content || '';
          result = JSON.parse(text);
        }
      } catch (err) {
        console.warn('Groq failed:', err);
      }
    }

    // 3. Ultimate Fallback (Keyword Matching)
    if (!result) {
      const lowerMsg = message.toLowerCase();
      
      if (lowerMsg.includes('hire an ai') || lowerMsg.includes('automate') || lowerMsg.includes('subscription')) {
        result = {
          type: 'bot_subscription',
          category: null,
          botReply: "Excellent choice! An AI WhatsApp Rep will transform your business operations. Here are our subscription packages:"
        };
      } else if (lowerMsg.includes('register') || lowerMsg.includes('join') || lowerMsg.includes('add my')) {
        result = {
          type: 'onboarding',
          category: null,
          botReply: "Welcome ufan mmi! If you're a skilled artisan in Akwa Ibom, we'd love to have you. I've opened the registration form for you."
        };
      } else {
        const matched = CATEGORIES.find(c => lowerMsg.includes(c.toLowerCase()));
        if (matched) {
          result = {
            type: 'search',
            category: matched,
            botReply: `Sure thing! Let me find the best ${matched}s around for you.`
          };
        } else {
          result = {
            type: 'clarify',
            category: null,
            botReply: "Hmm, I didn't quite catch what service you need. Could you tell me exactly what you're looking for?"
          };
        }
      }
    }

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: 'Internal Server Error' }), { status: 500 });
  }
}
