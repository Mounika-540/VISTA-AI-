import { PRODUCTS, getComplementaryForList, getProductById } from '../data/catalogue';
import {
  AssistantAction,
  CartItem,
  Category,
  ChatMessage,
  ComparisonPair,
  ConversationContext,
  NavSection,
  Product,
  UserProfile,
} from '../types';

export interface AssistantResponsePayload {
  message: ChatMessage;
  nextContext: ConversationContext;
  command?:
    | { type: 'add_to_cart'; product: Product; quantity: number; colorName?: string }
    | { type: 'remove_from_cart'; product: Product }
    | { type: 'clear_cart' }
    | { type: 'add_wishlist'; product: Product }
    | { type: 'navigate'; section: NavSection }
    | { type: 'open_product'; product: Product };
}

export const INITIAL_CONTEXT: ConversationContext = {
  lastShownProductIds: ['aurora-x1', 'pulse-s4', 'nova-knit'],
  lastCategory: null,
  lastMaxPrice: null,
  lastMinPrice: null,
  lastColor: null,
  lastSelectedProductId: null,
  turnCount: 0,
};

export const STARTER_PROMPTS = [
  'Show wireless audio under $250',
  'Recommend a minimalist desk setup',
  'Compare headphones and earbuds',
  'Add Aurora X1 to my cart',
  'What pairs well with my cart?',
  'Show photography gear',
];

const CATEGORY_SYNONYMS: Record<Exclude<Category, 'All'>, string[]> = {
  Audio: ['audio', 'headphone', 'headphones', 'headset', 'earbud', 'earbuds', 'speaker', 'speakers', 'music', 'sound', 'anc', 'cans', 'beats', 'listening'],
  Wearables: ['wearable', 'wearables', 'watch', 'smartwatch', 'glasses', 'eyewear', 'fitness', 'tracker', 'wrist', 'optical'],
  Footwear: ['footwear', 'shoe', 'shoes', 'sneaker', 'sneakers', 'runner', 'runners', 'running', 'kicks', 'athletic'],
  'Home & Lighting': ['home', 'lighting', 'light', 'lamp', 'lamps', 'ambient', 'decor', 'mug', 'coffee', 'stand', 'warm', 'room', 'cozy'],
  Photography: ['photo', 'photography', 'camera', 'cameras', 'lens', 'mirrorless', 'shoot', 'film', 'video', 'creator', 'street'],
  'Desk & Carry': ['desk', 'carry', 'keyboard', 'mouse', 'backpack', 'bag', 'wallet', 'office', 'setup', 'work', 'workspace', 'coding', 'travel', 'gear', 'accessories'],
};

const COLOR_SYNONYMS: Record<string, string[]> = {
  black: ['black', 'obsidian', 'carbon', 'stealth', 'dark'],
  silver: ['silver', 'titanium', 'alloy', 'brushed', 'metal', 'gray', 'grey', 'graphite', 'slate'],
  violet: ['violet', 'purple', 'plum', 'indigo', 'nebula'],
  cyan: ['cyan', 'blue', 'glacier', 'cobalt', 'teal', 'frost'],
  bronze: ['bronze', 'warm', 'sand', 'stone', 'gold'],
};

const WORD_NUMBERS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  a: 1,
  an: 1,
  pair: 2,
  couple: 2,
};

const ORDINAL_MAP: Record<string, number> = {
  first: 0,
  '1st': 0,
  '#1': 0,
  one: 0,
  second: 1,
  '2nd': 1,
  '#2': 1,
  two: 1,
  third: 2,
  '3rd': 2,
  '#3': 2,
  three: 2,
  fourth: 3,
  '4th': 3,
  fifth: 4,
  '5th': 4,
};

function tokenize(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9$\s.-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0);
}

