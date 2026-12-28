import { seedData } from './data.js';

export const STORAGE_KEY = 'zaifeixing-nav:v1';
const LEGACY_STORAGE_KEY = 'aster-nav:v1';

function cloneSeed() {
  return structuredClone(seedData);
}

function isUsableState(value) {
  return (
    Boolean(value) &&
    Array.isArray(value.categories) &&
    Array.isArray(value.sites) &&
    value.categories.length > 0 &&
    value.categories.every(
      (category) =>
        category &&
        typeof category.id === 'string' &&
        typeof category.name === 'string',
    ) &&
    value.sites.every(
      (site) =>
        site &&
        typeof site.id === 'string' &&
        typeof site.name === 'string' &&
        typeof site.url === 'string',
    )
  );
}

function normalizeSubcategories(value, categoryIds) {
  const subcategories = [];
  if (!Array.isArray(value)) return subcategories;
  const seen = new Set();
  for (const subcategory of value) {
    if (
      !subcategory ||
      typeof subcategory.id !== 'string' ||
      typeof subcategory.name !== 'string'
    ) {
      continue;
    }
    if (!categoryIds.has(subcategory.categoryId) || seen.has(subcategory.id)) continue;
    seen.add(subcategory.id);
    subcategories.push({
      id: subcategory.id,
      categoryId: subcategory.categoryId,
      name: subcategory.name,
    });
  }
  return subcategories;
}

function normalizeState(value) {
  const categories = value.categories.map((category) => ({
    id: category.id,
    name: category.name,
    icon: typeof category.icon === 'string' ? category.icon : 'auto_awesome',
    color: typeof category.color === 'string' ? category.color : '#1a73e8',
  }));
  const categoryIds = new Set(categories.map((category) => category.id));
  const subcategories = normalizeSubcategories(value.subcategories, categoryIds);
  const subcategoryOwners = new Map(
    subcategories.map((subcategory) => [subcategory.id, subcategory.categoryId]),
  );
  const sites = value.sites
    .filter((site) => categoryIds.has(site.categoryId))
    .map((site) => ({
      id: site.id,
      categoryId: site.categoryId,
      subcategoryId:
        typeof site.subcategoryId === 'string' &&
        subcategoryOwners.get(site.subcategoryId) === site.categoryId
          ? site.subcategoryId
          : null,
      name: site.name,
      url: site.url,
      description: typeof site.description === 'string' ? site.description : '',
      icon: typeof site.icon === 'string' ? site.icon : '',
    }));
  return { categories, subcategories, sites };
}

function parseStored(raw) {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return isUsableState(parsed) ? normalizeState(parsed) : null;
  } catch {
    return null;
  }
}

function loadState() {
  if (typeof window === 'undefined') return cloneSeed();
  try {
    const current = parseStored(window.localStorage.getItem(STORAGE_KEY));
    if (current) return current;
    const legacy = parseStored(window.localStorage.getItem(LEGACY_STORAGE_KEY));
    if (legacy) return legacy;
  } catch {
    return cloneSeed();
  }
  return cloneSeed();
}

export const nav = $state(loadState());

function createId(prefix) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function addSite(payload) {
  const site = { id: createId('site'), subcategoryId: null, ...payload };
  nav.sites.push(site);
  return site;
}

export function updateSite(id, payload) {
  const index = nav.sites.findIndex((site) => site.id === id);
  if (index === -1) return;
  nav.sites[index] = { ...nav.sites[index], ...payload };
}

export function deleteSite(id) {
  nav.sites = nav.sites.filter((site) => site.id !== id);
}

export function addCategory(payload) {
  const category = { id: createId('category'), ...payload };
  nav.categories.push(category);
  return category;
}

export function updateCategory(id, payload) {
  const index = nav.categories.findIndex((category) => category.id === id);
  if (index === -1) return;
  nav.categories[index] = { ...nav.categories[index], ...payload };
}

export function deleteCategory(id) {
  if (nav.categories.length <= 1) return false;
  nav.categories = nav.categories.filter((category) => category.id !== id);
  nav.subcategories = nav.subcategories.filter(
    (subcategory) => subcategory.categoryId !== id,
  );
  nav.sites = nav.sites.filter((site) => site.categoryId !== id);
  return true;
}

export function moveCategory(id, direction) {
  const index = nav.categories.findIndex((category) => category.id === id);
  const target = index + direction;
  if (index === -1 || target < 0 || target >= nav.categories.length) return false;
  const [category] = nav.categories.splice(index, 1);
  nav.categories.splice(target, 0, category);
  return true;
}

export function addSubcategory(payload) {
  const subcategory = { id: createId('subcategory'), ...payload };
  nav.subcategories.push(subcategory);
  return subcategory;
}

export function updateSubcategory(id, payload) {
  const index = nav.subcategories.findIndex((subcategory) => subcategory.id === id);
  if (index === -1) return;
  nav.subcategories[index] = { ...nav.subcategories[index], ...payload };
}

export function deleteSubcategory(id) {
  const index = nav.subcategories.findIndex((subcategory) => subcategory.id === id);
  if (index === -1) return false;
  nav.subcategories = nav.subcategories.filter((subcategory) => subcategory.id !== id);
  nav.sites = nav.sites.map((site) =>
    site.subcategoryId === id ? { ...site, subcategoryId: null } : site,
  );
  return true;
}

export function moveSubcategory(id, direction) {
  const current = nav.subcategories.find((subcategory) => subcategory.id === id);
  if (!current) return false;
  const siblings = nav.subcategories.filter(
    (subcategory) => subcategory.categoryId === current.categoryId,
  );
  const index = siblings.findIndex((subcategory) => subcategory.id === id);
  const target = index + direction;
  if (index === -1 || target < 0 || target >= siblings.length) return false;
  [siblings[index], siblings[target]] = [siblings[target], siblings[index]];
  nav.subcategories = [
    ...nav.subcategories.filter(
      (subcategory) => subcategory.categoryId !== current.categoryId,
    ),
    ...siblings,
  ];
  return true;
}
