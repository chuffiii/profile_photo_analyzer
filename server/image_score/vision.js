import { GoogleGenAI } from "@google/genai";
import sharp from "sharp";

let ai;
function getClient() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing. Check server/.env");
  }
  ai ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return ai;
}

const SYSTEM = `You are a photo-quality analyst for a dating app. Describe ONLY the photo's
technical and presentation qualities. NEVER rate attractiveness, looks, age, gender, race,
skin tone, body, or background of the person. NEVER identify anyone. Religious or cultural
head coverings, prescription glasses, beards and disability aids are NOT problems.
Return ONLY valid JSON, no markdown, matching exactly:
{
 "faceCount": number,
 "faceVisibility": 0-10 (face unobstructed, reasonably large in frame, clear),
 "eyeContact": 0-10 (looking at camera / eyes visible),
 "expression": 0-10 (natural, warm, approachable),
 "composition": 0-10 (framing, crop, subject placement, not cut off),
 "backgroundCleanliness": 0-10 (uncluttered, not distracting),
 "authenticity": 0-10 (looks natural, recent, not over-filtered, not stock/screenshot),
 "groupPhoto": boolean,
 "heavilyFiltered": boolean,
 "safetyFlags": string[] (e.g. "nudity","violence","weapons","watermark_or_text","possible_minor"),
 "strengths": string[] (max 4, about the photo only),
 "weaknesses": string[] (max 4, about the photo only)
}`;

export async function askVision(buf) {
  const small = await sharp(buf)
    .rotate()
    .resize(1280, 1280, { fit: "inside" })
    .jpeg({ quality: 85 })
    .toBuffer();

  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await getClient().models.generateContent({
      model: "gemini-3.5-flash-lite", 
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType: "image/jpeg", data: small.toString("base64") } }, //smal:processed image
            { text: "Analyze this profile photo. JSON only." },
          ],
        },
      ],
      config: {
        systemInstruction: SYSTEM,
        responseMimeType: "application/json",
      },
    });

    try {
      const text = response.text.replace(/```json|```/g, "").trim();
      return JSON.parse(text);
    } catch {
      // invalid JSON: loop and retry once
    }
  }
  throw new Error("Vision model returned invalid JSON");
}