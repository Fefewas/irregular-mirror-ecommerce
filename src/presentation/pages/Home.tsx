import React from "react";
import { useQuery } from "@tanstack/react-query";
import HeroSection from "../components/home/HeroSection";
import FeaturedProducts from "../components/home/FeaturedProducts";
import ValueProps from "../components/home/ValueProps";

import { usePageMeta } from "../hooks/usePageMeta";
import { PRODUCTS_STALE_MS } from "../lib/queryCache";
import { useServices } from "../services";

export default function Home() {
  usePageMeta();
  const { products } = useServices();
  const { data: featuredProducts = [] } = useQuery({
    queryKey: ["products", "featured"],
    queryFn: () => products.list({ featured: true, active: true }),
    staleTime: PRODUCTS_STALE_MS,
  });

  return (
    <>
      <HeroSection
        heroImage={
          "https://qrskelpxuuoptbgrgsbv.supabase.co/storage/v1/object/public/Products/Guitar%20mirror/placeholderimage.jpg"
        }
      />
      <FeaturedProducts products={featuredProducts} />
      <ValueProps />
    </>
  );
}
