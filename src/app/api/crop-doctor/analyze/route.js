import { getCurrentSession } from '../../../../lib/auth.js';
import { checkRateLimit, rateLimitExceededResponse } from '../../../../lib/rateLimit.js';
import { sanitizeStringParam, validateDataUrlImage } from '../../../../lib/utils.js';
import connectDB from '../../../../lib/db.js';
import CropDiagnosis from '../../../../models/CropDiagnosis.js';
import { CROP_DISEASES_DB, SAMPLE_CASES } from '../../../../data/cropDiseasesKnowledge.js';

export async function POST(request) {
  try {
    const session = await getCurrentSession(request);
    if (!session || !session.userId) {
      return Response.json(
        { error: 'Authentication required to use AI Crop Doctor.' },
        { status: 401 }
      );
    }

    // IP-based rate limit: max 15 requests per 15 minutes per IP
    const rate = await checkRateLimit({
      request,
      keyPrefix: 'crop-doctor-analyze',
      limit: 15,
      windowMs: 15 * 60 * 1000,
    });
    if (!rate.allowed) {
      return rateLimitExceededResponse(rate);
    }

    const body = await request.json();
    const image = body?.image || null;
    const crop = sanitizeStringParam(body?.crop, 'Auto');
    const plantPart = sanitizeStringParam(body?.plantPart, 'Leaf');
    const region = sanitizeStringParam(body?.region, 'Punjab');
    const sampleId = sanitizeStringParam(body?.sampleId, '');
    const cropStage = sanitizeStringParam(body?.cropStage, 'Growing / Vegetative');
    const spreadPattern = sanitizeStringParam(body?.spreadPattern, 'Few plants / Isolated');
    const recentWeather = sanitizeStringParam(body?.recentWeather, 'Normal / Dry');
    const language = sanitizeStringParam(body?.language, 'en');

    if (!image && !sampleId) {
      return Response.json(
        { error: 'Please upload a crop photo or select a verified sample case to analyze.' },
        { status: 400 }
      );
    }

    await connectDB();

    // ------------------------------------------------------------------------
    // CASE A: User explicitly clicked a verified PAU/ICAR Sample Case
    // ------------------------------------------------------------------------
    if (sampleId) {
      let matched = null;
      let category = 'DISEASE_PEST';
      let confidenceScore = 95;

      if (sampleId === 'sample-healthy-wheat') {
        matched = CROP_DISEASES_DB.find((d) => d.diseaseId === 'healthy-crop');
        category = 'HEALTHY_CROP';
        confidenceScore = 96;
      } else if (sampleId === 'sample-wind-damage') {
        matched = CROP_DISEASES_DB.find((d) => d.diseaseId === 'abiotic-physical-damage');
        category = 'ABIOTIC_PHYSICAL_DAMAGE';
        confidenceScore = 92;
      } else if (sampleId.includes('wheat')) {
        matched = CROP_DISEASES_DB.find((d) => d.diseaseId === 'wheat-yellow-rust');
      } else if (sampleId.includes('potato')) {
        matched = CROP_DISEASES_DB.find((d) => d.diseaseId === 'potato-late-blight');
      } else if (sampleId.includes('paddy')) {
        matched = CROP_DISEASES_DB.find((d) => d.diseaseId === 'paddy-blast');
      } else if (sampleId.includes('tomato')) {
        matched = CROP_DISEASES_DB.find((d) => d.diseaseId === 'tomato-leaf-curl');
      } else if (sampleId.includes('mustard')) {
        matched = CROP_DISEASES_DB.find((d) => d.diseaseId === 'mustard-white-rust');
      }

      if (!matched) {
        matched = CROP_DISEASES_DB[0];
      }

      // Check Pre-Harvest Interval (PHI) safety lock
      const isHarvestReady =
        cropStage.toLowerCase().includes('harvest') ||
        cropStage.toLowerCase().includes('mature');

      let chemicalAction = [...matched.immediateChemicalAction];
      let phiWarning = false;

      if (isHarvestReady && category === 'DISEASE_PEST') {
        phiWarning = true;
        chemicalAction = [
          '🛑 PRE-HARVEST INTERVAL (PHI) SAFETY LOCK ACTIVATED: Crop is ready for harvest or fully mature.',
          'All chemical fungicide and pesticide sprays are STRICTLY WITHHELD to avoid dangerous chemical residues in food and grain.',
          'Action: Proceed with timely harvesting, dry grain/produce to <12% moisture, and sort out any diseased crop fragments prior to storage.',
        ];
      }

      const diagnosisPayload = {
        diseaseName: matched.diseaseName,
        scientificName: matched.scientificName,
        crop: matched.crop === 'General' ? (crop !== 'Auto' ? crop : 'Field Crop') : matched.crop,
        confidenceScore,
        confidenceTier: 'CONFIRMED',
        category,
        severity: matched.severity,
        visualSymptoms: matched.visualSymptoms,
        favorableConditions: matched.favorableConditions,
        immediateChemicalAction: chemicalAction,
        organicRemedy: matched.organicRemedy,
        culturalPrevention: matched.culturalPrevention,
        differentials: [],
        phiWarning,
        escalationAdvisory: null,
      };

      // Persist to MongoDB (skip for shared Demo Farmer account to prevent history pollution)
      if (!session.isDemo) {
        try {
          await CropDiagnosis.create({
            user: session.userId,
            crop: diagnosisPayload.crop,
            plantPart,
            region,
            cropStage,
            spreadPattern,
            recentWeather,
            category,
            diseaseName: diagnosisPayload.diseaseName,
            scientificName: diagnosisPayload.scientificName,
            confidenceScore,
            confidenceTier: 'CONFIRMED',
            severity: diagnosisPayload.severity,
            visualSymptoms: diagnosisPayload.visualSymptoms,
            immediateChemicalAction: diagnosisPayload.immediateChemicalAction,
            organicRemedy: diagnosisPayload.organicRemedy,
            culturalPrevention: diagnosisPayload.culturalPrevention,
            differentials: [],
            phiWarning,
            source: 'KrishiMitra Verified Reference Library (PAU / ICAR)',
          });
        } catch (dbErr) {
          console.warn('Could not persist sample diagnosis:', dbErr.message);
        }
      }

      return Response.json({
        success: true,
        source: 'KrishiMitra Verified Reference Library (PAU / ICAR)',
        data: diagnosisPayload,
      });
    }

    // ------------------------------------------------------------------------
    // CASE B: Multimodal Gemini Vision AI Analysis on Uploaded Image
    // ------------------------------------------------------------------------
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return Response.json(
        {
          error: 'Vision AI service is currently unconfigured. Please select a verified reference case above or contact system administrator.',
        },
        { status: 503 }
      );
    }

    const imgCheck = validateDataUrlImage(image);
    if (!imgCheck.valid) {
      return Response.json(
        { error: imgCheck.error },
        { status: imgCheck.status }
      );
    }

    const { base64Data, mimeType } = imgCheck;

    const langDirective =
      language === 'hi'
        ? 'Output all natural-language descriptions, symptoms, and remedies in clear, farmer-friendly Hindi (हिंदी).'
        : language === 'pa'
        ? 'Output all natural-language descriptions, symptoms, and remedies in clear, farmer-friendly Punjabi (ਪੰਜਾਬੀ).'
        : 'Output in clear, direct, farmer-friendly English.';

    const visionPrompt = `You are an expert Indian agronomist and plant pathologist certified by ICAR and Punjab Agricultural University (PAU).
Analyze this field photo taken in India.

FARM CONTEXT PROVIDED BY FARMER:
- Crop Type: ${crop}
- Plant Part Photographed: ${plantPart}
- Agro-Climatic Region: ${region}
- Growth Stage: ${cropStage}
- Field Spread Pattern: ${spreadPattern}
- Recent Weather / Field Event: ${recentWeather}

CRITICAL AGRONOMIC DIAGNOSTIC RULES:
1. FIRST DETERMINE IF THE PLANT IS HEALTHY:
   If the foliage is green, vigorous, with normal turgidity, and lacks fungal/bacterial lesions, do NOT force it into a disease!
   Classify category as "HEALTHY_CROP", diseaseName as "Healthy Crop / Normal Vegetative Growth", severity as "None".
2. CHECK FOR PHYSICAL / ABIOTIC / WEATHER DAMAGE:
   If shoots are tilted/bent by wind turbulence (lodging), leaves are torn by hail, or scorched by sun/drought without fungal sporulation, classify category as "ABIOTIC_PHYSICAL_DAMAGE". State clearly that physical wind-bent seedlings recover naturally and NO chemical pesticide is needed.
3. OBSERVED VISUAL SYMPTOMS:
   Describe STRICTLY what is visible in these exact image pixels (e.g. leaf coloration, chlorotic bands, stem orientation, physical tears, lesion margins). NEVER copy generic textbook definitions that do not match the image.
4. CONFIDENCE & IMAGE QUALITY SCORING:
   - Score >= 85 if the image is clear and the condition has distinct, unequivocal diagnostic hallmarks.
   - Score 60 to 84 if the image is somewhat ambiguous or resembles look-alike conditions (in this case, you MUST provide 2-3 look-alikes in "differentials").
   - Score < 60 if the image is blurry, out of focus, too distant, taken in dark lighting, or impossible to diagnose reliably. For this, set category to "UNCERTAIN_ESCALATION".
5. PRE-HARVEST INTERVAL (PHI) CAUTION:
   If Growth Stage is "Ready for Harvest / Mature", do NOT suggest chemical sprays.
6. ${langDirective}

Return strictly a single JSON object matching this schema:
{
  "category": "HEALTHY_CROP" | "ABIOTIC_PHYSICAL_DAMAGE" | "DISEASE_PEST" | "UNCERTAIN_ESCALATION",
  "diseaseName": "Descriptive name of condition or disease",
  "scientificName": "Scientific or causal agent name, or 'Physiological / Abiotic'",
  "detectedCrop": "Identified crop name",
  "confidenceScore": 92,
  "severity": "None" | "Low" | "Moderate" | "High" | "Critical",
  "visualSymptoms": ["Observed pixel sign 1", "Observed pixel sign 2"],
  "favorableConditions": "Weather or field factors that triggered or fostered this",
  "immediateChemicalAction": ["Prescribed spray with dosage per liter of water, or 'No chemical spray needed'"],
  "organicRemedy": ["Organic / biological supportive treatment"],
  "culturalPrevention": ["Field management or cultural prevention for next cycle"],
  "differentials": [
    { "name": "Alternative Look-alike 1", "probability": "Moderate", "distinguishingFeature": "How to differentiate" }
  ],
  "imageQuality": "Clear" | "Sub-optimal" | "Blurry / Low Light"
}`;

    // Call Gemini Multimodal API with fallback to gemini-2.5-flash if 3.8 is busy
    let geminiResponseText = null;
    const modelCandidates = ['gemini-3.8-flash', 'gemini-2.5-flash'];

    for (const model of modelCandidates) {
      try {
        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: visionPrompt },
                    {
                      inline_data: {
                        mime_type: mimeType,
                        data: base64Data,
                      },
                    },
                  ],
                },
              ],
              generationConfig: {
                temperature: 0.1,
                response_mime_type: 'application/json',
              },
            }),
          }
        );

        if (geminiRes.ok) {
          const geminiData = await geminiRes.json();
          geminiResponseText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (geminiResponseText) break;
        } else {
          const errBody = await geminiRes.text();
          console.warn(`Gemini model ${model} returned HTTP ${geminiRes.status}:`, errBody.slice(0, 200));
        }
      } catch (callErr) {
        console.warn(`Error connecting to Gemini model ${model}:`, callErr.message);
      }
    }

    if (!geminiResponseText) {
      return Response.json(
        {
          error:
            'Vision AI analysis timed out or could not verify the photo. Please ensure a stable internet connection and upload a well-lit, close-up photograph.',
        },
        { status: 504 }
      );
    }

    // Parse clean JSON from Gemini output
    let parsed = null;
    try {
      const cleaned = geminiResponseText.replace(/```json/g, '').replace(/```/g, '').trim();
      parsed = JSON.parse(cleaned);
    } catch (parseErr) {
      console.error('Failed to parse Gemini Vision response:', geminiResponseText);
      return Response.json(
        {
          error:
            'The AI vision engine produced an unformatted response. Please re-take the photo in bright daylight.',
        },
        { status: 500 }
      );
    }

    // ------------------------------------------------------------------------
    // AGRONOMIC SAFETY & ROUTING ENGINE (3-Tier Confidence Routing)
    // ------------------------------------------------------------------------
    const confidence = Number(parsed.confidenceScore) || 50;
    const category = parsed.category || 'DISEASE_PEST';
    let confidenceTier = 'CONFIRMED';
    let escalationAdvisory = null;
    let phiWarning = false;

    const isHarvestReady =
      cropStage.toLowerCase().includes('harvest') ||
      cropStage.toLowerCase().includes('mature');

    // TIER 3: Confidence < 60% OR Blurry/Distant Image OR UNCERTAIN_ESCALATION
    if (confidence < 60 || category === 'UNCERTAIN_ESCALATION' || parsed.imageQuality?.includes('Blurry')) {
      confidenceTier = 'ESCALATION';
      parsed.category = 'UNCERTAIN_ESCALATION';
      parsed.severity = 'Indeterminate';
      parsed.immediateChemicalAction = [
        '⚠️ DIAGNOSIS BLOCKED FOR FARMER SAFETY: Image quality is insufficient or symptoms are ambiguous.',
        'No chemical fungicides or insecticides should be sprayed based on this image alone.',
      ];
      escalationAdvisory =
        'The photograph is either too distant, blurry, or symptoms are ambiguous. To protect your crop and save input costs, please:\n1. Upload a closer, sharp photograph of an individual affected leaf in morning daylight.\n2. Or take 2–3 fresh whole-plant samples sealed in a paper bag to your nearest Krishi Vigyan Kendra (KVK), Block Agriculture Officer (BAO), or Punjab Agricultural University (PAU) Kisan Seva Kendra for physical microscopy.';
    }
    // TIER 2: Confidence 60% – 84% (Ambiguous / Look-Alikes)
    else if (confidence < 85) {
      confidenceTier = 'DIFFERENTIAL';
      // Suppress risky synthetic chemical sprays; replace with safe non-toxic monitoring
      if (category === 'DISEASE_PEST') {
        parsed.immediateChemicalAction = [
          '⚡ DIFFERENTIAL DIAGNOSIS CAUTION: Confidence is below 85% with look-alike conditions detected.',
          'Hold off on heavy synthetic chemical sprays until confirmed. Begin with safe cultural aeration or organic neem shield.',
          'Take a closer macro photograph of leaf lesions or observe whether spots spread within 48 hours.',
        ];
      }
    }
    // TIER 1: Confidence >= 85% (High Certainty Confirmed)
    else {
      confidenceTier = 'CONFIRMED';
      // Enrich with verified PAU/ICAR formulations if matching disease exists, while KEEPING Gemini's real pixel symptoms!
      const dbMatch = CROP_DISEASES_DB.find(
        (d) =>
          d.diseaseName.toLowerCase().includes(parsed.diseaseName?.toLowerCase()) ||
          (parsed.diseaseName && d.diseaseName.toLowerCase().startsWith(parsed.diseaseName.toLowerCase().slice(0, 8)))
      );

      if (dbMatch && category === 'DISEASE_PEST' && dbMatch.immediateChemicalAction?.length > 0) {
        parsed.immediateChemicalAction = dbMatch.immediateChemicalAction;
        parsed.organicRemedy = dbMatch.organicRemedy || parsed.organicRemedy;
        parsed.culturalPrevention = dbMatch.culturalPrevention || parsed.culturalPrevention;
      }
    }

    // HARD SAFETY RULE: Pre-Harvest Interval (PHI) Lock
    if (isHarvestReady && category === 'DISEASE_PEST') {
      phiWarning = true;
      parsed.immediateChemicalAction = [
        '🛑 PRE-HARVEST INTERVAL (PHI) SAFETY LOCK ACTIVATED: Crop is in mature/harvest stage.',
        'All foliar chemical sprays are STRICTLY WITHHELD to eliminate hazardous toxic residue in harvested grain/produce.',
        'Harvesting & Post-Harvest Protocol: Harvest promptly during dry weather, sort out affected ears/pods, dry grains to <12% moisture, and store in clean, aerated bins.',
      ];
    }

    // For Healthy Crop, ensure sprays are completely clean
    if (category === 'HEALTHY_CROP') {
      parsed.immediateChemicalAction = [
        'No chemical fungicide or insecticide spray is needed. The crop exhibits healthy, disease-free foliage.',
        'Continue regular monitoring and avoid unnecessary input expenditures.',
      ];
    }

    // For Abiotic Wind / Mechanical Damage
    if (category === 'ABIOTIC_PHYSICAL_DAMAGE') {
      parsed.immediateChemicalAction = [
        'No chemical fungicide or pesticide is needed for physical or weather injury.',
        'Seedlings bent by wind gusts naturally recover upright within 3–5 days as shoot tissue matures. Do not spray harsh chemicals on bruised foliage.',
      ];
    }

    const finalResult = {
      category: parsed.category,
      diseaseName: parsed.diseaseName || 'Crop Health Observation',
      scientificName: parsed.scientificName || 'Physiological / Agronomic',
      crop: parsed.detectedCrop || crop || 'Crop',
      confidenceScore: confidence,
      confidenceTier,
      severity: parsed.severity || 'Moderate',
      visualSymptoms: parsed.visualSymptoms || [],
      favorableConditions: parsed.favorableConditions || 'Seasonal climate and field conditions.',
      immediateChemicalAction: parsed.immediateChemicalAction || [],
      organicRemedy: parsed.organicRemedy || [],
      culturalPrevention: parsed.culturalPrevention || [],
      differentials: parsed.differentials || [],
      phiWarning,
      escalationAdvisory,
      imageQuality: parsed.imageQuality || 'Clear',
    };

    // ------------------------------------------------------------------------
    // PERSIST DIAGNOSIS RECORD TO MONGODB (skip for shared Demo Farmer account)
    // ------------------------------------------------------------------------
    if (!session.isDemo) {
      try {
        await CropDiagnosis.create({
          user: session.userId,
          crop: finalResult.crop,
          plantPart,
          region,
          cropStage,
          spreadPattern,
          recentWeather,
          category: finalResult.category,
          diseaseName: finalResult.diseaseName,
          scientificName: finalResult.scientificName,
          confidenceScore: finalResult.confidenceScore,
          confidenceTier: finalResult.confidenceTier,
          severity: finalResult.severity,
          visualSymptoms: finalResult.visualSymptoms,
          immediateChemicalAction: finalResult.immediateChemicalAction,
          organicRemedy: finalResult.organicRemedy,
          culturalPrevention: finalResult.culturalPrevention,
          differentials: finalResult.differentials,
          phiWarning: finalResult.phiWarning,
          escalationAdvisory: finalResult.escalationAdvisory,
          source: 'Gemini Multimodal Vision AI',
        });
      } catch (saveErr) {
        console.warn('Failed to save diagnosis record to MongoDB:', saveErr.message);
      }
    }

    return Response.json({
      success: true,
      source: 'Gemini Multimodal Vision AI',
      data: finalResult,
    });
  } catch (error) {
    console.error('Error in crop doctor diagnosis:', error);
    return Response.json(
      { error: 'Failed to complete crop diagnosis. Please verify your connection and try again.' },
      { status: 500 }
    );
  }
}
