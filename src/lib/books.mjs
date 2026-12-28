// What each tool looks like as a book: its size on the shelf, the cloth or paper it is bound in and how its
// title is set. Sizes are in shelf units (one unit is about a pixel on a 1366 pixel wide screen).
// The color comes from the group the tool belongs to (labs.mjs), so orange always means a story tool.
import { toolGroups } from './labs.mjs';
import { INK } from './covers.mjs';

/** The four color codes. `book` is the tool page's band, `on` the text on it. */
export const CODES = {
  stories: { book: INK.orange, on: '#ffffff', edge: INK.rust, name: 'Orange' },
  understanding: { book: INK.blue, on: '#ffffff', edge: INK.deep, name: 'Blue' },
  words: { book: INK.navy, on: '#ffffff', edge: '#0F1333', name: 'Navy' },
  fluency: { book: '#ffffff', on: INK.navy, edge: INK.navy, name: 'White' },
};

// tall, thick: the size of the spine. lines: how the title breaks on the spine. face and size: its type.
// bind: the finish of the binding (see spines.css). cloth and on: cloth and title color, if not the group's.
const LOOK = {
  'plot-diagram': { tall: 470, thick: 104, lines: ['Plot Diagram', 'Builder'], face: 'roman', size: 41, bind: 'cloth', mark: true },
  fables: { tall: 386, thick: 60, lines: ['Fables Read-Along'], face: 'italic', size: 31, bind: 'rules', cloth: '#F58B57', on: INK.navy },
  'fiction-or-nonfiction': { tall: 432, thick: 88, lines: ['Fiction or', 'Nonfiction Game'], face: 'sans', size: 30, bind: 'halves', mark: true },
  'figurative-language': { tall: 406, thick: 62, lines: ['Figurative Language Game'], face: 'narrow', size: 39, bind: 'paper', cloth: INK.rust },
  'main-idea': { tall: 452, thick: 92, lines: ['Main Idea', 'and Details Game'], face: 'sans', size: 31, bind: 'paper', mark: true },
  'context-clues': { tall: 368, thick: 58, lines: ['Context Clues Game'], face: 'narrow', size: 43, bind: 'cloth', cloth: INK.sky, on: INK.navy },
  'cause-and-effect': { tall: 424, thick: 74, lines: ['Cause and Effect Game'], face: 'italic', size: 28.5, bind: 'ribs', cloth: INK.deep },
  'fact-or-opinion': { tall: 396, thick: 66, lines: ['Fact or Opinion Game'], face: 'roman', size: 24, bind: 'label' },
  'parts-of-speech': { tall: 444, thick: 86, lines: ['Parts of Speech', 'Game'], face: 'roman', size: 33, bind: 'rules', mark: true },
  'word-builder': { tall: 412, thick: 92, lines: ['Prefix and Suffix', 'Word Builder'], face: 'sans', size: 28, bind: 'cloth', mark: true },
  'reading-speed': { tall: 376, thick: 56, lines: ['Reading Speed Test'], face: 'narrow', size: 42, bind: 'ticks' },
  'reading-level': { tall: 418, thick: 70, lines: ['Reading Level Checker'], face: 'roman', size: 23.5, bind: 'paper', mark: true },
};

/** Every tool as a book, in shelf order: { slug, group, tall, thick, lines, face, size, bind, cloth, on }. */
export const books = toolGroups.flatMap(group => group.tools.map(tool => ({
  slug: tool.slug, name: tool.name, group: group.id, ...LOOK[tool.slug],
  cloth: LOOK[tool.slug].cloth ?? CODES[group.id].book,
  on: LOOK[tool.slug].on ?? CODES[group.id].on,
})));
export const bookBySlug = slug => books.find(book => book.slug === slug);
