type Hijo = Node | string | null | undefined | false;

/** Crea un elemento. Los textos entran siempre como texto, nunca como HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...hijos: Hijo[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'style') e.style.cssText = String(v);
    else e.setAttribute(k, String(v));
  }
  e.append(...hijos.filter((x): x is Node | string => !!x));
  return e;
}
export const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
