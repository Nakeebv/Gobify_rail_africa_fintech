"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, Check, ScanFace, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { Logo } from "@/components/marks";
import { Button, Checkbox, Field, Input, Notice, OtpInput, Segmented, Select, Steps, cn } from "@/components/ui";
import { BRAND } from "@/lib/brand";

const STATES = ["Abia", "Abuja FCT", "Anambra", "Delta", "Edo", "Enugu", "Kaduna", "Kano", "Kwara", "Lagos", "Ogun", "Oyo", "Rivers"];
const steps = ["Identity", "Selfie", "Address", "PIN", "Done"];

export default function Onboarding() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [method, setMethod] = useState<"BVN" | "NIN">("BVN");
  const [idNum, setIdNum] = useState("");
  const [dob, setDob] = useState("");
  const [consent, setConsent] = useState(false);
  const [lookup, setLookup] = useState<"idle" | "busy" | "ok">("idle");
  const [live, setLive] = useState<"idle" | "running" | "ok">("idle");
  const [prompt, setPrompt] = useState(0);
  const [addr, setAddr] = useState({ line: "", city: "", state: "Lagos" });
  const [file, setFile] = useState<string>("");
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [err, setErr] = useState("");
  const prompts = ["Look straight at the camera", "Slowly turn your head left", "Now blink twice"];

  useEffect(() => {
    if (live !== "running") return;
    if (prompt >= prompts.length) {
      setLive("ok");
      return;
    }
    const t = setTimeout(() => setPrompt((p) => p + 1), 1400);
    return () => clearTimeout(t);
  }, [live, prompt, prompts.length]);

  const verifyId = () => {
    if (!/^\d{11}$/.test(idNum)) return setErr(`${method} must be 11 digits.`);
    if (!dob) return setErr("Enter your date of birth.");
    if (!consent) return setErr("Please give consent to check this number.");
    setErr("");
    setLookup("busy");
    setTimeout(() => setLookup("ok"), 1100);
  };
  const next = () => {
    setErr("");
    setStep((s) => s + 1);
  };
  const finishPin = () => {
    if (pin.length < 4) return setErr("Enter a 4 digit PIN.");
    if (pin !== pin2) return setErr("The PINs do not match.");
    next();
  };

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-rule">
        <div className="wrap flex h-[72px] items-center justify-between">
          <Link href="/">
            <Logo />
          </Link>
          <Link href="/app" className="text-sm font-medium text-ink-2 underline underline-offset-4 hover:text-ink">
            Skip for now
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-xl px-5 py-12">
        <Steps steps={steps} current={step} />
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }} className="mt-10">
            {step === 0 && (
              <div>
                <h1 className="text-[32px] font-semibold leading-tight">Confirm who you are</h1>
                <p className="mt-2 text-muted">We check this against the national record. It opens Tier 1 right away.</p>
                <div className="mt-7 space-y-5">
                  <Segmented options={[{ id: "BVN", label: "BVN" }, { id: "NIN", label: "NIN" }]} value={method} onChange={(m) => { setMethod(m); setLookup("idle"); }} />
                  <Field label={`${method} (11 digits)`} hint={method === "BVN" ? "Dial *565*0# on your registered phone to see your BVN." : "Your National Identification Number."}>
                    <Input inputMode="numeric" maxLength={11} value={idNum} onChange={(e) => { setIdNum(e.target.value.replace(/\D/g, "")); setLookup("idle"); }} placeholder="22212345678" className="num" />
                  </Field>
                  <Field label="Date of birth">
                    <Input type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
                  </Field>
                  <Checkbox checked={consent} onChange={setConsent}>
                    I allow {BRAND.name} to verify this number with the issuing authority.
                  </Checkbox>
                  {err && <p className="text-[13px] text-error">{err}</p>}
                  {lookup === "ok" && <Notice tone="success" title="Record found">Name on record: ADAEZE OKONKWO. It matches your sign-up name.</Notice>}
                  {lookup !== "ok" ? (
                    <Button variant="dark" size="lg" full loading={lookup === "busy"} onClick={verifyId}>
                      Verify {method}
                    </Button>
                  ) : (
                    <Button variant="primary" size="lg" full onClick={next}>
                      Continue
                    </Button>
                  )}
                </div>
              </div>
            )}

            {step === 1 && (
              <div>
                <h1 className="text-[32px] font-semibold leading-tight">A quick selfie check</h1>
                <p className="mt-2 text-muted">We check you are a real person and match your ID. Nothing is shared.</p>
                <div className="mt-7 flex flex-col items-center">
                  <div className={cn("relative flex size-60 items-center justify-center overflow-hidden rounded-full border-4 bg-paper-2 transition-colors", live === "ok" ? "border-success" : live === "running" ? "border-accent" : "border-rule")}>
                    {live === "ok" ? (
                      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring" }} className="flex size-20 items-center justify-center rounded-full bg-success text-paper">
                        <Check size={40} strokeWidth={3} />
                      </motion.div>
                    ) : (
                      <>
                        <ScanFace size={120} strokeWidth={1} className="text-ink-2/50" />
                        {live === "running" && <div className="scan-line absolute inset-x-0 top-0 h-1 bg-accent" />}
                      </>
                    )}
                  </div>
                  <p className="mt-6 min-h-6 text-center font-display text-lg font-medium" aria-live="polite">
                    {live === "idle" && "Find good light and remove glasses"}
                    {live === "running" && prompts[Math.min(prompt, prompts.length - 1)]}
                    {live === "ok" && "Liveness confirmed"}
                  </p>
                  <div className="mt-6 w-full">
                    {live === "ok" ? (
                      <Button variant="primary" size="lg" full onClick={next}>
                        Continue
                      </Button>
                    ) : (
                      <Button variant="dark" size="lg" full icon={<Camera size={18} />} loading={live === "running"} onClick={() => { setPrompt(0); setLive("running"); }}>
                        Start the check
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <h1 className="text-[32px] font-semibold leading-tight">Where do you live?</h1>
                <p className="mt-2 text-muted">Needed for Tier 2. A proof of address lifts you to Tier 3 later.</p>
                <div className="mt-7 space-y-5">
                  <Field label="Street address">
                    <Input value={addr.line} onChange={(e) => setAddr({ ...addr, line: e.target.value })} placeholder="14 Adeola Odeku Street" />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="City">
                      <Input value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} placeholder="Victoria Island" />
                    </Field>
                    <Field label="State">
                      <Select value={addr.state} onChange={(e) => setAddr({ ...addr, state: e.target.value })}>
                        {STATES.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                  <label className="flex cursor-pointer items-center gap-4 rounded-ctl border border-dashed border-ink-2/40 px-4 py-4 text-sm transition-colors hover:bg-paper-2">
                    <Upload size={20} className="text-muted" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{file || "Upload a utility bill (optional)"}</span>
                      <span className="text-[13px] text-muted">PDF or image, dated within 3 months</span>
                    </span>
                    <input type="file" className="sr-only" accept="image/*,.pdf" onChange={(e) => setFile(e.target.files?.[0]?.name ?? "")} />
                  </label>
                  {err && <p className="text-[13px] text-error">{err}</p>}
                  <Button variant="primary" size="lg" full onClick={() => (addr.line.trim() && addr.city.trim() ? next() : setErr("Enter your street and city."))}>
                    Continue
                  </Button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <h1 className="text-[32px] font-semibold leading-tight">Set a transaction PIN</h1>
                <p className="mt-2 text-muted">You will enter this to convert, withdraw and fund cards.</p>
                <div className="mt-7 space-y-5">
                  <Field label="New PIN">
                    <OtpInput length={4} value={pin} onChange={setPin} mask />
                  </Field>
                  <Field label="Repeat PIN">
                    <OtpInput length={4} value={pin2} onChange={setPin2} mask />
                  </Field>
                  {err && <p className="text-[13px] text-error">{err}</p>}
                  <Button variant="dark" size="lg" full onClick={finishPin}>
                    Save PIN and submit
                  </Button>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="text-center">
                <motion.div initial={{ scale: 0.4, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 16 }} className="mx-auto flex size-20 items-center justify-center rounded-full bg-accent text-accent-ink">
                  <Check size={40} strokeWidth={3} />
                </motion.div>
                <h1 className="mt-6 text-[32px] font-semibold leading-tight">You are in</h1>
                <p className="mx-auto mt-2 max-w-sm text-muted">Tier 1 is open now. Tier 2 is under review and usually clears in a few minutes.</p>
                <div className="mt-8 flex flex-col gap-3">
                  <Button variant="dark" size="lg" full onClick={() => router.push("/app")}>
                    Go to my dashboard
                  </Button>
                  <Button variant="secondary" size="lg" full href="/app/kyc">
                    View verification status
                  </Button>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
