import type { CvDocument } from "../core/resolver";
import { renderDocument } from "../render/render";
import type { Template, TemplateOptions } from "../templates/types";

const HOST_CLASS = "cv-print-host";
const STYLE_ATTR = "data-cv-print-style";

/** Imprime el mismo documento que se muestra en la vista Svelte. */
export function printCv(
  bodyHtml: string,
  doc: CvDocument,
  template: Template,
  options?: Partial<TemplateOptions>,
): void {
  const { styleCss } = renderDocument(bodyHtml, doc, template, options);
  printInCurrentDocument(bodyHtml, styleCss);
}

/**
 * Imprime en el documento principal, no en un iframe.
 *
 * Al imprimir desde el iframe Chromium ignora su `@page` (tamaño de papel y
 * márgenes) y lo fragmenta como un bloque cerrado: las páginas de 210x297 mm de
 * las plantillas se partían en dos páginas físicas con un trozo suelto.
 */
function printInCurrentDocument(bodyHtml: string, styleCss: string): void {
  removePrintNodes();

  const style = document.createElement("style");
  style.setAttribute(STYLE_ATTR, "");
  style.textContent = styleCss;

  const host = document.createElement("div");
  host.className = HOST_CLASS;
  host.innerHTML = bodyHtml;

  document.body.classList.add("cv-printing");
  document.body.append(style, host);
  window.addEventListener("afterprint", removePrintNodes, { once: true });
  window.print();
}

/** Quita el documento de impresión; se llama al terminar de imprimir. */
function removePrintNodes(): void {
  document.body.classList.remove("cv-printing");
  const nodes = document.querySelectorAll(`.${HOST_CLASS}, [${STYLE_ATTR}]`);
  for (const node of nodes) node.remove();
}
