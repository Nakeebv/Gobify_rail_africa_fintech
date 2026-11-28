import { notFound } from "next/navigation";
import { Notice } from "@/components/ui";
import { BRAND } from "@/lib/brand";

const DOCS: Record<string, { title: string; sections: { h: string; p: string }[] }> = {
  terms: {
    title: "Terms of service",
    sections: [
      { h: "Who we are", p: `${BRAND.name} provides a multi-asset digital wallet and conversion to Nigerian naira, operated by ${BRAND.company} and delivered through licensed partners.` },
      { h: "Your account", p: "You must be 18 or older, verify your identity and keep your sign-in details and PIN private. You are responsible for activity that uses them." },
      { h: "Irreversible transfers", p: "Blockchain transfers cannot be reversed. Check the network and address before you send. We cannot recover funds sent to the wrong address." },
      { h: "Fees and rates", p: "Rates and fees are shown before you confirm. Price changes take effect after 30 days written notice." },
      { h: "Suspension", p: "We may hold or limit an account to meet legal duties, to investigate suspected fraud, or when a transfer fails screening." },
    ],
  },
  privacy: {
    title: "Privacy policy",
    sections: [
      { h: "What we collect", p: "Contact details, identity numbers such as BVN or NIN, a selfie for liveness, transaction records and device information for security." },
      { h: "Why we collect it", p: "To verify you, move your money, keep your account safe and meet anti-money-laundering rules." },
      { h: "Who we share it with", p: "Identity, wallet, card, banking and screening partners who process it for us under written agreements. Some partners store data outside Nigeria." },
      { h: "Your rights", p: "Under the Nigeria Data Protection Act you can ask to see, correct, move or delete your data, and you can object to some uses." },
    ],
  },
  risk: {
    title: "Risk disclosure",
    sections: [
      { h: "Price risk", p: "Rates move between the time you quote and the time a market settles. We lock quotes for a short time, not for long periods." },
      { h: "Network risk", p: "Networks can be congested, delayed or halted. Confirmation times are estimates." },
      { h: "Regulatory risk", p: "Rules for digital assets in Nigeria are changing. Services or limits may change as a result." },
      { h: "Not a bank", p: "Balances are not deposits with a bank and are not insured by a deposit scheme." },
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(DOCS).map((doc) => ({ doc }));
}

export default async function Legal({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  const d = DOCS[doc];
  if (!d) notFound();
  return (
    <div className="wrap max-w-3xl py-16 sm:py-24">
      <h1 className="text-[clamp(2.25rem,4.5vw,3.75rem)] font-semibold leading-[1.02]">{d.title}</h1>
      <div className="mt-6">
        <Notice tone="warn" title="Draft for legal review">This text is a placeholder for the sandbox. A Nigerian fintech lawyer must review it before launch.</Notice>
      </div>
      <div className="mt-10 space-y-8">
        {d.sections.map((s, i) => (
          <section key={s.h}>
            <h2 className="text-xl font-semibold">
              {i + 1}. {s.h}
            </h2>
            <p className="mt-2 text-[16px] leading-relaxed text-ink-2">{s.p}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
