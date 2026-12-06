import GoldSilverHeader from "@/components/goldsilver/GoldSilverHeader";
import GoldSilverHero from "@/components/goldsilver/GoldSilverHero";
import GoldSilverServices from "@/components/goldsilver/GoldSilverServices";
import GoldSilverCollections from "@/components/goldsilver/GoldSilverCollections";
import GoldSilverConsultation from "@/components/goldsilver/GoldSilverConsultation";
import GoldSilverFooter from "@/components/goldsilver/GoldSilverFooter";

export default function GoldSilverPage() {
  return (
    <>
      <GoldSilverHeader />
      <GoldSilverHero />
      <GoldSilverCollections />
      <GoldSilverServices />
      <GoldSilverConsultation />
      <GoldSilverFooter />
    </>
  );
}
