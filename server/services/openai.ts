import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function summarizeContent(content: string, title?: string | null): Promise<string> {
  try {
    const prompt = `Please provide a concise summary of the following webpage content${title ? ` titled "${title}"` : ''}. Focus on the main points and key information. Keep the summary between 100-200 words:

${content.slice(0, 4000)}`; // Limit content to avoid token limits

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are a helpful assistant that creates concise, informative summaries of webpage content. Focus on the main points and key information."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      max_tokens: 300,
      temperature: 0.3
    });

    return response.choices[0].message.content || "Failed to generate summary";
  } catch (error) {
    console.error('Error generating summary:', error);
    throw new Error(`Failed to generate content summary: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}