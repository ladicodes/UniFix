import { Link } from "@/components/link";

export default function NotFound() {
  return (
    <main className="min-h-svh bg-ground px-5 pt-28 md:px-8 md:pt-40 2xl:px-12">
      <h1 className="max-w-[9ch] text-5xl leading-[0.95] tracking-[-0.045em] md:text-8xl">This page isn’t here yet</h1>
      <p className="mt-3 max-w-md text-lg">UniFix is still being built. You can browse people on your campus for now.</p>
      <Link href="/" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-btn px-6 font-medium text-white">
        Back to home
      </Link>
    </main>
  );
}
