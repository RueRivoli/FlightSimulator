import Image from "next/image";
import CesiumGlobe from "./components/CesiumGlobe";

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black mx-20">
      <main className="flex min-h-screen w-full max-w-full flex-col items-center justify-between py-10 px-4 bg-white dark:bg-black sm:items-start">
        <CesiumGlobe />
      </main>
    </div>
  );
}
