// RML is plain XML: elements and double-quoted attributes, no text content. This reads it into a tree
// and prints it back the same way every time, without its comments, so the assembled text (and its
// hash) depends on what the sources say, not on how they are indented or annotated.

export type RmlElement = {
  name: string;
  /** In source order; setting an existing attribute keeps its place. */
  attributes: Map<string, string>;
  children: RmlElement[];
};

export class RmlSyntaxError extends Error {
  override name = 'RmlSyntaxError';
}

export class MissingAttribute extends Error {
  override name = 'MissingAttribute';

  readonly element: string;
  readonly attribute: string;

  constructor(element: string, attribute: string) {
    super(`A <${element}> needs ${attribute}="…"`);
    this.element = element;
    this.attribute = attribute;
  }
}

/** The value of an attribute the element can't do without. */
export function requiredAttribute(element: RmlElement, attribute: string): string {
  const value = element.attributes.get(attribute);
  if (value === undefined) throw new MissingAttribute(element.name, attribute);
  return value;
}

const token = /<!--[\s\S]*?-->|<\/([\w:.-]+)\s*>|<([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*"[^"]*")*)\s*(\/?)>|([^<]+)|(<)/gy;
const attribute = /([\w:.-]+)\s*=\s*"([^"]*)"/g;

export function parseRml(text: string): RmlElement {
  const root: RmlElement = { name: '', attributes: new Map(), children: [] };
  const open: RmlElement[] = [root];
  for (const match of text.matchAll(token)) read(match, open);
  const [element, ...rest] = root.children;
  if (open.length !== 1 || element === undefined || rest.length > 0) {
    throw new RmlSyntaxError('RML must hold exactly one root element, closed');
  }
  return element;
}

/** Reads one token into the tree; `open` is the stack of elements not yet closed, the root first. */
function read(match: RegExpExecArray, open: RmlElement[]): void {
  const [, closing, opening, attributes = '', selfClosing, between, stray] = match;
  const parent = open.at(-1);
  if (parent === undefined || stray !== undefined || (between !== undefined && between.trim() !== '')) {
    throw new RmlSyntaxError(`Unexpected text at ${match.index}: ${match[0].trim().slice(0, 40)}`);
  }
  if (closing !== undefined) {
    if (parent.name !== closing) throw new RmlSyntaxError(`</${closing}> closes <${parent.name}> at ${match.index}`);
    open.pop();
  } else if (opening !== undefined) {
    const element: RmlElement = { name: opening, attributes: attributesOf(attributes), children: [] };
    parent.children.push(element);
    if (selfClosing !== '/') open.push(element);
  }
}

function attributesOf(text: string): Map<string, string> {
  return new Map(Array.from(text.matchAll(attribute), ([, name = '', value = '']) => [name, value]));
}

/** The element and everything in it, in source order. */
export function elementsIn(element: RmlElement): RmlElement[] {
  return [element, ...element.children.flatMap(elementsIn)];
}

export function printRml(element: RmlElement): string {
  return `${printElement(element, '')}\n`;
}

function printElement(element: RmlElement, indent: string): string {
  const attributes = Array.from(element.attributes, ([name, value]) => ` ${name}="${value}"`).join('');
  if (element.children.length === 0) return `${indent}<${element.name}${attributes}/>`;
  const children = element.children.map((child) => printElement(child, `${indent}    `));
  return [`${indent}<${element.name}${attributes}>`, ...children, `${indent}</${element.name}>`].join('\n');
}
