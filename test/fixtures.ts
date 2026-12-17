import type { OrderInput } from "../shared/order";
import { FLAVOURS } from "../shared/pricing";

/** A valid trio-pack order to Scarborough. Override fields to build failing cases. */
export function validOrder(overrides: Partial<OrderInput> = {}): OrderInput {
  return {
    pack: "trio",
    flavours: [
      { name: FLAVOURS[0], qty: 2 },
      { name: FLAVOURS[1], qty: 1 },
    ],
    name: "Jamie Tester",
    email: "jamie@example.com",
    phone: "416-555-0123",
    address: "150 Borough Dr",
    city: "Toronto",
    postalCode: "m1p 4n7",
    deliveryDate: "2030-01-15",
    paymentMethod: "etransfer",
    ...overrides,
  };
}
