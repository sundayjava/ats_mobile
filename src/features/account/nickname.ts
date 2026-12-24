/** The same shape rule as the server's (letters, digits, . _ -, 3 to 20, starting with a letter or digit). The server has the last word. */
export const NICKNAME_SHAPE = /^[A-Za-z0-9][A-Za-z0-9._-]{2,19}$/;

export const looksLikeNickname = (name: string) => NICKNAME_SHAPE.test(name);
