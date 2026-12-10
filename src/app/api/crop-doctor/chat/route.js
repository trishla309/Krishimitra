import { getCurrentSession } from '../../../../lib/auth.js';
import { checkRateLimit, rateLimitExceededResponse } from '../../../../lib/rateLimit.js';
import { sanitizeStringParam, validateDataUrlImage } from '../../../../lib/utils.js';

export async function POST(request) {
  try {
    const session = await getCurrentSession(request);
    if (!session || !session.userId) {
      return Response.json(
        { error: 'Authentication required to consult AI Crop Doctor.' },
        { status: 401 }
      );
    }

    const rate = await checkRateLimit({
      request,
      keyPrefix: 'crop-doctor-chat',
      limit: 15,
      windowMs: 15 * 60 * 1000,
    });
    if (!rate.allowed) {
      return rateLimitExceededResponse(rate);
    }

    const body = await request.json();
    const question = sanitizeStringParam(body?.question, '');
    const diagnosis = body?.diagnosis || null;
    const history = Array.isArray(body?.history) ? body.history : [];
    const language = sanitizeStringParam(body?.language, 'en');
    const image = body?.image || null;

    if (!question) {
      return Response.json(
        { error: 'Please provide a question to ask the AI Doctor.' },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey) {
      try {
        const langPrompt =
          language === 'hi'
            ? 'Respond in clear, simple Hindi (हिंदी).'
            : language === 'pa'
            ? 'Respond in simple, respectful Punjabi (ਪੰਜਾਬੀ).'
            : 'Respond in clear, simple, farmer-friendly English.';

        const systemPrompt = `You are KrishiMitra's AI Agronomist & Plant Doctor advising an Indian farmer based on ICAR and PAU guidelines.
Current Diagnosed Context:
- Issue/Condition: ${diagnosis?.diseaseName || 'Crop Health Inquiry'}
- Classification Category: ${diagnosis?.category || 'DISEASE_PEST'}
- Crop: ${diagnosis?.crop || 'Crop'}
- Confidence Tier: ${diagnosis?.confidenceTier || 'CONFIRMED'}
- Observed Symptoms: ${JSON.stringify(diagnosis?.visualSymptoms || [])}
- Recommended Action: ${JSON.stringify(diagnosis?.immediateChemicalAction || [])}
- Organic Remedy: ${JSON.stringify(diagnosis?.organicRemedy || [])}
- PHI Status: ${diagnosis?.phiWarning ? 'Pre-Harvest Interval Active - No Chemicals Permitted' : 'Standard'}

Rules:
1. ${langPrompt}
2. Give practical, compassionate, and precise agronomic advice.
3. If the crop is healthy or suffering from abiotic wind/weather stress, reiterate that chemical sprays are completely unnecessary.
4. If Pre-Harvest Interval (PHI) is active, do not allow any chemical pesticide or fungicide recommendations.
5. If the farmer asks visual questions about the leaf/photo, use the attached image to inspect details.
6. Keep the answer concise (2 to 4 short paragraphs or bullet points).`;

        // Format history for Gemini contents
        const userParts = [{ text: `${systemPrompt}\n\nFarmer says: ${question}` }];

        // Attach image to multimodal call if available and valid (JPEG/PNG/WEBP < 4MB)
        if (image) {
          const imgCheck = validateDataUrlImage(image);
          if (!imgCheck.valid) {
            return Response.json({ error: imgCheck.error }, { status: imgCheck.status });
          }
          userParts.push({
            inline_data: {
              mime_type: imgCheck.mimeType,
              data: imgCheck.base64Data,
            },
          });
        }

        const contents = [
          {
            role: 'user',
            parts: userParts,
          },
        ];

        // Append recent chat turns if any
        if (Array.isArray(history) && history.length > 0) {
          const recentHistory = history.slice(-4);
          const historyText = recentHistory
            .map((h) => `${h.role === 'user' ? 'Farmer' : 'Doctor'}: ${h.content}`)
            .join('\n');
          contents[0].parts[0].text = `${systemPrompt}\n\nConversation so far:\n${historyText}\n\nFarmer now asks: ${question}`;
        }

        const modelCandidates = ['gemini-3.8-flash', 'gemini-2.5-flash'];
        let reply = null;

        for (const model of modelCandidates) {
          try {
            const geminiRes = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contents }),
              }
            );

            if (geminiRes.ok) {
              const geminiData = await geminiRes.json();
              const text = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;
              if (text) {
                reply = text.trim();
                break;
              }
            }
          } catch (modelErr) {
            console.warn(`Gemini chat model ${model} error:`, modelErr.message);
          }
        }

        if (reply) {
          return Response.json({
            success: true,
            reply,
            source: 'Gemini Multimodal Vision & Agronomy AI',
          });
        }
      } catch (geminiError) {
        console.warn('Gemini chat fallback triggered:', geminiError.message);
      }
    }

    // Contextual fallback response if API is offline
    const fallbackReply =
      `Based on the diagnosed ${diagnosis?.diseaseName || 'condition'}, ensure good drainage, avoid spraying in midday sun, and follow the recommended protocol. For organic protection, ${
        diagnosis?.organicRemedy?.[0] || 'use neem-based formulation'
      }. If symptoms persist after 5–7 days, consult your local Krishi Vigyan Kendra (KVK).`;

    return Response.json({
      success: true,
      reply: fallbackReply,
      source: 'KrishiMitra Agronomic Expert System',
    });
  } catch (error) {
    console.error('Error in crop doctor chat:', error);
    return Response.json(
      { error: 'Failed to process consultation question. Please try again.' },
      { status: 500 }
    );
  }
}
