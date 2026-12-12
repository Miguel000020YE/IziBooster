import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "IziBooster — Panel SMM Afrique de l'Ouest",
    short_name: "IziBooster",
    description:
      "Boostez vos réseaux sociaux en 1 clic avec Wave, Orange Money, MTN MoMo et Moov en FCFA (XOF) et USD.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#7c3aed",
    lang: "fr",
    icons: [
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
