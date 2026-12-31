// Part of the check: finds a color written outside theme.css and a font that comes from another server.
// It reads what the code means, not only what it says: a color's name in a text, an address such as /blog/#add
// or a sample of code in a post isn't a color. What it can't see is a color put together while the code runs.
import { readFileSync } from 'node:fs';

const NAMES =
  'aliceblue|antiquewhite|aqua|aquamarine|azure|beige|bisque|black|blanchedalmond|blue|blueviolet|brown|burlywood|cadetblue|chartreuse|chocolate|coral|cornflowerblue|cornsilk|crimson|cyan|darkblue|darkcyan|darkgoldenrod|darkgray|darkgreen|darkgrey|darkkhaki|darkmagenta|darkolivegreen|darkorange|darkorchid|darkred|darksalmon|darkseagreen|darkslateblue|darkslategray|darkslategrey|darkturquoise|darkviolet|deeppink|deepskyblue|dimgray|dimgrey|dodgerblue|firebrick|floralwhite|forestgreen|fuchsia|gainsboro|ghostwhite|gold|goldenrod|gray|green|greenyellow|grey|honeydew|hotpink|indianred|indigo|ivory|khaki|lavender|lavenderblush|lawngreen|lemonchiffon|lightblue|lightcoral|lightcyan|lightgoldenrodyellow|lightgray|lightgreen|lightgrey|lightpink|lightsalmon|lightseagreen|lightskyblue|lightslategray|lightslategrey|lightsteelblue|lightyellow|lime|limegreen|linen|magenta|maroon|mediumaquamarine|mediumblue|mediumorchid|mediumpurple|mediumseagreen|mediumslateblue|mediumspringgreen|mediumturquoise|mediumvioletred|midnightblue|mintcream|mistyrose|moccasin|navajowhite|navy|oldlace|olive|olivedrab|orange|orangered|orchid|palegoldenrod|palegreen|paleturquoise|palevioletred|papayawhip|peachpuff|peru|pink|plum|powderblue|purple|rebeccapurple|red|rosybrown|royalblue|saddlebrown|salmon|sandybrown|seagreen|seashell|sienna|silver|skyblue|slateblue|slategray|slategrey|snow|springgreen|steelblue|tan|teal|thistle|tomato|turquoise|violet|wheat|white|whitesmoke|yellow|yellowgreen';
const TAILWIND = 'red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone|mauve|olive|mist|taupe';