function detectCategory(text: string): Exclude<Category, 'All'> | null {
  const lower = text.toLowerCase();
  let bestCat: Exclude<Category, 'All'> | null = null;
  let bestScore = 0;

  for (const [cat, terms] of Object.entries(CATEGORY_SYNONYMS) as [Exclude<Category, 'All'>, string[]][]) {
    let score = 0;
    for (const term of terms) {
      if (new RegExp(`\\b${term}\\b`, 'i').test(lower)) {
        score += term.length > 5 ? 2 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestCat = cat;
    }
  }
  return bestScore > 0 ? bestCat : null;
}

function extractPriceRange(text: string): { min: number | null; max: number | null; isBudget: boolean; isPremium: boolean } {
  const lower = text.toLowerCase();
  let min: number | null = null;
  let max: number | null = null;

  const betweenMatch = lower.match(/between\s*\$?(\d+(?:\.\d+)?)\s*(?:and|to|-)\s*\$?(\d+(?:\.\d+)?)/);
  if (betweenMatch) {
    const a = Number(betweenMatch[1]);
    const b = Number(betweenMatch[2]);
    min = Math.min(a, b);
    max = Math.max(a, b);
  } else {
    const underMatch = lower.match(/(?:under|below|less than|cheaper than|max|up to|budget of|<=)\s*\$?(\d+(?:\.\d+)?)/);
    if (underMatch) max = Number(underMatch[1]);

    const overMatch = lower.match(/(?:over|above|more than|at least|starting at|>=)\s*\$?(\d+(?:\.\d+)?)/);
    if (overMatch) min = Number(overMatch[1]);
  }

  const isBudget = /\b(cheap|budget|affordable|inexpensive|low cost|value)\b/.test(lower);
  const isPremium = /\b(premium|luxury|flagship|best|pro|high-end|expensive|top-tier)\b/.test(lower);

  if (isBudget && max === null) {
    max = 160;
  }
  if (isPremium && min === null && max === null) {
    min = 210;
  }

  return { min, max, isBudget, isPremium };
}

function extractColorKey(text: string): string | null {
  const lower = text.toLowerCase();
  for (const [colorKey, words] of Object.entries(COLOR_SYNONYMS)) {
    if (words.some((w) => new RegExp(`\\b${w}\\b`, 'i').test(lower))) {
      return colorKey;
    }
  }
  return null;
}

function matchColorOptionForProduct(product: Product, colorKey: string | null): string | undefined {
  if (!colorKey) return undefined;
  const synonyms = COLOR_SYNONYMS[colorKey] ?? [colorKey];
  const hit = product.colors.find((c) => synonyms.some((s) => c.name.toLowerCase().includes(s)));
  return hit?.name;
}

function extractQuantity(text: string): number {
  const lower = text.toLowerCase();
  const digitMatch = lower.match(/\badd\s+(\d+)\b|\b(\d+)\s+(?:of|x|units?|pairs?)\b/);
  if (digitMatch) {
    const n = parseInt(digitMatch[1] || digitMatch[2], 10);
    if (n >= 1 && n <= 10) return n;
  }
  for (const [word, value] of Object.entries(WORD_NUMBERS)) {
    if (new RegExp(`\\badd\\s+${word}\\b`, 'i').test(lower) && word !== 'a' && word !== 'an') {
      return value;
    }
  }
  return 1;
}

function scoreProductMatch(product: Product, tokens: string[], textLower: string): number {
  let score = 0;
  const nameLower = product.name.toLowerCase();
  const brandLower = product.brand.toLowerCase();
  const descLower = product.description.toLowerCase();
  const taglineLower = product.tagline.toLowerCase();
  const catLower = product.category.toLowerCase();

  // Direct substring match on product name pieces
  if (textLower.includes(product.id.replace('-', ' ')) || textLower.includes(product.id)) {
    score += 18;
  }
  const nameWords = nameLower.split(/\s+/);
  const firstTwo = nameWords.slice(0, 2).join(' ');
  if (firstTwo.length > 3 && textLower.includes(firstTwo)) {
    score += 16;
  }

  for (const token of tokens) {
    if (token.length < 2) continue;
    if (nameLower.includes(token)) score += 6;
    if (product.tags.some((t) => t === token || t.includes(token))) score += 4;
    if (catLower.includes(token)) score += 3;
    if (brandLower.includes(token)) score += 3;
    if (taglineLower.includes(token)) score += 1.5;
    if (descLower.includes(token)) score += 1;
    if (product.colors.some((c) => c.name.toLowerCase().includes(token))) score += 2.5;
  }

  return score;
}

function resolveReferencedProduct(
  text: string,
  context: ConversationContext,
  cartItems: CartItem[]
): Product | null {
  const lower = text.toLowerCase();
  const tokens = tokenize(text).filter(
    (t) =>
      ![
        'add',
        'put',
        'buy',
        'remove',
        'delete',
        'drop',
        'save',
        'wishlist',
        'favorite',
        'to',
        'my',
        'the',
        'in',
        'from',
        'cart',
        'basket',
        'bag',
        'please',
        'show',
        'details',
        'about',
        'tell',
        'me',
        'more',
        'of',
        'it',
        'that',
        'this',
        'one',
        'item',
        'product',
      ].includes(t)
  );

  // Check ordinal reference against lastShownProductIds ("first one", "2nd", etc.)
  for (const [word, idx] of Object.entries(ORDINAL_MAP)) {
    if (new RegExp(`\\b${word}\\b`, 'i').test(lower) && context.lastShownProductIds[idx]) {
      const hasProductWord = /\b(one|item|product|option|result|choice)\b/.test(lower) || tokens.length <= 2;
      if (hasProductWord || idx < context.lastShownProductIds.length) {
        const ordProduct = getProductById(context.lastShownProductIds[idx]);
        if (ordProduct && tokens.every((t) => ORDINAL_MAP[t] !== undefined || ['option', 'result', 'choice', 'pair', 'color'].includes(t))) {
          return ordProduct;
        }
      }
    }
  }

  // Fuzzy score against all products
  if (tokens.length > 0) {
    const scored = PRODUCTS.map((p) => ({ product: p, score: scoreProductMatch(p, tokens, lower) })).sort(
      (a, b) => b.score - a.score
    );
    if (scored[0] && scored[0].score >= 5) {
      return scored[0].product;
    }
  }

  // Pronoun fallback ("it", "that one", "this")
  if (/\b(it|that|this|that one|this one)\b/.test(lower)) {
    if (context.lastSelectedProductId) {
      const last = getProductById(context.lastSelectedProductId);
      if (last) return last;
    }
    if (context.lastShownProductIds[0]) {
      const first = getProductById(context.lastShownProductIds[0]);
      if (first) return first;
    }
    if (cartItems.length > 0) {
      return getProductById(cartItems[cartItems.length - 1].productId) ?? null;
    }
  }

  return null;
}

function makeMessage(
  role: 'user' | 'assistant',
  text: string,
  extra: Partial<Omit<ChatMessage, 'id' | 'role' | 'text' | 'timestamp'>> = {}
): ChatMessage {
  return {
    id: `${role}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    role,
    text,
    timestamp: Date.now(),
    ...extra,
  };
}

export function createWelcomeMessage(profile: UserProfile): ChatMessage {
  return makeMessage(
    'assistant',
    `Welcome back, ${profile.name.split(' ')[0]}. I am your local VISTA AI shopping assistant—running directly in your browser with no external API keys required. Tell me what you are looking for, ask for a bundle, compare items, or tell me to drop a product straight into your 3D basket.`,
    {
      intent: 'greet',
      products: [
        getProductById('aurora-x1')!,
        getProductById('pulse-s4')!,
        getProductById('nova-knit')!,
      ].filter(Boolean),
      actions: [
        { label: 'Wireless audio under $250', prompt: 'Show wireless audio under $250' },
        { label: 'Desk setup bundle', prompt: 'Recommend a minimalist desk setup' },
        { label: 'Compare headphones & earbuds', prompt: 'Compare headphones and earbuds' },
      ],
    }
  );
}

export function processAssistantInput(
  rawInput: string,
  context: ConversationContext,
  cartItems: CartItem[],
  wishlistIds: string[],
  profile: UserProfile
): AssistantResponsePayload {
  const input = rawInput.trim();
  const lower = input.toLowerCase();
  const tokens = tokenize(input);
  const nextContext: ConversationContext = {
    ...context,
    turnCount: context.turnCount + 1,
  };

  // 1. Greeting
  if (/^(hi|hello|hey|good morning|good evening|good afternoon|yo|sup|howdy)\b/.test(lower) && tokens.length <= 4) {
    return {
      message: makeMessage(
        'assistant',
        `Hello ${profile.name.split(' ')[0]}! Ready to explore? You can ask me to search by category or budget, build a curated setup, compare two products, or add items straight into your 3D shopping basket.`,
        {
          intent: 'greet',
          actions: [
            { label: 'Top rated items', prompt: 'Show top rated products' },
            { label: 'Gifts under $100', prompt: 'Show products under $100' },
            { label: 'My cart status', prompt: 'Show my cart' },
          ],
        }
      ),
      nextContext,
    };
  }

  // 2. Help / Capabilities
  if (/\b(help|what can you do|commands|how does this work|api key)\b/.test(lower)) {
    return {
      message: makeMessage(
        'assistant',
        `Everything runs locally inside your browser using intent detection, product matching, contextual memory, and IndexedDB storage—zero API keys needed. Try commands like "show audio under $250", "compare the top two", "add the first one to my cart", "save Solaris M5 to wishlist", or "recommend something for my cart".`,
        {
          intent: 'help',
          actions: [
            { label: 'Try a price filter', prompt: 'Show items under $180' },
            { label: 'Build a travel kit', prompt: 'Recommend travel essentials' },
            { label: 'Open 3D Cart', prompt: 'Open my 3D cart' },
          ],
        }
      ),
      nextContext,
    };
  }

  // 3. Reset context
  if (/\b(reset|start over|clear filter|clear filters|show everything|all products)\b/.test(lower) && !/\bcart\b/.test(lower)) {
    const featured = PRODUCTS.slice(0, 6);
    nextContext.lastCategory = null;
    nextContext.lastMaxPrice = null;
    nextContext.lastMinPrice = null;
    nextContext.lastColor = null;
    nextContext.lastShownProductIds = featured.map((p) => p.id);
    return {
      message: makeMessage(
        'assistant',
        `Context cleared! Here is a fresh overview of the VISTA AI catalogue (${PRODUCTS.length} curated products across 6 categories).`,
        {
          intent: 'reset_context',
          products: featured,
          actions: [
            { label: 'Explore full catalogue', prompt: 'Go to explore products' },
            { label: 'Budget finds under $150', prompt: 'Show items under $150' },
          ],
        }
      ),
      nextContext,
    };
  }

  // 4. Clear cart
  if (/\b(clear|empty)\s+(my\s+)?(cart|basket|bag)\b/.test(lower)) {
    return {
      message: makeMessage(
        'assistant',
        `I have emptied your 3D shopping basket. Let me know whenever you want fresh recommendations or to start a new selection.`,
        {
          intent: 'clear_cart',
          cartFeedback: { type: 'cleared', label: '3D Basket Cleared' },
          actions: [
            { label: 'Browse best sellers', prompt: 'Show top rated products' },
            { label: 'Desk setup bundle', prompt: 'Recommend a minimalist desk setup' },
          ],
        }
      ),
      nextContext,
      command: { type: 'clear_cart' },
    };
  }

  // 5. Checkout / Open Cart / Wishlist navigation
  if (/\b(checkout|place order|pay now|buy everything)\b/.test(lower)) {
    if (cartItems.length === 0) {
      return {
        message: makeMessage(
          'assistant',
          `Your 3D basket is currently empty, so there is nothing to check out yet. Tell me what kind of gear you need and I will curate options.`,
          {
            intent: 'checkout',
            actions: [
              { label: 'Show featured gear', prompt: 'Show featured products' },
              { label: 'Budget picks under $100', prompt: 'Show items under $100' },
            ],
          }
        ),
        nextContext,
      };
    }
    return {
      message: makeMessage(
        'assistant',
        `Opening your 3D Cart view so you can review quantities, apply promo code VISTA15 for 15% off, and complete your local checkout.`,
        {
          intent: 'checkout',
          actions: [{ label: 'Keep shopping', prompt: 'Show complementary products' }],
        }
      ),
      nextContext,
      command: { type: 'navigate', section: 'cart' },
    };
  }

  if (/\b(open|show|view|check|what's in|whats in)\b.*\b(cart|basket|bag)\b/.test(lower) && !/\badd\b/.test(lower)) {
    const count = cartItems.reduce((sum, i) => sum + i.quantity, 0);
    const total = cartItems.reduce((sum, i) => {
      const p = getProductById(i.productId);
      return sum + (p ? p.price * i.quantity : 0);
    }, 0);
    const cartProducts = cartItems
      .map((i) => getProductById(i.productId))
      .filter((p): p is Product => Boolean(p));

    if (count === 0) {
      return {
        message: makeMessage(
          'assistant',
          `Your 3D basket is empty right now. Add any product by saying something like "Add Aurora X1 to my cart" or clicking Add to 3D Cart on a card.`,
          {
            intent: 'show_cart',
            actions: [
              { label: 'Add Aurora X1', prompt: 'Add Aurora X1 to my cart' },
              { label: 'Show audio under $250', prompt: 'Show wireless audio under $250' },
            ],
          }
        ),
        nextContext,
      };
    }

    return {
      message: makeMessage(
        'assistant',
        `You currently have ${count} item${count === 1 ? '' : 's'} in your 3D basket totaling $${total.toFixed(2)}. Use code VISTA15 in the 3D Cart tab for 15% off.`,
        {
          intent: 'show_cart',
          products: cartProducts.slice(0, 4),
          actions: [
            { label: 'Pair with my cart', prompt: 'What pairs well with my cart?' },
            { label: 'Proceed to checkout', prompt: 'Checkout' },
          ],
        }
      ),
      nextContext,
    };
  }

  if (/\b(open|show|view|check)\b.*\b(wishlist|saved|favorites)\b/.test(lower) && !/\b(add|save)\b/.test(lower)) {
    const saved = wishlistIds.map((id) => getProductById(id)).filter((p): p is Product => Boolean(p));
    if (saved.length === 0) {
      return {
        message: makeMessage(
          'assistant',
          `Your wishlist is empty. You can tap the heart icon on any product or say "Save Pulse S4 to wishlist".`,
          {
            intent: 'show_wishlist',
            actions: [{ label: 'Save Pulse S4', prompt: 'Save Pulse S4 to wishlist' }],
          }
        ),
        nextContext,
      };
    }
    return {
      message: makeMessage(
        'assistant',
        `Here are the ${saved.length} item${saved.length === 1 ? '' : 's'} saved in your wishlist.`,
        {
          intent: 'show_wishlist',
          products: saved,
          actions: [{ label: 'Open Wishlist', prompt: 'Go to wishlist' }],
        }
      ),
      nextContext,
    };
  }

  if (/\b(go to|open)\s+(explore|catalog|catalogue|store)\b/.test(lower)) {
    return {
      message: makeMessage('assistant', `Switching to Explore Products so you can browse and filter the full catalogue.`, {
        intent: 'navigate',
      }),
      nextContext,
      command: { type: 'navigate', section: 'explore' },
    };
  }

  if (/\b(go to|open)\s+wishlist\b/.test(lower)) {
    return {
      message: makeMessage('assistant', `Opening your saved Wishlist.`, { intent: 'navigate' }),
      nextContext,
      command: { type: 'navigate', section: 'wishlist' },
    };
  }

  // 6. Remove from cart
  if (/\b(remove|delete|take out|drop)\b/.test(lower)) {
    const target = resolveReferencedProduct(input, context, cartItems);
    if (target) {
      const inCart = cartItems.some((c) => c.productId === target.id);
      if (inCart) {
        return {
          message: makeMessage(
            'assistant',
            `Removed ${target.name} from your 3D shopping basket.`,
            {
              intent: 'remove_from_cart',
              cartFeedback: { type: 'removed', label: `Removed ${target.name}` },
              actions: [{ label: 'Show my cart', prompt: 'Show my cart' }],
            }
          ),
          nextContext,
          command: { type: 'remove_from_cart', product: target },
        };
      }
      return {
        message: makeMessage('assistant', `${target.name} is not currently in your 3D basket.`, {
          intent: 'remove_from_cart',
          products: [target],
          actions: [{ label: `Add ${target.name.split(' ')[0]}`, prompt: `Add ${target.name} to my cart` }],
        }),
        nextContext,
      };
    }
  }

  // 7. Save to Wishlist
  if (/\b(save|wishlist|bookmark|favorite|favourite)\b/.test(lower)) {
    const target = resolveReferencedProduct(input, context, cartItems);
    if (target) {
      nextContext.lastSelectedProductId = target.id;
      return {
        message: makeMessage(
          'assistant',
          `Saved ${target.name} ($${target.price}) to your Wishlist. It is persisted locally in IndexedDB.`,
          {
            intent: 'add_wishlist',
            products: [target],
            cartFeedback: { type: 'wishlist', label: `Saved ${target.name}` },
            actions: [
              { label: 'Add it to 3D cart', prompt: `Add ${target.name} to my cart` },
              { label: 'View Wishlist', prompt: 'Show my wishlist' },
            ],
          }
        ),
        nextContext,
        command: { type: 'add_wishlist', product: target },
      };
    }
  }

  // 8. Add to Cart
  if (/\b(add|put|buy|grab|get|order)\b/.test(lower) && !/\b(compare|recommend|show|under|below)\b/.test(lower)) {
    const target = resolveReferencedProduct(input, context, cartItems);
    if (target) {
      const qty = extractQuantity(input);
      const colorKey = extractColorKey(input);
      const matchedColor = matchColorOptionForProduct(target, colorKey) ?? target.colors[0].name;
      nextContext.lastSelectedProductId = target.id;
      return {
        message: makeMessage(
          'assistant',
          `Done! I added ${qty} × ${target.name} in ${matchedColor} ($${target.price * qty}) straight into your interactive 3D shopping basket.`,
          {
            intent: 'add_to_cart',
            products: [target],
            cartFeedback: {
              type: 'added',
              label: `Added ${qty} × ${target.name}`,
            },
            actions: [
              { label: 'What pairs with this?', prompt: `What pairs well with ${target.name}?` },
              { label: 'View 3D Cart', prompt: 'Open my cart' },
              { label: 'Checkout', prompt: 'Checkout' },
            ],
          }
        ),
        nextContext,
        command: { type: 'add_to_cart', product: target, quantity: qty, colorName: matchedColor },
      };
    }
  }

  // 9. Compare two products
  if (/\b(compare|versus|vs\.?|difference between|which is better)\b/.test(lower)) {
    let compareProducts: Product[] = [];

    // Try matching specific products mentioned in text
    const scored = PRODUCTS.map((p) => ({ product: p, score: scoreProductMatch(p, tokens, lower) }))
      .filter((x) => x.score >= 4)
      .sort((a, b) => b.score - a.score);

    if (scored.length >= 2) {
      compareProducts = [scored[0].product, scored[1].product];
    } else if (/\bheadphones?\b/.test(lower) && /\bearbuds?\b/.test(lower)) {
      compareProducts = [getProductById('aurora-x1')!, getProductById('velo-earbuds')!].filter(Boolean);
    } else if (context.lastShownProductIds.length >= 2) {
      compareProducts = context.lastShownProductIds
        .slice(0, 2)
        .map((id) => getProductById(id))
        .filter((p): p is Product => Boolean(p));
    } else {
      compareProducts = [getProductById('aurora-x1')!, getProductById('velo-earbuds')!];
    }

    const [a, b] = compareProducts;
    const priceDiff = Math.abs(a.price - b.price);
    const cheaper = a.price < b.price ? a : b;
    const higherRated = a.rating >= b.rating ? a : b;
    const comparison: ComparisonPair = {
      products: compareProducts,
      summary: `${cheaper.name} saves you $${priceDiff}, while ${higherRated.name} holds a ${higherRated.rating}★ rating across ${higherRated.reviews} reviews.`,
    };

    nextContext.lastShownProductIds = compareProducts.map((p) => p.id);

    return {
      message: makeMessage(
        'assistant',
        `Here is a side-by-side comparison of ${a.name} and ${b.name}. ${comparison.summary}`,
        {
          intent: 'compare',
          comparison,
          actions: [
            { label: `Add ${a.name.split(' ')[0]}`, prompt: `Add ${a.name} to my cart` },
            { label: `Add ${b.name.split(' ')[0]}`, prompt: `Add ${b.name} to my cart` },
          ],
        }
      ),
      nextContext,
    };
  }

  // 10. Product details query
  if (/\b(details|specs|specifications|tell me about|more about|inspect)\b/.test(lower)) {
    const target = resolveReferencedProduct(input, context, cartItems);
    if (target) {
      nextContext.lastSelectedProductId = target.id;
      const specLine = target.specs.map((s) => `${s.label}: ${s.value}`).join(' · ');
      return {
        message: makeMessage(
          'assistant',
          `${target.name} by ${target.brand} ($${target.price}) — ${target.description} Key specs: ${specLine}.`,
          {
            intent: 'product_details',
            products: [target],
            actions: [
              { label: 'Add to 3D cart', prompt: `Add ${target.name} to my cart` },
              { label: 'What pairs well?', prompt: `What pairs well with ${target.name}?` },
            ],
          }
        ),
        nextContext,
        command: { type: 'open_product', product: target },
      };
    }
  }

  // 11. Complementary / Bundle / Pairing recommendations
  if (/\b(pair|pairs|goes with|match|bundle|setup|kit|recommend.*cart|complementary|together)\b/.test(lower)) {
    // Special curated bundles
    if (/\b(desk|office|workspace|work|coding|study)\b/.test(lower)) {
      const bundle = ['lumina-arc', 'slate-keys', 'orbit-mouse', 'thermo-mug']
        .map((id) => getProductById(id))
        .filter((p): p is Product => Boolean(p));
      nextContext.lastShownProductIds = bundle.map((p) => p.id);
      const bundleTotal = bundle.reduce((s, p) => s + p.price, 0);
      return {
        message: makeMessage(
          'assistant',
          `Here is a cohesive minimalist desk setup combining tunable ambient lighting, CNC tactile typing, ergonomic control, and a heated ceramic vessel. Bundle value: $${bundleTotal} (save 15% with code VISTA15).`,
          {
            intent: 'bundle',
            products: bundle,
            actions: [
              { label: 'Add the lamp', prompt: 'Add Lumina Halo Desk Lamp to my cart' },
              { label: 'Add the keyboard', prompt: 'Add Slate 75 Mechanical Keyboard to my cart' },
              { label: 'Compare first two', prompt: 'Compare the first two' },
            ],
          }
        ),
        nextContext,
      };
    }

    if (/\b(travel|flight|trip|commute|weekend)\b/.test(lower)) {
      const bundle = ['prism-pack', 'aurora-x1', 'nova-knit', 'flux-wallet']
        .map((id) => getProductById(id))
        .filter((p): p is Product => Boolean(p));
      nextContext.lastShownProductIds = bundle.map((p) => p.id);
      return {
        message: makeMessage(
          'assistant',
          `For light, organized travel, I paired our weatherproof 22L Prism backpack, 42-hour ANC headphones, breathable knit runners, and slim RFID wallet.`,
          {
            intent: 'bundle',
            products: bundle,
            actions: [
              { label: 'Add the backpack', prompt: 'Add Prism Modular Tech Backpack to my cart' },
              { label: 'Add Aurora X1', prompt: 'Add Aurora X1 to my cart' },
            ],
          }
        ),
        nextContext,
      };
    }

    // Pairing based on mentioned item or active cart
    const mentioned = resolveReferencedProduct(input, context, cartItems);
    const seedIds = mentioned
      ? [mentioned.id]
      : cartItems.length > 0
      ? cartItems.map((i) => i.productId)
      : context.lastSelectedProductId
      ? [context.lastSelectedProductId]
      : ['aurora-x1'];

    const recs = getComplementaryForList(seedIds, 3);
    const seedLabel = mentioned
      ? mentioned.name
      : cartItems.length > 0
      ? 'your current 3D basket'
      : 'your recent selection';

    nextContext.lastShownProductIds = recs.map((p) => p.id);
    return {
      message: makeMessage(
        'assistant',
        `Based on ${seedLabel}, these complementary items round out your aesthetic and functionality best:`,
        {
          intent: 'recommend',
          products: recs,
          actions: [
            { label: `Add ${recs[0]?.name.split(' ')[0] ?? 'first'}`, prompt: `Add the first one to my cart` },
            { label: 'Compare top two', prompt: 'Compare the first two' },
          ],
        }
      ),
      nextContext,
    };
  }

  // 12. Search / Filter / Contextual Refinement
  const detectedCategory = detectCategory(input);
  const priceRange = extractPriceRange(input);
  const colorKey = extractColorKey(input);
  const wantsTopRated = /\b(top rated|best|popular|highest rated|featured)\b/.test(lower);

  const isFollowUpPriceOnly =
    !detectedCategory &&
    (priceRange.min !== null || priceRange.max !== null || colorKey !== null) &&
    context.lastCategory !== null &&
    tokens.length <= 6;

  const activeCategory = detectedCategory ?? (isFollowUpPriceOnly ? context.lastCategory : null);
  const activeMax = priceRange.max ?? (priceRange.isBudget ? 160 : null);
  const activeMin = priceRange.min;

  const stopWords = new Set([
    'show',
    'find',
    'search',
    'me',
    'for',
    'some',
    'any',
    'with',
    'the',
    'and',
    'or',
    'under',
    'below',
    'over',
    'above',
    'between',
    'less',
    'more',
    'than',
    'cheap',
    'budget',
    'affordable',
    'premium',
    'luxury',
    'recommend',
    'looking',
    'want',
    'need',
    'products',
    'items',
    'gear',
    'things',
    'stuff',
    'please',
    'can',
    'you',
    'i',
    'a',
    'an',
    'of',
    'in',
    'to',
    'my',
    'top',
    'rated',
    'best',
    'featured',
    'gifts',
    'gift',
  ]);
  const meaningfulTokens = tokens.filter((t) => !stopWords.has(t) && !/^\$?\d+$/.test(t));

  let results = PRODUCTS.filter((product) => {
    if (activeCategory && product.category !== activeCategory) return false;
    if (activeMax !== null && product.price > activeMax) return false;
    if (activeMin !== null && product.price < activeMin) return false;
    if (colorKey && !matchColorOptionForProduct(product, colorKey)) return false;
    return true;
  });

  // Rank by query relevance, rating, and profile preference
  results = results
    .map((product) => {
      let score = scoreProductMatch(product, meaningfulTokens, lower);
      if (profile.preferredCategories.includes(product.category)) score += 1.2;
      if (wantsTopRated) score += product.rating * 2.5;
      if (product.featured) score += 0.8;
      return { product, score };
    })
    .filter((entry) => {
      if (meaningfulTokens.length === 0 || activeCategory || activeMax !== null || activeMin !== null || colorKey) {
        return true;
      }
      return entry.score >= 2;
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.product.rating - a.product.rating;
    })
    .map((e) => e.product);

  // Save contextual memory
  nextContext.lastCategory = activeCategory;
  nextContext.lastMaxPrice = activeMax;
  nextContext.lastMinPrice = activeMin;
  nextContext.lastColor = colorKey;

  if (results.length > 0) {
    const shown = results.slice(0, 6);
    nextContext.lastShownProductIds = shown.map((p) => p.id);

    const filterBits: string[] = [];
    if (activeCategory) filterBits.push(activeCategory);
    if (colorKey) filterBits.push(`${colorKey} finish`);
    if (activeMin !== null && activeMax !== null) filterBits.push(`$${activeMin}–$${activeMax}`);
    else if (activeMax !== null) filterBits.push(`under $${activeMax}`);
    else if (activeMin !== null) filterBits.push(`over $${activeMin}`);

    const summaryText =
      filterBits.length > 0
        ? `Found ${results.length} match${results.length === 1 ? '' : 'es'} for ${filterBits.join(' · ')}. Click any card to inspect specs, or say "Add the first one to my cart".`
        : wantsTopRated
        ? `Here are the highest-rated pieces across our catalogue right now.`
        : `Here are ${shown.length} matching products based on your query. You can narrow by price (e.g. "under $200") or compare the top two.`;

    const followUps: AssistantAction[] = [];
    if (shown[0]) followUps.push({ label: `Add first item`, prompt: 'Add the first one to my cart' });
    if (shown.length >= 2) followUps.push({ label: 'Compare top two', prompt: 'Compare the first two' });
    if (!activeMax && shown.some((p) => p.price > 150)) followUps.push({ label: 'Under $200', prompt: 'Under $200' });

    return {
      message: makeMessage('assistant', summaryText, {
        intent: activeMax || activeMin ? 'filter_price' : activeCategory ? 'filter_category' : 'search',
        products: shown,
        actions: followUps.slice(0, 3),
      }),
      nextContext,
    };
  }

  // Fallback smart suggestions when no strict match found
  const closest = PRODUCTS.slice(0, 3);
  nextContext.lastShownProductIds = closest.map((p) => p.id);
  return {
    message: makeMessage(
      'assistant',
      `I could not find an exact match for "${input}" within those constraints. You can reset filters or explore these top-rated alternatives instead:`,
      {
        intent: 'search',
        products: closest,
        actions: [
          { label: 'Show all products', prompt: 'Reset filters' },
          { label: 'Audio under $300', prompt: 'Show audio under $300' },
          { label: 'Desk setup bundle', prompt: 'Recommend a minimalist desk setup' },
        ],
      }
    ),
    nextContext,
  };
}
