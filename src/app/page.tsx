import Link from "next/link";

export default function Home() {
  return (
    <div className="py-10 md:py-16">
      <p className="stamp text-teal-deep">Phase 1 · Test version</p>
      <h1 className="mt-4 max-w-3xl font-display text-4xl font-black leading-tight md:text-6xl">
        Business idea hai? Pehle use <span className="text-brick">saaf</span> karo, paisa baad me lagao.
      </h1>
      <p className="mt-5 max-w-2xl text-lg text-ink-soft">
        AgentLuice ek AI consultant hai. Tum apna idea batate ho, wo ek-ek sawal
        poochh kar samajhta hai, aur ek structured <strong>Business Brief</strong> banata
        hai — jo tum khud padh aur edit kar sakte ho.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/signup" className="rounded-full bg-brick px-6 py-3 font-bold text-white">Apna idea shuru karo</Link>
        <Link href="/login" className="rounded-full border border-line px-6 py-3 font-bold">Login</Link>
      </div>

      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {[
          ["1. Baat karo", "Form nahi, baat-cheet. Consultant ek sawal ek baar poochta hai, aur jo tum bata chuke ho wo dobara nahi poochta."],
          ["2. Brief banao", "Idea, customer, problem, offer, budget, risk — sab ek saaf brief me. Har version save rehta hai, purana wapas la sakte ho."],
          ["3. Sujhaav lo", "Jaankari kaafi hone par hi recommendations milti hain — har ek ke peeche wajah aur saboot ka label."],
        ].map(([t, d]) => (
          <article key={t} className="receipt rounded-xl p-5">
            <h2 className="font-display text-xl font-black">{t}</h2>
            <p className="mt-2 text-sm text-ink-soft">{d}</p>
          </article>
        ))}
      </div>

      <section className="receipt mt-8 rounded-xl p-5 md:p-7">
        <h2 className="font-display text-2xl font-black">Sach ye hai — AI ki seema</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-ink-soft">
          <li>AI bina saboot ke market ka number <strong>nahi</strong> dega. Har baat <strong>Verified / Inferred / Unknown</strong> me banti hai.</li>
          <li>Ye salah hai, guarantee nahi. Bada paisa lagane se pehle asli customers se baat karo.</li>
          <li>Abhi test version hai — asli AI judne tak jawab labelled fallback se aate hain, aur ye screen par saaf dikhta hai.</li>
          <li>Website builder, ads aur payment Phase 1 me nahi hain.</li>
        </ul>
      </section>
    </div>
  );
}
