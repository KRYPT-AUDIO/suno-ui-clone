import Link from 'next/link';

const Home = () => (
  <div className="mx-auto flex h-full max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
    <h1 className="text-3xl font-black">Onus</h1>
    <p className="text-white/50">The home feed isn’t built yet.</p>
    <Link href="/create" className="create-gradient rounded-full px-8 py-3">
      Make a song
    </Link>
  </div>
);

export default Home;
