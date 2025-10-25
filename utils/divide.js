/**
 * Utility for splitting long messages/text into chunks
 */

class MessageDivider {
  static splitByLength(text, maxLength = 2000) {
    if (!text || text.length <= maxLength) return [text];

    const chunks = [];
    let currentChunk = "";

    const sentences = text.split(/(?<=[.!?])\s+/);

    for (const sentence of sentences) {
      if ((currentChunk + sentence).length <= maxLength) {
        currentChunk += (currentChunk ? " " : "") + sentence;
      } else {
        if (currentChunk) chunks.push(currentChunk);
        currentChunk = sentence;

        if (currentChunk.length > maxLength) {
          const words = currentChunk.split(" ");
          currentChunk = "";

          for (const word of words) {
            if ((currentChunk + word).length <= maxLength) {
              currentChunk += (currentChunk ? " " : "") + word;
            } else {
              if (currentChunk) chunks.push(currentChunk);
              currentChunk = word;

              if (currentChunk.length > maxLength) {
                for (let i = 0; i < currentChunk.length; i += maxLength) {
                  chunks.push(currentChunk.substring(i, i + maxLength));
                }
                currentChunk = "";
              }
            }
          }
        }
      }
    }

    if (currentChunk) chunks.push(currentChunk);
    return chunks;
  }

  static splitMessage(message, maxLength = 2000) {
    return this.splitByLength(message, maxLength);
  }

  static splitForTTS(text, maxLength = 500) {
    return this.splitByLength(text, maxLength);
  }

  static splitForAI(prompt, maxTokens = 4000) {
    return this.splitByLength(prompt, maxTokens);
  }
}

module.exports = MessageDivider;
