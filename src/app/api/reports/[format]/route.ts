import { NextResponse } from "next/server";
import { getCurrentUser, isNational } from "@/lib/auth";
import { getRecap, getRecapByCity, recapToExcel, recapToPdf, paymentsExcel } from "@/lib/reports";

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export async function GET(req: Request, ctx: { params: Promise<{ format: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  const { format } = await ctx.params;
  const url = new URL(req.url);
  const kind = url.searchParams.get("kind") ?? "recap"; // recap | payments
  const requestedCity = url.searchParams.get("cityId") || undefined;

  // Isolation : un président est TOUJOURS limité à sa ville, quoi qu'il demande.
  const cityId = user.role === "CITY_PRESIDENT" ? user.cityId! : requestedCity;
  if (!isNational(user.role) && !cityId) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const stamp = new Date().toISOString().slice(0, 10);
  const scope = cityId ? "ville" : "national";

  if (kind === "payments") {
    if (format !== "excel") return NextResponse.json({ error: "Format non supporté" }, { status: 400 });
    const buf = await paymentsExcel(cityId);
    return new Response(new Uint8Array(buf), { headers: { "Content-Type": XLSX, "Content-Disposition": `attachment; filename="eco-kit-paiements-${scope}-${stamp}.xlsx"` } });
  }

  const recap = await getRecap(cityId);
  if (format === "excel") {
    const buf = await recapToExcel(recap, cityId ? undefined : await getRecapByCity());
    return new Response(new Uint8Array(buf), { headers: { "Content-Type": XLSX, "Content-Disposition": `attachment; filename="eco-kit-recap-${scope}-${stamp}.xlsx"` } });
  }
  if (format === "pdf") {
    const buf = recapToPdf(recap);
    return new Response(new Uint8Array(buf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="eco-kit-recap-${scope}-${stamp}.pdf"` } });
  }
  return NextResponse.json({ error: "Format non supporté" }, { status: 400 });
}
