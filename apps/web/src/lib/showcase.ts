/**
 * The public demo can open on a portfolio page at "/" that explains the project (DESIGN §10).
 * It is switched on when the demo is built (VITE_SHOWCASE=true), so a real LGU's build never
 * contains it: there residents open the app straight onto Home at "/". (App.tsx writes the same
 * test out in full, so that build can leave the page's files out.)
 */
const SHOWCASE = import.meta.env.VITE_SHOWCASE === 'true';

/** Where the residents' Home lives: "/" normally, "/home" when the portfolio page has "/". */
export const HOME_PATH = SHOWCASE ? '/home' : '/';
