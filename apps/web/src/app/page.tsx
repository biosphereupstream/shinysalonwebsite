import React from "react";
import { getContentBySection } from "@/app/actions/content";
import { HomeScrollytellingClient } from "@/components/home/HomeScrollytellingClient";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [rawHero, rawServices, rawContact] = await Promise.all([
    getContentBySection("Hero"),
    getContentBySection("Home_Services"),
    getContentBySection("Contact"),
  ]);

  const content = [...rawHero, ...rawServices, ...rawContact].reduce(
    (acc, curr) => ({ ...acc, [curr.id]: curr.value }),
    {} as Record<string, string>
  );

  const defaultServices = [
    {
      title: content.home_service_1_title || "Cut & Blow · Hair Treatment",
      desc:
        content.home_service_1_desc ||
        "Cut, Cuci, Blow, Catok, Creambath, Hair Mask & Hair Spa Keratin.",
    },
    {
      title: content.home_service_2_title || "Keratin Treat",
      desc:
        content.home_service_2_desc ||
        "Perawatan Keratin Smoothing dan Filler untuk rambut lurus sehat berkilau seperti sutra.",
    },
    {
      title: content.home_service_3_title || "Hair Coloring",
      desc:
        content.home_service_3_desc ||
        "Seluruh Rambut, Bleaching, Peekaboo, Highlight, dan Ombre dengan hasil memukau.",
    },
  ];

  let homeServices = defaultServices;
  if (content.home_services_list) {
    try {
      const parsed = JSON.parse(content.home_services_list);
      if (Array.isArray(parsed) && parsed.length > 0) homeServices = parsed;
    } catch {
      // keep defaultServices
    }
  }

  return <HomeScrollytellingClient content={content} homeServices={homeServices} />;
}
