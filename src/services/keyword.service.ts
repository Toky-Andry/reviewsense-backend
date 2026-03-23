/** Common English words to exclude from keyword extraction */
const STOPWORDS = new Set([
  "the","a","an","is","was","were","be","been","being","have","has","had",
  "do","does","did","will","would","could","should","may","might","i","you",
  "he","she","it","we","they","me","him","her","us","them","my","your","his",
  "and","or","but","in","on","at","to","for","of","with","by","from","this",
  "that","these","those","not","no","very","so","just","really","get","got",
  "one","two","also","like","good","great","product","item","bought","purchase",
  "would","about","after","before","what","when","which","who","how","all",
  "are","its","our","their","than","then","now","only","even","too","more",
  "some","can","use","used","still","out","up","as","if","because","into",
  "there","her","she","his","him","they","them","been","each","both","few",
  "many","much","over","such","time","way","well","here","where","while",
]);

/**
 * Capitalizes the first letter of a word.
 */
function capitalize(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

/**
 * Extracts the top 10 most frequent meaningful keywords from review contents.
 */
export function extractKeywords(contents: string[]): string[] {
  const combined = contents.join(" ").toLowerCase();

  // Split on whitespace and punctuation
  const words = combined.split(/[\s.,!?;:()"']+/);

  const freq = new Map<string, number>();

  for (const word of words) {
    if (
      word.length > 3 &&
      !STOPWORDS.has(word) &&
      /^[a-z]+$/.test(word)
    ) {
      freq.set(word, (freq.get(word) ?? 0) + 1);
    }
  }

  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([word]) => capitalize(word));
}