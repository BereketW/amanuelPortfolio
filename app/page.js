import Providers from "@/components/Providers";
import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import Showreel from "@/components/Showreel";
import Work from "@/components/Work";
import ReelStrip from "@/components/ReelStrip";
import Process from "@/components/Process";
import About from "@/components/About";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <Providers>
      <Nav />
      <main>
        <Hero />
        <Showreel />
        <Work />
        <ReelStrip />
        <Process />
        <About />
        <Contact />
      </main>
      <Footer />
    </Providers>
  );
}
