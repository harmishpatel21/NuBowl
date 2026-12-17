import { useMemo, useState } from "react";
import { Link } from "wouter";
import { AlertTriangle, ArrowLeft, CheckCircle, Minus, Plus, Truck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { oatsProducts, smoothieProducts } from "@shared/products";
import {
  PACKS,
  PAYMENT_METHODS,
  ETRANSFER_EMAIL,
  computeTotals,
  formatCents,
  getPack,
  type PackId,
  type PaymentMethod,
} from "@shared/pricing";
import { orderSchema, type OrderResponse } from "@shared/order";
import {
  DELIVERY_AREA_LIST,
  OUTSIDE_AREA_MESSAGE,
  POSTAL_CODE_EXAMPLE,
  POSTAL_CODE_RE,
  isInDeliveryArea,
  normalizePostalCode,
} from "@shared/delivery";
import { DELIVERY_WINDOW_MESSAGE, deliveryWindow } from "@shared/dates";

type FieldErrors = Partial<Record<string, string>>;

function initialFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const pack = (getPack(params.get("pack") ?? "")?.id ?? "trio") as PackId;
  const flavour = params.get("flavour");
  const qty: Record<string, number> = {};
  if (flavour && [...oatsProducts, ...smoothieProducts].some((p) => p.name === flavour)) {
    qty[flavour] = 1;
  }
  return { pack, qty };
}

