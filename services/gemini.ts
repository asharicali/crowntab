import { GoogleGenAI, Type } from "@google/genai";

// Fix: Use process.env.API_KEY directly as required by guidelines
const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateContestantIntroduction = async (name: string, context: string) => {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Write a sophisticated, short, and elegant stage introduction for a pageant contestant named ${name}. Context: ${context}. Keep it to 2-3 sentences max.`,
    });
    return response.text;
  } catch (error) {
    console.error("AI Generation Error", error);
    return "Introduction not available.";
  }
};

export const analyzeJudgeFeedback = async (contestantName: string, scores: any[], criteriaNames: string[]) => {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Based on the following performance data for ${contestantName} in a pageant:
      Scores: ${JSON.stringify(scores)}
      Criteria: ${criteriaNames.join(', ')}
      
      Provide a constructive summary of their performance and identify their strongest areas.`,
      config: {
        thinkingConfig: { thinkingBudget: 0 }
      }
    });
    return response.text;
  } catch (error) {
    return "Feedback analysis unavailable.";
  }
};

export const generateContestantAvatar = async (description: string) => {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: `A professional, high-end pageant headshot, studio lighting, elegant atmosphere, glamorous: ${description}`,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
        },
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image data returned");
  } catch (error) {
    console.error("AI Image Generation Error", error);
    throw error;
  }
};