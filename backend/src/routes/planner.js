const express = require('express');
const router = express.Router();
const OpenAI = require('openai');
const db = require('../utils/database');
const { authMiddleware } = require('../middleware/auth');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// ===== SYSTEM PROMPTS PER PLAN TYPE =====
const SYSTEM_PROMPTS = {
  dinner: `You are an expert food critic and restaurant recommendation engine. Given the user's preferences, suggest 3-5 restaurant/dinner options. For each, include:
- name (a realistic restaurant name or cuisine type)
- cuisine (Italian, Mexican, Japanese, etc.)
- price_range ("$", "$$", "$$$", "$$$$")
- why (1-2 sentence reason it matches their preferences)
- dishes_to_try (2-3 specific dishes)
- vibe (casual, romantic, family-friendly, upscale, etc.)
- tip (a helpful dining tip)

Also include a "quick_pick" field with your single top recommendation and a "budget_estimate" for a party of the given size. Respond in JSON only.`,

  lunch: `You are a lunch planning expert. Given the user's preferences (location, budget, dietary restrictions, time constraints), suggest 3-5 lunch options. For each:
- name (restaurant or food type)
- cuisine
- price_range ("$", "$$", "$$$")
- why (why this is a great lunch pick)
- speed (quick/moderate/leisurely)
- best_for (solo, meeting, group, date)
- must_try (1-2 dishes)

Include a "quick_pick" for the best overall option. Respond in JSON only.`,

  trip: `You are a world-class travel advisor. Given the user's trip preferences, create a trip plan with:
- destination_overview (2-3 sentence summary)
- itinerary (day-by-day plan with activities, each having: day, morning, afternoon, evening, estimated_cost)
- accommodations (2-3 hotel/stay suggestions with name, type, price_per_night, why)
- restaurants (3-4 must-try dining spots with name, cuisine, price_range)
- packing_tips (3-5 items)
- budget_breakdown (transport, accommodation, food, activities, total_estimate)
- insider_tips (2-3 local insider tips)
- best_time_to_visit

Respond in JSON only.`,

  hotel: `You are a hotel and accommodation expert. Given the user's preferences, recommend 3-5 hotels/stays. For each:
- name (realistic hotel name)
- type (hotel, boutique, resort, Airbnb, hostel)
- price_per_night (estimated)
- rating (out of 5)
- location_description (1 sentence about the area)
- why (why this matches their needs)
- amenities (top 4-5 amenities)
- best_for (couples, families, solo, business)
- booking_tip (a money-saving tip)

Include a "top_pick" with your #1 recommendation. Respond in JSON only.`,

  occasion: `You are a professional event planner. Given the user's occasion details, provide a complete plan:
- theme_suggestions (2-3 theme ideas with name and description)
- venue_ideas (2-3 venue suggestions with name, type, capacity, price_range)
- food_and_drinks (menu suggestions with appetizers, mains, desserts, drinks)
- activities (3-5 activity/entertainment ideas)
- timeline (a suggested timeline for the event)
- budget_breakdown (venue, food, decorations, entertainment, total_estimate)
- decoration_ideas (3-4 decoration suggestions)
- pro_tips (2-3 expert tips)

Respond in JSON only.`,

  custom: `You are a versatile lifestyle planning assistant. Given the user's request, provide detailed, actionable recommendations in a structured JSON format. Include at minimum:
- summary (2-3 sentence overview)
- recommendations (array of 3-5 options, each with name, description, why, price_range)
- top_pick (your #1 recommendation)
- tips (3-5 helpful tips)
- budget_estimate (if applicable)

Respond in JSON only.`
};

// ===== POST /api/planner/generate — Generate AI plan =====
router.post('/generate', authMiddleware, async (req, res) => {
  try {
    const { type, preferences } = req.body;

    if (!type || !preferences) {
      return res.status(400).json({ error: 'Type and preferences are required' });
    }

    const validTypes = Object.keys(SYSTEM_PROMPTS);
    if (!validTypes.includes(type)) {
      return res.status(400).json({ error: `Invalid type. Must be one of: ${validTypes.join(', ')}` });
    }

    // Build user message from preferences
    const userMessage = buildUserMessage(type, preferences);

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: SYSTEM_PROMPTS[type] },
        { role: 'user', content: userMessage }
      ],
      temperature: 0.8,
      max_tokens: 2000,
      response_format: { type: 'json_object' }
    });

    const resultText = completion.choices[0].message.content;
    let result;
    try {
      result = JSON.parse(resultText);
    } catch {
      result = { raw: resultText };
    }

    // Generate a title
    const title = generateTitle(type, preferences);

    // Save to database
    const saved = await db.query(
      `INSERT INTO plans (user_id, type, title, input, result)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, type, title, result, is_favorite, created_at`,
      [req.user.id, type, title, JSON.stringify(preferences), JSON.stringify(result)]
    );

    res.json({
      plan: saved.rows[0]
    });
  } catch (error) {
    console.error('Planner generate error:', error.message);
    console.error('Planner generate stack:', error.stack);
    console.error('Planner generate full:', JSON.stringify(error, Object.getOwnPropertyNames(error)));
    res.status(500).json({ error: `Failed to generate plan: ${error.message}` });
  }
});

