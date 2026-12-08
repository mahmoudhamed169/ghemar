// A client's name in Arabic and English — the same rules as the backend's
// utils/clientName.js, so the screen and the server never disagree.
// No imports, so it runs under `node --test`.

const ARABIC_LETTERS = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/g;
const LATIN_LETTERS = /[A-Za-zÀ-ɏ]/g;

export type NameLanguage = "ar" | "en";

function clean(value: string | null | undefined) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

/** "ar" when most letters are Arabic, "en" when most are Latin, null with no letters. A tie counts as Arabic */
export function detectNameLanguage(name: string | null | undefined): NameLanguage | null {
  const text = clean(name);
  const ar = (text.match(ARABIC_LETTERS) || []).length;
  const en = (text.match(LATIN_LETTERS) || []).length;
  if (!ar && !en) return null;
  return ar >= en ? "ar" : "en";
}

/** "" is fine (it clears the field); otherwise the name must be written in its own language */
export function isNameInLanguage(value: string, lang: NameLanguage) {
  const text = clean(value);
  return !text || detectNameLanguage(text) === lang;
}

export interface ClientNameFields {
  name?: string | null;
  nameAr?: string | null;
  nameEn?: string | null;
}

/**
 * Both names for display. A client not migrated yet has only `name`: it goes
 * in the slot of its language.
 */
export function getClientNames(client: ClientNameFields | null | undefined) {
  if (!client) return { nameAr: null, nameEn: null };
  let nameAr = clean(client.nameAr) || null;
  let nameEn = clean(client.nameEn) || null;
  const name = clean(client.name);
  if (name && !nameAr && !nameEn) {
    if (detectNameLanguage(name) === "en") nameEn = name;
    else nameAr = name;
  }
  return { nameAr, nameEn };
}

/** one line, e.g. "محمد عبدالله / Mohammed Abdullah"; the page's language first */
export function formatClientName(client: ClientNameFields | null | undefined, lang: string = "ar") {
  const { nameAr, nameEn } = getClientNames(client);
  const parts = lang === "en" ? [nameEn, nameAr] : [nameAr, nameEn];
  return parts.filter((p, i, all): p is string => !!p && all.indexOf(p) === i).join(" / ");
}

/** which language's name the admin still has to fill in; null when both are there (or there is no name at all) */
export function missingNameLanguage(client: ClientNameFields | null | undefined): NameLanguage | null {
  const { nameAr, nameEn } = getClientNames(client);
  if (nameAr && !nameEn) return "en";
  if (nameEn && !nameAr) return "ar";
  return null;
}
