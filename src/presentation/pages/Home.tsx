import React from "react";
import { useQuery } from "@tanstack/react-query";
import HeroSection from "../components/home/HeroSection";
import FeaturedProducts from "../components/home/FeaturedProducts";
import ValueProps from "../components/home/ValueProps";

import { useServices } from "../services";

export default function Home() {
  const { products } = useServices();
  const { data: featuredProducts = [] } = useQuery({
    queryKey: ["products", "featured"],
    queryFn: () => products.list({ featured: true, active: true }),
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
