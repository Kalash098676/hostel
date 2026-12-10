import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, BedDouble, Bell, Check, ClipboardCheck, MessageSquareWarning, ShieldCheck,
  SlidersHorizontal, Sparkles, UserPlus, Users, UtensilsCrossed,
} from "lucide-react";
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import { rotatingTexts } from "./Constants";

const FEATURES = [
  { icon: Users, title: "Roommate matching", text: "A compatibility score built from sleep schedule, study habits, cleanliness and noise tolerance." },
  { icon: MessageSquareWarning, title: "Complaint tracking", text: "Report an issue in seconds and follow it from pending to resolved." },
  { icon: ShieldCheck, title: "Visitor passes", text: "Students request passes; wardens approve them with a unique pass code." },
  { icon: BedDouble, title: "Room allocation", text: "Live occupancy for every room, with capacity and hostel checks built in." },
  { icon: UtensilsCrossed, title: "Mess menu & feedback", text: "A weekly menu everyone can see, and ratings that tell the mess what works." },
  { icon: Bell, title: "Announcements & SOS", text: "Broadcast updates to all residents, and get emergency alerts instantly." },
];

const STEPS = [
  { icon: UserPlus, title: "Create your account", text: "Sign up with your college email and complete your profile." },
  { icon: SlidersHorizontal, title: "Share your preferences", text: "Tell us how you live — sleep, study, guests and more." },
  { icon: ClipboardCheck, title: "Get matched & settled", text: "Your warden runs matching and assigns your room." },
];

const SHOWCASE = [
  {
    img: "/roommatematch.jpg",
    title: "Find people you’ll actually enjoy living with",
    text: "Every student fills in the same seven lifestyle questions. The matching engine scores every pair and groups the most compatible students by room size and hostel.",
    points: ["Weighted compatibility score", "Groups of 2, 3 or 4", "Wardens review before assigning"],
  },
  {
    img: "/issuereporting.png",
    title: "Issues reported, tracked and closed",
    text: "Students raise complaints with a category and description. Wardens triage by priority, update status, and students see progress without chasing anyone.",
    points: ["Priority triage", "Status updates", "Full history per student"],
  },
  {
    img: "/simplifiedhostellife.png",
    title: "One dashboard for the whole hostel",
    text: "Occupancy, pending passes, open complaints and feedback ratings at a glance — plus CSV reports when you need them.",
    points: ["Live metrics", "CSV exports", "Light & dark mode"],
  },
];

function RotatingWord() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % rotatingTexts.length), 2800);
    return () => clearInterval(t);
  }, []);
  return (
    <span key={i} className="inline-block animate-pop-in bg-gradient-to-r from-brand-600 to-accent-600 bg-clip-text text-transparent dark:from-brand-300 dark:to-accent-500">
      {rotatingTexts[i]}
    </span>
  );
}