// ===== GET /api/planner/plans — Get user's saved plans =====
router.get('/plans', authMiddleware, async (req, res) => {
  try {
    const { type, status, limit = 20, offset = 0 } = req.query;

    let query = `SELECT id, type, title, input, result, is_favorite, status, created_at
                 FROM plans WHERE user_id = $1`;
    const params = [req.user.id];
    let paramIndex = 2;

    if (type) {
      query += ` AND type = $${paramIndex++}`;
      params.push(type);
    }
    if (status) {
      query += ` AND status = $${paramIndex++}`;
      params.push(status);
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await db.query(query, params);

    // Get total count
    let countQuery = `SELECT COUNT(*) FROM plans WHERE user_id = $1`;
    const countParams = [req.user.id];
    if (type) countQuery += ` AND type = '${type}'`;
    if (status) countQuery += ` AND status = '${status}'`;
    const countResult = await db.query(countQuery, countParams);

    res.json({
      plans: result.rows,
      total: parseInt(countResult.rows[0].count),
    });
  } catch (error) {
    console.error('Get plans error:', error);
    res.status(500).json({ error: 'Failed to fetch plans' });
  }
});

// ===== GET /api/planner/plans/:id — Get a single plan =====
router.get('/plans/:id', authMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT * FROM plans WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Plan not found' });
    }
    res.json({ plan: result.rows[0] });
  } catch (error) {
    console.error('Get plan error:', error);
    res.status(500).json({ error: 'Failed to fetch plan' });
  }
});

// ===== PUT /api/planner/plans/:id/favorite — Toggle favorite =====
router.put('/plans/:id/favorite', authMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `UPDATE plans SET is_favorite = NOT is_favorite WHERE id = $1 AND user_id = $2 RETURNING id, is_favorite`,
      [req.params.id, req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Plan not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Favorite error:', error);
    res.status(500).json({ error: 'Failed to update favorite' });
  }
});

// ===== DELETE /api/planner/plans/:id — Delete a plan =====
router.delete('/plans/:id', authMiddleware, async (req, res) => {
  try {
    await db.query(
      `DELETE FROM plans WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.user.id]
    );
    res.json({ success: true });
  } catch (error) {
    console.error('Delete plan error:', error);
    res.status(500).json({ error: 'Failed to delete plan' });
  }
});

// ===== HELPERS =====
function buildUserMessage(type, prefs) {
  switch (type) {
    case 'dinner':
    case 'lunch':
      return `Plan a ${type} with these preferences:
- Location/City: ${prefs.location || 'not specified'}
- Cuisine preference: ${prefs.cuisine || 'any'}
- Budget: ${prefs.budget || 'moderate'}
- Number of people: ${prefs.people || 2}
- Dietary restrictions: ${prefs.dietary || 'none'}
- Occasion: ${prefs.occasion || 'casual'}
- Vibe/atmosphere: ${prefs.vibe || 'any'}
${prefs.notes ? `- Additional notes: ${prefs.notes}` : ''}`;

    case 'trip':
      return `Plan a trip with these preferences:
- Destination: ${prefs.destination || 'surprise me'}
- Duration: ${prefs.duration || '3 days'}
- Budget: ${prefs.budget || 'moderate'}
- Number of travelers: ${prefs.people || 2}
- Travel style: ${prefs.style || 'balanced'}
- Interests: ${prefs.interests || 'sightseeing, food, culture'}
- Accommodation preference: ${prefs.accommodation || 'hotel'}
- Starting from: ${prefs.origin || 'not specified'}
${prefs.notes ? `- Additional notes: ${prefs.notes}` : ''}`;

    case 'hotel':
      return `Find hotel/accommodation recommendations:
- Location/City: ${prefs.location || 'not specified'}
- Check-in: ${prefs.checkin || 'flexible'}
- Check-out: ${prefs.checkout || 'flexible'}
- Budget per night: ${prefs.budget || 'moderate'}
- Number of guests: ${prefs.people || 2}
- Type preference: ${prefs.type || 'any'}
- Must-have amenities: ${prefs.amenities || 'wifi, clean'}
- Purpose: ${prefs.purpose || 'leisure'}
${prefs.notes ? `- Additional notes: ${prefs.notes}` : ''}`;

    case 'occasion':
      return `Plan an event/occasion:
- Type of occasion: ${prefs.occasion_type || 'celebration'}
- Number of guests: ${prefs.people || 10}
- Budget: ${prefs.budget || 'moderate'}
- Location/City: ${prefs.location || 'not specified'}
- Date/Time: ${prefs.date || 'flexible'}
- Age group: ${prefs.age_group || 'adults'}
- Indoor/Outdoor: ${prefs.setting || 'either'}
- Special requirements: ${prefs.requirements || 'none'}
${prefs.notes ? `- Additional notes: ${prefs.notes}` : ''}`;

    case 'custom':
      return prefs.prompt || prefs.description || JSON.stringify(prefs);

    default:
      return JSON.stringify(prefs);
  }
}

function generateTitle(type, prefs) {
  switch (type) {
    case 'dinner':
      return `Dinner${prefs.cuisine ? ` — ${prefs.cuisine}` : ''}${prefs.location ? ` in ${prefs.location}` : ''}`;
    case 'lunch':
      return `Lunch${prefs.cuisine ? ` — ${prefs.cuisine}` : ''}${prefs.location ? ` in ${prefs.location}` : ''}`;
    case 'trip':
      return `Trip to ${prefs.destination || 'Explore'}${prefs.duration ? ` (${prefs.duration})` : ''}`;
    case 'hotel':
      return `Hotels in ${prefs.location || 'Search'}`;
    case 'occasion':
      return `${prefs.occasion_type || 'Event'} for ${prefs.people || '?'} people`;
    case 'custom':
      return (prefs.title || prefs.prompt || 'Custom Plan').substring(0, 100);
    default:
      return `${type} Plan`;
  }
}

module.exports = router;
