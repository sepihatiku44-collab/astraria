/**
 * Rude words in English and Malay. isNameAllowed also finds them with doubled letters and with numbers
 * for letters. This list is a first net: players can also block and report each other.
 */
const RUDE = [
  ...['fuck', 'shit', 'bitch', 'cunt', 'nigg', 'fagot', 'whore', 'slut', 'penis', 'vagina'],
  ...['porn', 'rapist', 'hitler', 'nazi', 'pukimak', 'kontol', 'memek', 'lancau', 'kimak'],
  ...['bangsat', 'pepek', 'jubor', 'sundal', 'asthole', 'ashole'],
];
const RUDE_ALONE = ['ass', 'arse', 'cock', 'dick', 'puki', 'butoh'];

/** anywhere = also inside of a longer word. alone = only as the whole word. */
export const blockedWords = { anywhere: RUDE, alone: RUDE_ALONE };

/** Names that nobody can take: also those that sound like the team or the story. */
export const blockedNames = {
  anywhere: [
    ...RUDE,
    ...['aetheria', 'moderator', 'administrator', 'gamemaster', 'support', 'pella'],
  ],
  alone: [...RUDE_ALONE, 'sex', 'babi', 'admin', 'mod', 'server', 'system'],
};
