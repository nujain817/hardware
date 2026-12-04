import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { loadShop } from "@/lib/shop";
import { slugify } from "@/lib/services/catalog";
import { Listing, type SearchParams } from "@/components/listing";

type Props = { params: Promise<{ menu: string }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { menu } = await params;
  const shop = await loadShop();
  return { title: shop.menus.find((m) => slugify(m.name) === menu)?.name ?? "Shop" };
}

export default async function MenuPage({ params, searchParams }: Props) {
  const [{ menu }, sp, shop] = await Promise.all([params, searchParams, loadShop()]);
  const m = shop.menus.find((x) => slugify(x.name) === menu);
  if (!m) notFound();
  return <Listing shop={shop} title={m.name} base={`/c/${menu}`} sp={sp} scope={{ menu: m.name }} />;
}
