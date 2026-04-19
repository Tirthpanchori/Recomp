import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY')

const FOOD_ANALYSIS_PROMPT = `
You are a nutrition expert analyzing a food photo.
Return ONLY valid JSON, no markdown, no explanation.
Format:
{
  "foods": [
    {
      "name": "food name in English",
      "estimated_grams": 150,
      "calories": 180,
      "protein_g": 8.5,
      "carbs_g": 22.0,
      "fat_g": 6.0,
      "fiber_g": 2.5
    }
  ],
  "confidence": "high|medium|low",
  "notes": "any important notes about the estimation"
}

Rules:
- If multiple foods are on the plate, list each separately
- For Indian dishes (dal, roti, rice, sabzi, etc.), use standard home-cooked portion estimates
- Estimate weight based on visual plate size cues
- If you cannot identify a food with reasonable confidence, set confidence to "low" and note it
- Never return null values — use 0 if unknown
`;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { imageBase64 } = await req.json()

    if (!imageBase64) {
      console.error("No imageBase64 received")
      return new Response(JSON.stringify({ error: 'Image is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    if (!GEMINI_API_KEY) {
      console.error("GEMINI_API_KEY is missing from environment")
      return new Response(JSON.stringify({ error: 'GEMINI_API_KEY not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    console.log("Sending request to Gemini API...")
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: FOOD_ANALYSIS_PROMPT },
              {
                inlineData: {
                  mimeType: 'image/jpeg',
                  data: imageBase64
                }
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.2,
        }
      })
    });

    const data = await response.json()

    if (!response.ok) {
      console.error("Gemini API Error details:", data)
      throw new Error(`Gemini API Error: ${data.error?.message || response.statusText}`)
    }

    if (!data.candidates || data.candidates.length === 0) {
      console.error("No candidates in Gemini response:", data)
      throw new Error("No analysis returned from Gemini")
    }

    let textResponse = data.candidates[0].content.parts[0].text;
    console.log("Gemini Raw Response:", textResponse);
    
    // Sometimes Gemini wraps JSON in markdown blocks despite instructions
    textResponse = textResponse.replace(/```json/gi, '').replace(/```/g, '').trim();
    
    const parsedJson = JSON.parse(textResponse);

    return new Response(JSON.stringify(parsedJson), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error("Edge Function Error:", error)
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
