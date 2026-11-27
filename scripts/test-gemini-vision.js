import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const key = process.env.GEMINI_API_KEY;

async function runTest() {
  const imgPath = 'C:/Users/trish/.gemini/antigravity/brain/b0b86989-d4bc-492f-b539-a944ce835aab/.user_uploaded/media_1793863960121_4eeed44a.jpg';
  const imgBase64 = fs.readFileSync(imgPath).toString('base64');

  const prompt = `You are an expert Indian agronomist and plant pathologist. 
Analyze this uploaded field photo taken in India. 
Identify the primary issue (disease, pest, or environmental/abiotic condition like waterlogging/frost/drought). 
Return strictly valid JSON with this structure:
{
  "diseaseName": "Name of the issue or condition",
  "scientificName": "Scientific or causal agent name",
  "crop": "Crop name",
  "confidenceScore": 92,
  "severity": "Critical",
  "visualSymptoms": ["Symptom 1", "Symptom 2"],
  "favorableConditions": "Conditions leading to this",
  "immediateChemicalAction": ["Immediate practical steps / sprays with dosage"],
  "organicRemedy": ["Organic or biological remedy"],
  "culturalPrevention": ["Cultural prevention and field management"]
}`;

  console.log('Sending photo to Gemini Vision API...');
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${key}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: 'image/jpeg',
                data: imgBase64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        response_mime_type: 'application/json',
      },
    }),
  });

  const data = await res.json();
  console.log('HTTP Status:', res.status);
  if (!res.ok) {
    console.error('Error Details:', JSON.stringify(data));
    return;
  }

  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  console.log('\n--- REAL GEMINI VISION DIAGNOSIS OUTPUT ---');
  console.log(rawText);
  console.log('-------------------------------------------\n');
}

runTest().catch(console.error);
