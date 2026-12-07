import type { CategoryNode, Department, Product } from "@/lib/api/types";

/** Where each department lives on the storefront. */
export const DEPT_PATH: Record<Department, string> = { women: "/women", men: "/men", kids: "/kids", boys: "/kids/boys", girls: "/kids/girls" };

/** The department a product's breadcrumb starts with (unisex adult items have none: they are in both). */
export function departmentOf(audience: Product["audience"]): Department | null {
  return audience === "unisex" ? null : audience;
}

/** The chain of categories from the top down to `slug` (empty when `slug` is not in the tree). */
export function chainTo(tree: CategoryNode[], slug: string): CategoryNode[] {
  const bySlug = new Map(tree.map((n) => [n.slug, n]));
  const out: CategoryNode[] = [];
  for (let n = bySlug.get(slug); n && out.length < 10; n = n.parentSlug ? bySlug.get(n.parentSlug) : undefined) out.unshift(n);
  return out;
}

/** /men/vestes/doudounes */
export const categoryHref = (dept: Department, chain: { slug: string }[]) => `${DEPT_PATH[dept]}/${chain.map((c) => encodeURIComponent(c.slug)).join("/")}`;

/** Direct sub-categories of `slug` (top-level ones when null). */
export const childrenOf = (tree: CategoryNode[], slug: string | null) => tree.filter((n) => n.parentSlug === slug);
