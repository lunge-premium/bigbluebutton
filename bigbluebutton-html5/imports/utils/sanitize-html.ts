const ALLOWED_TAGS = new Set([
  'a', 'b', 'blockquote', 'br', 'code', 'del', 'em', 'h1', 'h2', 'h3', 'h4',
  'h5', 'h6', 'hr', 'i', 'li', 'ol', 'p', 'pre', 's', 'span', 'strong', 'sub',
  'sup', 'u', 'ul',
]);

const ALLOWED_ATTRS: Record<string, Set<string>> = {
  a: new Set(['href', 'target', 'rel', 'title']),
  span: new Set(['class']),
  code: new Set(['class']),
};

const isUnsafeUrl = (value: string): boolean => {
  const normalized = value.replaceAll(/\s+/g, '').toLowerCase();
  return (
    normalized.startsWith('javascript:')
    || normalized.startsWith('data:')
    || normalized.startsWith('vbscript:')
  );
};

const sanitizeElement = (element: Element): void => {
  const tagName = element.tagName.toLowerCase();
  const allowedForTag = ALLOWED_ATTRS[tagName];

  for (const attr of Array.from(element.attributes)) {
    const attrName = attr.name.toLowerCase();
    if (!allowedForTag?.has(attrName) || (attrName === 'href' && isUnsafeUrl(attr.value))) {
      element.removeAttribute(attr.name);
    }
  }
};

const sanitizeNode = (node: Node): void => {
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType !== Node.ELEMENT_NODE) {
      continue;
    }

    const el = child as Element;
    const tagName = el.tagName.toLowerCase();

    if (!ALLOWED_TAGS.has(tagName)) {
      if (tagName === 'script' || tagName === 'style' || tagName === 'iframe' || tagName === 'object') {
        el.remove();
      } else {
        sanitizeNode(el);
        while (el.firstChild) {
          node.insertBefore(el.firstChild, el);
        }
        el.remove();
      }
      continue;
    }

    sanitizeElement(el);
    sanitizeNode(el);
  }
};

export const sanitizeHtml = (html: string): string => {
  if (!html || typeof DOMParser === 'undefined') {
    return html || '';
  }

  const doc = new DOMParser().parseFromString(html, 'text/html');
  sanitizeNode(doc.body);
  return doc.body.innerHTML;
};

export default sanitizeHtml;
