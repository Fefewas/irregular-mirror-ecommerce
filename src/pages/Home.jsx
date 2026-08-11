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
          "https://imagenes2.eltiempo.com/files/image_414_314/uploads/2020/07/16/5f10df0cebad0.jpeg"
        }
      />
      <FeaturedProducts products={featuredProducts} />
      <ValueProps />
    </>
  );
}
