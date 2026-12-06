import React from "react";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import { CategoryGrid } from "@/components/home/CategoryGrid";
import { FlashSale } from "@/components/home/FlashSale";
import { FeaturedProducts } from "@/components/home/FeaturedProducts";
import { CompareTeaser } from "@/components/home/CompareTeaser";

export default function HomePage() {
  return (
    <div className="flex flex-col gap-4 pb-12">
      <HeroCarousel />
      <CategoryGrid />
      <FlashSale />
      <FeaturedProducts />
      <CompareTeaser />
    </div>
  );
}
