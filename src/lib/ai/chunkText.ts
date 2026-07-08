/**
 * Split text into word-preserving chunks of `wordsPerChunk` words, keeping the
 * original whitespace so `chunks.join("") === text`. Used to stream mock
 * answers and cache replays with the same cadence as a live provider stream.
 */
export function chunkWords(text: string, wordsPerChunk: number): string[] {
  const words = text.split(/(?<=\s)/);
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += wordsPerChunk) {
    chunks.push(words.slice(i, i + wordsPerChunk).join(""));
  }
  return chunks;
}
