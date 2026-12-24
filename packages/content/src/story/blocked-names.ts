/**
 * Names that nobody can take: rude words in English and Malay, and names that sound like the team
 * or the story. isNameAllowed also finds them with doubled letters and with numbers for letters.
 * This list is a first net. Reports and moderators join it with the chat in Phase 7.
 */
export const blockedNames = {
  anywhere: [
    ...['fuck', 'shit', 'bitch', 'cunt', 'nigg', 'fagot', 'whore', 'slut', 'penis', 'vagina'],
    ...['porn', 'rapist', 'hitler', 'nazi', 'pukimak', 'kontol', 'memek', 'lancau', 'kimak'],
    ...['bangsat', 'pepek', 'jubor', 'sundal', 'asthole', 'ashole'],
    ...['astraria', 'moderator', 'administrator', 'gamemaster', 'support', 'wardenmira'],
  ],
  alone: ['ass', 'arse', 'cock', 'dick', 'sex', 'babi', 'puki', 'butoh', 'admin', 'mod', 'mira'],
};
