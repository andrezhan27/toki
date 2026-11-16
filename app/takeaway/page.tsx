import Footer from "@/components/Footer";
import MenuPageContent from "@/components/MenuPageContent";
import Navbar from "@/components/Navbar";
import { pageMetadata } from "@/lib/seo";
import { takeawayCategories } from "@/lib/takeaway-data";

export const metadata = pageMetadata(
  "Menu Takeaway em Leça da Palmeira | TOKI Sushi",
  "Veja o menu takeaway do TOKI Sushi em Leça da Palmeira, Matosinhos, com fotografias de combinados, sushi, sashimi, entradas e pratos quentes.",
  "/takeaway",
);

export default function TakeawayPage() {
  return (
    <>
      <Navbar />
      <main id="main-content">
        <MenuPageContent categories={takeawayCategories} takeaway />
      </main>
      <Footer />
    </>
  );
}
