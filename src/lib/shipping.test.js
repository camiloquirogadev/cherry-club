import { describe, it, expect } from "vitest";
import {
  zoneForCP,
  cartWeightGrams,
  estimateShipping,
  RATES,
} from "./shipping";

describe("zoneForCP", () => {
  it("ubica cada CP en su zona", () => {
    expect(zoneForCP("1744")).toBe("amba");   // Moreno, de donde se despacha
    expect(zoneForCP("1425")).toBe("amba");   // CABA
    expect(zoneForCP("2000")).toBe("centro"); // Rosario
    expect(zoneForCP("5000")).toBe("centro"); // Córdoba
    expect(zoneForCP("8300")).toBe("lejos");  // Neuquén
    expect(zoneForCP("4400")).toBe("lejos");  // Salta
  });

  it("tolera el CP argentino con letras", () => {
    // El formato vigente es B1744BXA; la dueña puede cargarlo de las dos formas.
    expect(zoneForCP("B1744BXA")).toBe("amba");
    expect(zoneForCP("X5000AAA")).toBe("centro");
  });

  it("devuelve null si el CP no sirve", () => {
    expect(zoneForCP("")).toBeNull();
    expect(zoneForCP("abc")).toBeNull();
    expect(zoneForCP("0000")).toBeNull();
  });
});

describe("cartWeightGrams", () => {
  it("suma el peso por rubro y cantidad", () => {
    const cart = [
      { category: "remeras", quantity: 2 },  // 400
      { category: "stickers", quantity: 3 }, // 150
    ];
    expect(cartWeightGrams(cart)).toBe(550);
  });

  it("usa 200 g para un rubro que no está en la tabla", () => {
    // Si se suma un rubro nuevo al catálogo, el checkout no se rompe.
    expect(cartWeightGrams([{ category: "tazas", quantity: 1 }])).toBe(200);
  });

  it("da 0 con el carrito vacío", () => {
    expect(cartWeightGrams([])).toBe(0);
  });
});

describe("estimateShipping", () => {
  it("aplica el piso de medio kilo", () => {
    // Un pack de stickers pesa 50 g, pero el Correo cobra desde 0,5 kg.
    const envio = estimateShipping("1744", 50);
    expect(envio.kg).toBe(0.5);
    const { base, perKg } = RATES.amba;
    expect(envio.cost).toBe(Math.round((base + perKg * 0.5) / 100) * 100);
  });

  it("cobra más lejos que cerca por el mismo peso", () => {
    const amba = estimateShipping("1744", 1000);
    const lejos = estimateShipping("8300", 1000);
    expect(lejos.cost).toBeGreaterThan(amba.cost);
    expect(lejos.label).toBe("Norte / Patagonia");
  });

  it("redondea el precio a centenas", () => {
    const envio = estimateShipping("2000", 2300);
    expect(envio.cost % 100).toBe(0);
  });

  it("devuelve null si el peso o el CP no sirven", () => {
    expect(estimateShipping("1744", 0)).toBeNull();
    expect(estimateShipping("1744", 30000)).toBeNull(); // más de 25 kg no lo toma
    expect(estimateShipping("1744", NaN)).toBeNull();
    expect(estimateShipping("nope", 500)).toBeNull();
  });
});