const HEX = /(?<![\w&-])#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})(?![\w-])/gi;
// Only with values written in it: rgb(from var(--color-accent) ...) and color-mix() start from the theme.
const FUNCTION = /(?<![\w-])(?:(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(\s*(?:[-+.\d]|none\b)|color\(\s*(?!from\b)[\w-]+\s+[-+.\d])[^)]*\)?/gi;
const NAMED = new RegExp(`(?<![\\w.#$@/-])(?:${NAMES})(?![\\w(/.-])`, 'gi');

// The properties of CSS that take a color, and the attributes and names in code that do.
const PROPERTY = /color|background|border|outline|shadow|fill|stroke|decoration|emphasis|rule|image|filter|^--(?!.*(?:font|name|area))/i;
const PAINTS = /color|background|^bg$|border|outline|shadow|gradient|^fill$|^stroke$|^--(?!.*(?:font|name|area))/i;
// Tailwind's classes that take a color.
const PAINT_CLASS = /^(?:bg|text|border(?:-[xytrblse]{1,2})?|divide|outline|ring|ring-offset|inset-ring|shadow|inset-shadow|drop-shadow|text-shadow|accent|caret|fill|stroke|decoration|placeholder|from|via|to)$/;
// What only says something, or names a place, never paints.
const SAYS = /^(?:href|xlink:href|id|for|headers|alt|title|label|placeholder|description|name|slug|hash|anchor|key|src|srcset|lang|datetime|aria-.*)$/i;

const FONT_FILE = /\.(?:woff2?|ttf|otf|eot)(?:[?#]|$)/i;
const FONT_SERVER = /^(?:fonts?\.|use\.typekit\.net$|p\.typekit\.net$|use\.fontawesome\.com$|kit\.fontawesome\.com$|fast\.fonts\.net$|cloud\.typography\.com$|api\.fontshare\.com$|rsms\.me$)|\/webfont(?:loader)?\b/i;
const VOID = /^(?:area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;

/** The server in an address, such as https://example.com/a. */
const hostOf = (url) => url.replace(/^(?:https?:)?\/\//i, '').split(/[/?#]/)[0];

/** The same text with a part replaced by spaces, so every position stays where it was. */
const blank = (text) => text.replace(/[^\n]/g, ' ');

/**
 * Checks the files and calls `problem` with one line for each thing found.
 * `theme` is the file that holds the look. `free` lists files that may have colors of their own.
 */
export function checkLook(files, { theme, free = [], problem }) {
  const own = new Set([...read(theme).matchAll(/--color-([\w-]+)\s*:/g)].map(([, name]) => name));

  for (const file of files) {
    const source = read(file);
    const colors = file !== theme && !free.includes(file);
    const line = (at) => source.slice(0, at).split('\n').length;

    const found = (at, color) => {
      if (colors) problem(`${file}:${line(at)}: the color ${color.trim()} is written outside ${theme}. Give it a name there, by what it's for, and use the name`);
    };
    const tailwind = (at, name) => {
      if (colors) problem(`${file}:${line(at)}: ${name} is a color of Tailwind's own, which this site turns off, so it wouldn't show. Use one of the colors in ${theme}`);
    };
    const remote = (at, what, url) => problem(`${file}:${line(at)}: ${what} comes from another server (${url}). Keep the font's file in the site and name it in ${theme}`);

    // ---- values

    /** Colors in a value of CSS. */
    const value = (text, at, named) => {
      const plain = text.replace(/url\([^)]*\)|"[^"]*"|'[^']*'/gi, blank);
      for (const pattern of named ? [HEX, FUNCTION, NAMED] : [HEX, FUNCTION]) {
        for (const match of plain.matchAll(pattern)) found(at + match.index, match[0]);
      }
    };

    const variables = (text, at) => {
      const pattern = new RegExp(`--color-((?:${TAILWIND})-\\d{2,3}|black|white)(?![\\w-])|\\bcolors?\\.((?:${TAILWIND})[.-]\\d{2,3})\\b`, 'g');
      for (const match of text.matchAll(pattern)) if (!own.has(match[1])) tailwind(at + match.index, match[0]);
    };

    /** Colors in class names, with any variant (hover:), opacity (/50) or value of their own ([#f00]). */
    const classes = (text, at) => {
      for (const { 0: word, index } of text.matchAll(/[^\s"'`]+/g)) {
        // The variants end at the last colon that isn't inside brackets.
        const outside = word.replace(/\[[^\]]*\]|\([^)]*\)/g, (part) => part.replaceAll(':', ' '));
        const utility = word.slice(outside.lastIndexOf(':') + 1).replace(/^!|!$/g, '');
        const named = /^([a-z][a-z-]*?)-([a-z]+-\d{2,3}|black|white)(?:\/.+)?$/.exec(utility);
        if (named && !own.has(named[2]) && (new RegExp(`^(?:${TAILWIND})-`).test(named[2]) || (/^(?:black|white)$/.test(named[2]) && PAINT_CLASS.test(named[1])))) {
          tailwind(at + index, word);
        }
        const custom = /^(?:([a-z@*][\w-]*)-)?\[(.+)\](?:\/.+)?$/.exec(utility);
        if (!custom || custom[1]?.startsWith('mask')) continue;
        const inside = custom[2].replaceAll('_', ' ');
        const start = at + index + word.indexOf('[') + 1;
        const property = /^(-?-?[a-z][\w-]*):(?!\/)/i.exec(inside)?.[1];
        if (custom[1]) value(inside, start, PAINT_CLASS.test(custom[1]));
        else if (property) value(inside.replace(property, blank), start, PROPERTY.test(property));
      }
    };

    /** Fonts among the addresses in a text. */
    const address = (text, at) => {
      for (const { 1: host, 2: path, index } of text.matchAll(/(?<![\w:])(?:https?:)?\/\/([^/?#\s"')]+)([^\s"')]*)/gi)) {
        if (FONT_FILE.test(path) || FONT_SERVER.test(host) || FONT_SERVER.test(path)) remote(at + index, 'a font', host);
      }
    };

    // ---- CSS

    const css = (text, at) => {
      const clean = text.replace(/\/\*[\s\S]*?\*\//g, blank);
      for (const match of clean.matchAll(/@import\s+(?:url\(\s*)?["']?((?:https?:)?\/\/[^"')\s;]+)/gi)) {
        remote(at + match.index, 'a style sheet', hostOf(match[1]));
      }
      const code = clean.replace(/@import[^;]*;?/gi, blank);
      for (const match of code.matchAll(/@font-face\s*\{[^}]*\}/gi)) {
        for (const url of match[0].matchAll(/url\(\s*["']?((?:https?:)?\/\/[^"')\s]+)/gi)) {
          remote(at + match.index + url.index, 'a font', hostOf(url[1]));
        }
      }
      for (const match of code.matchAll(/@apply\s+([^;}]*)/g)) classes(match[1], at + match.index + match[0].length - match[1].length);
      const declarations = code.replace(/@apply[^;}]*/g, blank).replace(/url\([^)]*\)|"[^"\n]*"|'[^'\n]*'/gi, blank);
      for (const match of declarations.matchAll(/(?<![\w-])(-{0,2}[a-z][\w-]*)\s*:([^;{}]*)(?=[;}]|$)/gi)) {
        if (/^(?:-webkit-)?mask/i.test(match[1])) continue; // In a mask, black and white say what shows.
        value(match[2], at + match.index + match[0].length - match[2].length, PROPERTY.test(match[1]));
      }
      variables(code, at);
    };

    // ---- a string of the code, or an attribute. `name` is the attribute or the name it's given to.

    const string = (text, at, name = '') => {
      if (!SAYS.test(name) || /^src$/i.test(name)) address(text, at);
      if (SAYS.test(name)) return;
      if (name === 'style') return css(text, at);
      classes(text, at);
      variables(text, at);
      if (/^class/i.test(name)) return;
      // Tags written inside a string.
      for (const match of text.matchAll(/\bstyle=("|')(.*?)\1/gs)) css(match[2], at + match.index + 7);
      const whole = text.trim();
      const paints = PAINTS.test(name);
      // Loose in a sentence, "#123" and "red" are words. In something written as CSS, they are colors.
      if (/(?:^|[\s;{"])-{0,2}[a-z][\w-]*\s*:\s*[^\s]/i.test(whole) && /color|background|border|shadow|fill|stroke|outline/i.test(whole)) css(text, at);
      else if (paints || /^#[\da-f]+$/i.test(whole) || /\b(?:solid|dashed|dotted|\d+(?:px|r?em|deg))\b|\d%|gradient\(/.test(whole)) value(text, at, paints);
      else for (const match of text.matchAll(FUNCTION)) found(at + match.index, match[0]);
    };

    // ---- code and tags. Each reads from `i` to its end and returns the position after it.

    /** JavaScript or TypeScript, until `end` closes it. In a page's {...}, it can hold tags. */
    const code = (i, stop, { end, tags = false, name = '' } = {}) => {
      let given = name; // what the next string is given to
      let before = ''; // the last thing that isn't a space
      let depth = 0;
      while (i < stop) {
        const c = source[i];
        const rest = source.slice(i, i + 2);
        if (rest === '//') i = until('\n', i, stop);
        else if (rest === '/*') i = until('*/', i + 2, stop) + 2;
        else if (c === '"' || c === "'") {
          const close = quoted(i, stop);
          const isKey = depth > 0 && /^\s*:/.test(source.slice(close, close + 9)) && /[{,]/.test(before);
          // '#add' compared with something, or looked up in the page, names a place.
          const place = /(?:[!=]==?|(?:querySelector(?:All)?|closest|matches)\()\s*$/.test(source.slice(Math.max(0, i - 40), i));
          string(source.slice(i + 1, close - 1), i + 1, place ? 'id' : isKey && /^class/.test(name) ? 'class' : given);
          if (isKey) given = source.slice(i + 1, close - 1);
          before = c;
          i = close;
        } else if (c === '`') {
          let from = ++i;
          while (i < stop && source[i] !== '`') {
            if (source[i] === '\\') i += 2;
            else if (source[i] === '$' && source[i + 1] === '{') {
              string(source.slice(from, i), from, given);
              from = i = code(i + 2, stop, { end: '}', tags });
            } else i++;
          }
          string(source.slice(from, i), from, given);
          before = c;
          i++;
        } else if (c === '/' && /^$|[(,=:[!&|?{};>]|return$/.test(before)) {
          // A regular expression.
          for (let set = false; ++i < stop && source[i] !== '\n' && (set || source[i] !== '/'); ) {
            if (source[i] === '\\') i++;
            else if (source[i] === '[') set = true;
            else if (source[i] === ']') set = false;
          }
          before = c;
          i++;
        } else if (tags && c === '<' && /[a-z>]/i.test(source[i + 1] ?? '') && /^$|[(,=:[!&|?{};>]|return$/.test(before)) {
          i = markup(i, stop, true);
          before = ')';
        } else if (c === '{' || c === '(' || c === '[') {
          depth++;
          before = c;
          i++;
        } else if (c === '}' || c === ')' || c === ']') {
          if (depth === 0 && c === end) return i + 1;
          depth--;
          before = c;
          i++;
        } else if (/[\w$]/.test(c)) {
          const [word] = /^[\w$]+/.exec(source.slice(i, i + 200));
          i += word.length;
          // `fill: '...'` and `line.style.color = '...'` say what the string is for.
          if (/^\s*(?::|=(?![=>]))/.test(source.slice(i, i + 9)) && before !== '?') given = word;
          before = word;
        } else {
          if (c === ';' || (c === ',' && depth === 0)) given = name;
          if (!/\s/.test(c)) before = c;
          i++;
        }
      }
      return i;
    };

    /** Tags and the text between them. `once` reads one element, inside code. */
    const markup = (i, stop, once = false) => {
      let depth = 0;
      while (i < stop) {
        if (source.startsWith('<!--', i)) i = until('-->', i + 4, stop) + 3;
        else if (source.startsWith('</', i)) {
          i = until('>', i, stop) + 1;
          depth--;
        } else if (source.startsWith('<>', i)) {
          i += 2;
          depth++;
        } else if (/^<[a-z]/i.test(source.slice(i, i + 2))) {
          const opened = tag(i, stop);
          i = opened.next;
          if (!opened.closed) depth++;
        } else if (source[i] === '{' && !file.endsWith('.md') && !file.endsWith('.html')) i = code(i + 1, stop, { end: '}', tags: true });
        else i++;
        if (once && depth <= 0) return i;
      }
      return i;
    };

    /** One tag, with its attributes and, in <style> and <script>, what it holds. */
    const tag = (start, stop) => {
      const [, element] = /^<([\w:.-]+)/.exec(source.slice(start, start + 100));
      const attributes = {};
      let i = start + 1 + element.length;
      while (i < stop && source[i] !== '>') {
        if (source[i] === '{') i = code(i + 1, stop, { end: '}' });
        const [name = ''] = /^[^\s=>{}"'`/]+/.exec(source.slice(i, i + 200)) ?? [];
        i += name.length;
        if (!name) {
          if (source[i] !== '>' && source[i] !== '{') i++;
          continue;
        }
        const equals = /^\s*=\s*/.exec(source.slice(i, i + 50));
        if (!equals) continue;
        i += equals[0].length;
        let text;
        let from = i;
        if (source[i] === '{') i = code(i + 1, stop, { end: '}', name });
        else if (source[i] === '"' || source[i] === "'") {
          const close = until(source[i], ++i, stop);
          text = source.slice((from = i), close);
          i = close + 1;
        } else if (source[i] === '`') i = code(i, until('`', i + 1, stop) + 1, { name });
        else {
          [text] = /^[^\s>]*/.exec(source.slice(i, i + 2000));
          i += text.length;
        }
        attributes[name.toLowerCase()] = source.slice(from, i);
        // The address of a <link> is looked at below, and the one of an <a> loads nothing.
        if (text !== undefined && !(element === 'link' && name === 'href')) string(text, from, name);
      }
      const closed = source[i - 1] === '/' || VOID.test(element);
      i++;

      if (element === 'link') {
        const [url] = /(?:https?:)?\/\/[^"'`\s}]+/i.exec(attributes.href ?? '') ?? [];
        const sheet = /stylesheet/i.test(attributes.rel ?? '') || /^\W*(?:font|style)\b/i.test(attributes.as ?? '');
        if (url && sheet) remote(start, /font/i.test(attributes.as ?? '') ? 'a font' : 'a style sheet', hostOf(url));
        else if (url) address(url, start);
      }
      if (closed || !/^(?:style|script)$/.test(element)) return { next: i, closed };

      const close = source.toLowerCase().indexOf(`</${element}`, i);
      const finish = close === -1 ? stop : close;
      if (element === 'style') css(source.slice(i, finish), i);
      else code(i, finish);
      return { next: until('>', finish, stop) + 1, closed: true };
    };

    const until = (text, i, stop) => {
      const at = source.indexOf(text, i);
      return at === -1 || at > stop ? stop : at;
    };

    /** The position after a string in quotes. */
    const quoted = (i, stop) => {
      const quote = source[i++];
      while (i < stop && source[i] !== quote && source[i] !== '\n') i += source[i] === '\\' ? 2 : 1;
      return i + 1;
    };

    // ----

    if (file.endsWith('.css')) css(source, 0);
    else if (file.endsWith('.astro')) {
      const top = /^\s*---\r?\n([\s\S]*?\n)?---/.exec(source)?.[0].length ?? 0;
      if (top) code(source.indexOf('---') + 3, top - 3);
      markup(top, source.length);
    } else if (/\.(?:md|html)$/.test(file)) markup(0, source.length);
    else code(0, source.length);
  }
}

/** A file's text. In a post or page, the samples of code and the fields at the top are left blank. */
function read(file) {
  const text = readFileSync(file, 'utf8');
  if (!file.endsWith('.md')) return text;
  return text
    .replace(/^---\r?\n[\s\S]*?\n---/, blank)
    .replace(/^([ >]*)(`{3,}|~{3,})[^\n]*\n(?:[\s\S]*?\n)??[ >]*\2[^\n]*$/gm, blank)
    .replace(/(`+)(?!`)[^`]*(?:(?!\1)`+[^`]+)*\1(?!`)/g, blank)
    .replace(/(?<=\n[ \t]*\n)(?:(?: {4}|\t).*(?:\n|$))+/g, blank);
}