export default function Landing() {
  return (
    <div className="min-h-dvh bg-canvas">
      <Header />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            className="pointer-events-none absolute inset-x-0 -top-40 h-[480px] bg-[radial-gradient(60%_60%_at_50%_0%,var(--color-brand-100),transparent)] opacity-70 dark:bg-[radial-gradient(60%_60%_at_50%_0%,var(--color-brand-900),transparent)]"
            aria-hidden
          />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pt-14 pb-16 sm:px-6 md:pt-20 lg:grid-cols-[1.1fr_1fr] lg:px-8 lg:pb-24">
            <div className="text-center lg:text-left">
              <span className="badge badge-brand mb-5">
                <Sparkles className="h-3.5 w-3.5" aria-hidden /> Smart hostel management
              </span>
              <h1 className="text-4xl leading-[1.1] font-semibold tracking-tight text-ink sm:text-5xl lg:text-6xl">
                Your portal for
                <br />
                <RotatingWord />
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-ink-2 sm:text-lg lg:mx-0">
                UniNest matches students with compatible roommates and gives wardens one place to run rooms, complaints, visitor
                passes and the mess.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
                <Link to="/signup" className="btn btn-primary btn-lg">
                  Get started <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/login" className="btn btn-secondary btn-lg">
                  Log in
                </Link>
              </div>
              <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-ink-3 lg:justify-start">
                {["Free for students", "Works on any device", "Light & dark mode"].map((t) => (
                  <li key={t} className="flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-accent-600" aria-hidden /> {t}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              <div className="card overflow-hidden p-6 sm:p-10">
                <div className="rounded-xl bg-gradient-to-br from-brand-50 to-accent-50 p-4 dark:from-brand-950 dark:to-surface-2">
                  <img
                    src="/student_accomodation1.png"
                    alt="Diagram of UniNest connecting students, parents, wardens and staff around student accommodation, matching, mess feedback and complaints"
                    width="500"
                    height="500"
                    className="mx-auto w-full max-w-sm"
                    fetchPriority="high"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature grid */}
        <section id="features" className="scroll-mt-16 border-t border-line bg-surface py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="eyebrow">Features</p>
              <h2 className="mt-2 text-3xl font-semibold text-ink sm:text-4xl">Everything a hostel runs on</h2>
              <p className="mt-3 text-ink-3">From the day a student signs up to the day they move out.</p>
            </div>
            <div className="mt-12 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <div key={title} className="bg-surface p-6 sm:p-7">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <h3 className="mt-4 font-semibold text-ink">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-3">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-16 py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="eyebrow">How it works</p>
              <h2 className="mt-2 text-3xl font-semibold text-ink sm:text-4xl">Settled in three steps</h2>
            </div>
            <ol className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {STEPS.map(({ icon: Icon, title, text }, i) => (
                <li key={title} className="card card-pad relative">
                  <span className="absolute top-5 right-5 text-sm font-semibold tabular-nums text-ink-3">0{i + 1}</span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-50 text-accent-700 dark:bg-accent-500/10 dark:text-accent-500">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <h3 className="mt-4 font-semibold text-ink">{title}</h3>
                  <p className="mt-1.5 text-sm text-ink-3">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Showcase */}
        <section id="about" className="scroll-mt-16 border-t border-line bg-surface py-16 sm:py-24">
          <div className="mx-auto max-w-7xl space-y-16 px-4 sm:px-6 lg:space-y-24 lg:px-8">
            {SHOWCASE.map(({ img, title, text, points }, i) => (
              <div key={title} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
                <div className={`overflow-hidden rounded-2xl border border-line bg-surface-2 shadow-[var(--shadow-card)] ${i % 2 ? "lg:order-2" : ""}`}>
                  <img src={img} alt="" width="592" height="320" loading="lazy" className="aspect-[592/320] w-full object-cover" />
                </div>
                <div>
                  <h3 className="text-2xl font-semibold text-ink sm:text-3xl">{title}</h3>
                  <p className="mt-3 leading-relaxed text-ink-2">{text}</p>
                  <ul className="mt-5 space-y-2">
                    {points.map((p) => (
                      <li key={p} className="flex items-center gap-2.5 text-sm text-ink-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-50 text-accent-700 dark:bg-accent-500/10 dark:text-accent-500">
                          <Check className="h-3.5 w-3.5" aria-hidden />
                        </span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-3xl bg-brand-950 px-6 py-12 text-center sm:px-12 sm:py-16">
              <div
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_80%_at_50%_0%,var(--color-brand-700),transparent)] opacity-60"
                aria-hidden
              />
              <div className="relative">
                <h2 className="text-2xl font-semibold text-white sm:text-4xl">Ready to make hostel life easier?</h2>
                <p className="mx-auto mt-3 max-w-xl text-brand-100">Create your student account in under a minute.</p>
                <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                  <Link to="/signup" className="btn btn-lg bg-white text-brand-900 hover:bg-brand-50">
                    Create account <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link to="/login" className="btn btn-lg border border-white/25 text-white hover:bg-white/10">
                    Warden log in
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
