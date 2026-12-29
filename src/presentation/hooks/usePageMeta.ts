import { useEffect } from "react";

const SITE_NAME = "Irregular Mirror";
const descriptionTag = () =>
  document.querySelector<HTMLMetaElement>('meta[name="description"]');

// Los textos generales viven en index.html, que también leen los buscadores
// y las redes que no ejecutan JavaScript.
const defaultTitle = document.title || SITE_NAME;
const defaultDescription = descriptionTag()?.content ?? "";

/** Título de la pestaña y descripción de la página; sin datos, los generales. */
export function usePageMeta(title?: string | null, description?: string | null) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE_NAME}` : defaultTitle;
    const tag = descriptionTag();
    if (tag) tag.content = description || defaultDescription;
  }, [title, description]);
}
