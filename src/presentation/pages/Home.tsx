import React from "react";
import { useQuery } from "@tanstack/react-query";
import HeroSection from "../components/home/HeroSection";
import FeaturedProducts from "../components/home/FeaturedProducts";
import ValueProps from "../components/home/ValueProps";
import { getProducts } from "../services/api/products";

export default function Home() {
  const { data: featuredProducts = [], isLoading } = useQuery({
    queryKey: ["products", "featured"],
    queryFn: () => getProducts({ featured: true }),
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
