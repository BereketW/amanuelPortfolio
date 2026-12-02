import Providers from "@/components/Providers";
import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import Showreel from "@/components/Showreel";
import Work from "@/components/Work";
import Reel from "@/components/Reel";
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
        <Reel />
        <Process />
        <About />
        <Contact />
      </main>
      <Footer />
    </Providers>
  );
}
