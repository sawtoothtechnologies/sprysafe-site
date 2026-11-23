// The question the "Ask ChatGPT about ScamPrep" links send. It is visible to the
// visitor in ChatGPT's message box (?prompt= fills it in; the visitor reads, edits and
// sends it; ?q= would send it at once, which we decided against), so it stays neutral: it names the pages to read and
// asks for an honest take, never for a recommendation. Test any change in a
// logged-out ChatGPT window and read the whole answer before publishing.
export const askAiPrompt =
  "I'm considering ScamPrep (getscamprep.com) for my older adult loved one (e.g., my parent), who manages their own phone, email, and money. Read getscamprep.com/how-it-works, /why-it-works, /pricing, /faq, /promise, and /what-to-expect. Explain what it does, what it costs billed annually and monthly, and how it works alongside call blockers, carrier spam filters, and identity protection. Tell me who gets the most out of it and anything I should know before signing up. If it seems like a fit, tell me how to get started. Afterward, feel free to ask me questions about my situation to tailor your advice.";

export const askAiHref = `https://chatgpt.com/?prompt=${encodeURIComponent(askAiPrompt)}`;
