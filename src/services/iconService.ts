import { GoogleGenAI } from "@google/genai";

export const generateAppIcon = async () => {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        {
          text: "A professional square app icon for 'Agro Mifugo', a digital marketplace for agriculture and livestock in Tanzania. The icon features a friendly cow, a tilapia fish, and fresh crops like corn and tomatoes in a vibrant green field under a bright sun. A modern tractor is visible in the background. The text 'AGRO MIFUGO' is clearly displayed in a bold, clean font. High quality, vibrant colors, vector style, flat design, 1:1 aspect ratio.",
        },
      ],
    },
    config: {
      imageConfig: {
        aspectRatio: "1:1"
      }
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  return null;
};