export default function OrderPage() {
  const initial = useMemo(initialFromUrl, []);
  const [packId, setPackId] = useState<PackId>(initial.pack);
  const [qty, setQty] = useState<Record<string, number>>(initial.qty);
  const [details, setDetails] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    postalCode: "",
    deliveryDate: "",
    notes: "",
    company: "",
  });
  const [payment, setPayment] = useState<PaymentMethod>("etransfer");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [placed, setPlaced] = useState<OrderResponse | null>(null);

  const pack = getPack(packId)!;
  const totals = computeTotals(pack);
  const chosen = Object.values(qty).reduce((n, q) => n + q, 0);
  const remaining = pack.cups - chosen;
  const postal = normalizePostalCode(details.postalCode);
  const outsideArea = POSTAL_CODE_RE.test(postal) && !isInDeliveryArea(postal);

  // Same Toronto-time window the server enforces, whatever the customer's time zone.
  const dateWindow = deliveryWindow();

  const changeQty = (name: string, delta: number) => {
    setQty((prev) => {
      const next = Math.max(0, (prev[name] ?? 0) + delta);
      if (delta > 0 && chosen >= pack.cups) return prev;
      const copy = { ...prev, [name]: next };
      if (next === 0) delete copy[name];
      return copy;
    });
  };

  const selectPack = (id: PackId) => {
    setPackId(id);
    // Trim flavours if the new pack is smaller.
    const cups = getPack(id)!.cups;
    setQty((prev) => {
      let left = cups;
      const trimmed: Record<string, number> = {};
      for (const [name, q] of Object.entries(prev)) {
        if (left <= 0) break;
        trimmed[name] = Math.min(q, left);
        left -= trimmed[name];
      }
      return trimmed;
    });
  };

  const setField = (key: keyof typeof details) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setDetails((d) => ({ ...d, [key]: e.target.value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const payload = {
      pack: packId,
      flavours: Object.entries(qty).map(([name, q]) => ({ name, qty: q })),
      ...details,
      paymentMethod: payment,
    };
    const showFieldErrors = (fe: FieldErrors) => {
      setErrors(fe);
      // Wait for React to render the messages before scrolling to the first one.
      requestAnimationFrame(() =>
        document.querySelector("[data-error='true']")?.scrollIntoView({ behavior: "smooth", block: "center" }),
      );
    };
    const parsed = orderSchema.safeParse(payload);
    if (!parsed.success) {
      const fe: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!fe[key]) fe[key] = issue.message;
      }
      // The delivery window depends on "today": let the server decide it (its answer is shown
      // inline), so a customer whose device clock is off isn't blocked locally.
      if (fe.deliveryDate === DELIVERY_WINDOW_MESSAGE) delete fe.deliveryDate;
      if (Object.keys(fe).length > 0) {
        showFieldErrors(fe);
        return;
      }
    }
    setErrors({});
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      // Show the server's per-field messages next to the fields, as for client-side errors.
      const serverFieldErrors: Record<string, string[] | undefined> | undefined = data.issues?.fieldErrors;
      if (res.status === 400 && serverFieldErrors && Object.keys(serverFieldErrors).length > 0) {
        const fe: FieldErrors = {};
        for (const [key, messages] of Object.entries(serverFieldErrors)) if (messages?.[0]) fe[key] = messages[0];
        showFieldErrors(fe);
      }
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      setPlaced(data as OrderResponse);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (placed) {
    return (
      <main className="min-h-screen gradient-bg flex items-center justify-center px-4 py-20">
        <div className="bg-white rounded-2xl shadow-xl p-8 md:p-12 max-w-lg w-full text-center">
          <div className="h-16 w-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="h-9 w-9 text-green-600" />
          </div>
          <h1 className="text-3xl font-poppins font-bold text-primary mb-2">Order received!</h1>
          <p className="text-gray-600 mb-6">
            Thanks, {details.name.split(" ")[0]}. Your order number is{" "}
            <span className="font-semibold text-gray-900">{placed.orderNumber}</span>.
          </p>
          <div className="bg-cream/40 rounded-xl p-5 text-left text-gray-700 mb-8">
            <p className="font-semibold text-gray-900 mb-1">Total: {formatCents(placed.totalCents)}</p>
            {payment === "etransfer" ? (
              <p>
                Please send an Interac e-Transfer for {formatCents(placed.totalCents)} to{" "}
                <span className="font-semibold">{ETRANSFER_EMAIL}</span> and put{" "}
                <span className="font-semibold">{placed.orderNumber}</span> in the message. We'll confirm your
                delivery once it arrives.
              </p>
            ) : (
              <p>Please have {formatCents(placed.totalCents)} ready in cash when your order is delivered.</p>
            )}
            <p className="mt-3 text-sm text-gray-500">
              We'll contact you at {details.email} or {details.phone} to confirm your delivery on {details.deliveryDate}.
            </p>
          </div>
          <Link href="/" className="text-primary font-medium hover:underline">
            Back to home
          </Link>
        </div>
      </main>
    );
  }

  const errorText = (key: string) =>
    errors[key] ? (
      <p className="text-sm text-red-600 mt-1" data-error="true">
        {errors[key]}
      </p>
    ) : null;

  return (
    <main className="min-h-screen bg-[#FFF5E4] py-10 md:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link href="/" className="inline-flex items-center text-primary font-medium mb-8 hover:underline">
          <ArrowLeft className="h-4 w-4 mr-1" /> Back to NuBowl
        </Link>
        <h1 className="text-4xl md:text-5xl font-poppins font-bold text-primary mb-3">Place your order</h1>
        <p className="text-lg text-gray-600 mb-10">Pick a pack, mix &amp; match flavours, and we'll deliver to {DELIVERY_AREA_LIST}.</p>

        <form onSubmit={onSubmit} noValidate className="lg:grid lg:grid-cols-12 lg:gap-10 items-start">
          <div className="lg:col-span-8 space-y-8">
            {/* 1. Pack */}
            <section className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
              <h2 className="text-2xl font-poppins font-semibold text-gray-800 mb-5">1. Choose your pack</h2>
              <div className="grid sm:grid-cols-3 gap-4">
                {PACKS.map((p) => (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => selectPack(p.id)}
                    aria-pressed={packId === p.id}
                    className={`rounded-xl border-2 p-5 text-left transition-all ${
                      packId === p.id ? "border-primary bg-primary/5 shadow-md" : "border-gray-200 hover:border-primary/50"
                    }`}
                  >
                    <div className="font-semibold text-gray-900">{p.name}</div>
                    <div className="text-sm text-gray-500 mb-2">
                      {p.cups} cup{p.cups > 1 ? "s" : ""}
                    </div>
                    <div className="text-2xl font-bold text-accent">{formatCents(p.priceCents)}</div>
                    <div className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                      {p.freeDelivery ? (
                        <>
                          <Truck className="h-3.5 w-3.5" /> Free delivery
                        </>
                      ) : (
                        <>+ {formatCents(computeTotals(p).deliveryCents)} delivery</>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* 2. Flavours */}
            <section className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
                <h2 className="text-2xl font-poppins font-semibold text-gray-800">2. Pick your flavours</h2>
                <span className={`text-sm font-medium ${remaining === 0 ? "text-green-700" : "text-gray-600"}`}>
                  {chosen} of {pack.cups} chosen
                </span>
              </div>
              {[
                { title: "Bheege Oats", items: oatsProducts },
                { title: "Smoothies", items: smoothieProducts },
              ].map((group) => (
                <div key={group.title} className="mb-6 last:mb-0">
                  <h3 className="text-sm uppercase tracking-wide text-gray-500 font-semibold mb-3">{group.title}</h3>
                  <ul className="divide-y divide-gray-100">
                    {group.items.map((item) => {
                      const q = qty[item.name] ?? 0;
                      return (
                        <li key={item.name} className="flex items-center gap-4 py-3">
                          <img src={item.image} alt="" className="h-14 w-14 rounded-lg object-cover flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-gray-900">{item.name}</div>
                            <div className="text-sm text-gray-500 truncate">{item.description}</div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => changeQty(item.name, -1)}
                              disabled={q === 0}
                              aria-label={`Remove one ${item.name}`}
                              className="h-8 w-8 rounded-full border border-gray-300 flex items-center justify-center disabled:opacity-30"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span className="w-6 text-center font-semibold" aria-live="polite">
                              {q}
                            </span>
                            <button
                              type="button"
                              onClick={() => changeQty(item.name, 1)}
                              disabled={remaining === 0}
                              aria-label={`Add one ${item.name}`}
                              className="h-8 w-8 rounded-full bg-primary text-white flex items-center justify-center disabled:opacity-30"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
              {errorText("flavours")}
            </section>

            {/* 3. Delivery */}
            <section className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
              <h2 className="text-2xl font-poppins font-semibold text-gray-800 mb-5">3. Delivery details</h2>
              <div className="grid md:grid-cols-2 gap-5">
                <div>
                  <Label htmlFor="name">Full name</Label>
                  <Input id="name" autoComplete="name" value={details.name} onChange={setField("name")} className="mt-1.5" />
                  {errorText("name")}
                </div>
                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" type="tel" autoComplete="tel" value={details.phone} onChange={setField("phone")} className="mt-1.5" />
                  {errorText("phone")}
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" autoComplete="email" value={details.email} onChange={setField("email")} className="mt-1.5" />
                  {errorText("email")}
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="address">Street address (incl. unit)</Label>
                  <Input id="address" autoComplete="street-address" value={details.address} onChange={setField("address")} className="mt-1.5" />
                  {errorText("address")}
                </div>
                <div>
                  <Label htmlFor="city">City</Label>
                  <Input id="city" autoComplete="address-level2" placeholder="Brampton" value={details.city} onChange={setField("city")} className="mt-1.5" />
                  {errorText("city")}
                </div>
                <div>
                  <Label htmlFor="postalCode">Postal code</Label>
                  <Input id="postalCode" autoComplete="postal-code" placeholder={POSTAL_CODE_EXAMPLE} value={details.postalCode} onChange={setField("postalCode")} className="mt-1.5" />
                  {outsideArea ? null : errorText("postalCode")}
                </div>
                <div>
                  <Label htmlFor="deliveryDate">Preferred delivery date</Label>
                  <Input
                    id="deliveryDate"
                    type="date"
                    min={dateWindow.earliest}
                    max={dateWindow.latest}
                    value={details.deliveryDate}
                    onChange={setField("deliveryDate")}
                    className="mt-1.5"
                  />
                  {errorText("deliveryDate")}
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="notes">Notes (optional)</Label>
                  <Textarea id="notes" rows={3} placeholder="Allergies, buzzer code, delivery instructions…" value={details.notes} onChange={setField("notes")} className="mt-1.5" />
                  {errorText("notes")}
                </div>
                {/* Honeypot for bots — hidden from people and screen readers. "website" attracts bots
                    but isn't a field browsers autofill (unlike "company"), so real customers don't trip it. */}
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  value={details.company}
                  onChange={setField("company")}
                  className="hidden"
                />
              </div>
              {outsideArea ? (
                <div
                  role="alert"
                  className="mt-4 flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900"
                >
                  <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">{OUTSIDE_AREA_MESSAGE}</p>
                    <p className="text-sm mt-1">
                      Please check your postal code, or contact us at nubowl365@gmail.com and we'll let you know when we
                      reach your area.
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-500 mt-4">
                  We deliver to {DELIVERY_AREA_LIST}.
                </p>
              )}
            </section>

            {/* 4. Payment */}
            <section className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
              <h2 className="text-2xl font-poppins font-semibold text-gray-800 mb-5">4. Payment</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {(Object.keys(PAYMENT_METHODS) as PaymentMethod[]).map((m) => (
                  <label
                    key={m}
                    className={`rounded-xl border-2 p-4 cursor-pointer transition-all ${
                      payment === m ? "border-primary bg-primary/5" : "border-gray-200 hover:border-primary/50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      value={m}
                      checked={payment === m}
                      onChange={() => setPayment(m)}
                      className="mr-2 accent-[hsl(var(--primary))]"
                    />
                    <span className="font-medium text-gray-900">{PAYMENT_METHODS[m]}</span>
                    <p className="text-sm text-gray-500 mt-1 ml-5">
                      {m === "etransfer"
                        ? `Send to ${ETRANSFER_EMAIL} after ordering.`
                        : "Pay the driver when your order arrives."}
                    </p>
                  </label>
                ))}
              </div>
            </section>
          </div>

          {/* Summary */}
          <aside className="lg:col-span-4 mt-8 lg:mt-0 lg:sticky lg:top-8">
            <div className="bg-white rounded-2xl shadow-xl p-6 md:p-8">
              <h2 className="text-xl font-poppins font-semibold text-gray-800 mb-4">Order summary</h2>
              <div className="text-gray-900 font-medium">{pack.name}</div>
              <ul className="text-sm text-gray-600 mt-2 mb-4 space-y-1 min-h-[1.25rem]">
                {Object.entries(qty).map(([name, q]) => (
                  <li key={name}>
                    {q} × {name}
                  </li>
                ))}
                {remaining > 0 && (
                  <li className="text-gray-400">
                    {remaining} more cup{remaining > 1 ? "s" : ""} to pick
                  </li>
                )}
              </ul>
              <dl className="border-t border-gray-100 pt-4 space-y-2 text-gray-700">
                <div className="flex justify-between">
                  <dt>Subtotal</dt>
                  <dd>{formatCents(totals.subtotalCents)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Delivery</dt>
                  <dd>{totals.deliveryCents === 0 ? "Free" : formatCents(totals.deliveryCents)}</dd>
                </div>
                <div className="flex justify-between text-lg font-bold text-gray-900 pt-2 border-t border-gray-100">
                  <dt>Total</dt>
                  <dd>{formatCents(totals.totalCents)}</dd>
                </div>
              </dl>
              {serverError && (
                <p className="text-sm text-red-600 mt-4" role="alert">
                  {serverError}
                </p>
              )}
              {outsideArea && (
                <p className="text-sm text-amber-800 mt-4">
                  Your postal code is outside our delivery area, so this order can't be placed.
                </p>
              )}
              <Button
                type="submit"
                disabled={submitting || outsideArea}
                className="w-full mt-6 bg-primary hover:bg-primary/90 text-white py-6 rounded-xl text-lg font-medium shadow-lg"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" /> Placing order…
                  </>
                ) : (
                  "Place order"
                )}
              </Button>
              <p className="text-xs text-gray-500 mt-3 text-center">No payment is taken online.</p>
            </div>
          </aside>
        </form>
      </div>
    </main>
  );
}
