const TONE_PROMPT_INSTRUCTIONS: Record<string, string> = {
  'cold-outreach':
    "Rewrite this as a cold outreach email that is professional, engaging, builds rapport quickly, and includes a clear value proposition. Keep it concise and respectful of the recipient's time.",
  'follow-up':
    'Rewrite this as a follow-up email that is polite, maintains positive tone, references previous communication naturally, and includes a gentle call-to-action without being pushy.',
  'complaint-response':
    'Rewrite this as a complaint response that shows empathy, acknowledges the issue sincerely, takes responsibility where appropriate, and offers a clear path to resolution. Maintain professionalism while being warm.',
  'thank-you':
    "Rewrite this as a thank you email that expresses genuine appreciation, is specific about what you're grateful for, feels personal rather than generic, and maintains appropriate warmth.",
  'general-professional':
    'Rewrite this as a professional business email that is clear, respectful, well-structured, and appropriate for workplace communication.',
  'linkedin-post':
    'Rewrite this as a LinkedIn post that is professional yet engaging, includes a strong hook, provides value or insight, and encourages professional discussion. Use appropriate formatting with line breaks for readability.',
  'twitter-thread':
    'Rewrite this as a Twitter/X thread. Start with a compelling hook tweet, break complex ideas into digestible tweets, use numbered structure if helpful, and end with a strong conclusion or call-to-action.',
  'blog-intro':
    "Rewrite this as a blog introduction that hooks readers immediately, clearly previews what they'll learn, establishes why it matters, and creates momentum to keep reading. Use an engaging, conversational tone.",
  'product-description':
    'Rewrite this as a product description that focuses on benefits over features, addresses customer pain points, uses vivid and sensory language, and includes a clear value proposition. Make it persuasive but authentic.',
  'general-content':
    'Rewrite this as clear, engaging content that is easy to read, well-structured, and appropriate for general audiences. Maintain a balanced, informative tone.',
  'break-bad-news':
    'Rewrite this to deliver difficult news with compassion and sensitivity. Lead with empathy, be direct but gentle, acknowledge the impact, and offer support or next steps where appropriate. Avoid corporate-speak.',
  'sound-confident':
    'Rewrite this to sound more confident and assertive. Remove hedging language, use active voice, be direct and clear in your statements, but maintain respect and professionalism.',
  'simplify-jargon':
    'Rewrite this to simplify technical jargon and make it accessible to non-experts. Replace complex terms with plain language, use analogies where helpful, and explain concepts clearly without condescension.',
  'more-approachable':
    'Rewrite this to be more approachable and friendly. Use conversational language, add warmth, make it feel more personal, and reduce formality while maintaining professionalism.',
  'general-clarity':
    'Rewrite this for maximum clarity. Use simple, direct language, organize ideas logically, remove ambiguity, and ensure the message is easy to understand.',
  neutral:
    'Rewrite this in a neutral, balanced tone that is objective and clear without leaning toward formal or casual.',
  professional:
    'Rewrite this in a professional, formal tone suitable for business communication.',
  friendly:
    'Rewrite this in a friendly, warm tone that feels personable and approachable.',
  concise:
    'Rewrite this to be concise and brief, removing unnecessary words while preserving the core message.',
};

export function getTonePromptInstruction(tone: string): string | undefined {
  return TONE_PROMPT_INSTRUCTIONS[tone];
}
