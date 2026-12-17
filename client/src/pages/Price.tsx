import { CheckCircle, Truck } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";
import { PACKS, computeTotals, formatCents } from "@shared/pricing";
import { DELIVERY_AREA_LIST } from "@shared/delivery";

/** "Choose Your Pack" section, used on the home page and at /price. */
export function PricingSection() {
  return (
    <div className="min-h-[70vh] py-16 gradient-bg flex flex-col items-center justify-center px-4">
      <h2 className="text-3xl md:text-4xl font-poppins font-bold text-primary mb-4 text-center">Choose Your Pack</h2>
      <p className="text-lg text-gray-700 mb-10 text-center max-w-xl">
        All packs let you mix &amp; match any flavours from our menu. Perfect for busy mornings, meal prep, or sharing
        with family!
      </p>
      <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-3 gap-8">
        {PACKS.map((pack, idx) => (
          <motion.div
            key={pack.id}
            className={`rounded-2xl card-hover shadow-lg bg-white/90 border border-gray-200 p-8 flex flex-col items-center relative ${
              pack.freeDelivery ? "ring-2 ring-accent md:scale-105 z-10" : ""
            }`}
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1, duration: 0.5 }}
            viewport={{ once: true }}
          >
            {pack.freeDelivery && (
              <span className="absolute top-4 right-4 bg-accent text-white text-xs px-3 py-1 rounded-full font-semibold flex items-center gap-1">
                <Truck className="w-4 h-4" /> Free Delivery
              </span>
            )}
            <h3 className="text-xl font-semibold text-primary mb-2 font-poppins">{pack.name}</h3>
            <div className="text-sm text-gray-500 mb-1">
              {pack.cups} cup{pack.cups > 1 ? "s" : ""}
            </div>
            <div className="text-5xl font-bold text-accent mb-2">{formatCents(pack.priceCents)}</div>
            <div className="text-base text-gray-600 mb-4">
              {pack.freeDelivery
                ? "+ Free delivery"
                : `+ ${formatCents(computeTotals(pack).deliveryCents)} delivery`}
            </div>
            <ul className="text-sm text-gray-700 mb-6 flex flex-col gap-2">
              <li className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-primary" /> Mix &amp; match any flavours
              </li>
            </ul>
            <Link
              href={`/order?pack=${pack.id}`}
              className="w-full text-center bg-primary text-white hover:bg-primary/90 rounded-lg font-semibold text-base py-2 mt-auto"
            >
              Order Now
            </Link>
          </motion.div>
        ))}
      </div>
      <div className="mt-10 text-center text-gray-500 text-sm max-w-lg mx-auto">
        <span className="font-semibold text-primary">Note:</span> We deliver to {DELIVERY_AREA_LIST}. Delivery is
        free with the Family Pack; other packs have a flat {formatCents(computeTotals(PACKS[0]).deliveryCents)} delivery
        fee. You can select any flavours from our menu and mix &amp; match in your pack.
      </div>
    </div>
  );
}

export default function PricePage() {
  return (
    <section>
      <PricingSection />
    </section>
  );
}
