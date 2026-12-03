import { requireSession } from "@/server/auth/session";
import { noStoreJson, unauthorizedJson } from "@/server/http";
import {
  createProductDb,
  listProductsDb,
} from "@/server/repositories/products";
import type { ProductFormInput } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  const products = await listProductsDb();
  return noStoreJson({ products }, { status: 200 });
}

export async function POST(request: Request) {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  let body: Partial<ProductFormInput>;
  try {
    body = (await request.json()) as Partial<ProductFormInput>;
  } catch {
    return noStoreJson(
      { ok: false, errors: { banner: "Payload produk tidak valid." } },
      { status: 400 }
    );
  }

  const ownershipType =
    body.ownershipType === "own" || body.ownershipType === "consignment"
      ? body.ownershipType
      : undefined;

  const result = await createProductDb({
    name: typeof body.name === "string" ? body.name : "",
    price: typeof body.price === "string" ? body.price : String(body.price ?? ""),
    stock: typeof body.stock === "string" ? body.stock : String(body.stock ?? ""),
    minStock:
      ownershipType === "consignment"
        ? "0"
        : typeof body.minStock === "string"
          ? body.minStock
          : String(body.minStock ?? "5"),
    category: typeof body.category === "string" ? body.category : undefined,
    imageUrl: typeof body.imageUrl === "string" ? body.imageUrl : null,
    ownershipType,
    consignorName:
      typeof body.consignorName === "string" ? body.consignorName : null,
    consignorPrice:
      typeof body.consignorPrice === "string"
        ? body.consignorPrice
        : body.consignorPrice !== undefined && body.consignorPrice !== null
          ? String(body.consignorPrice)
          : null,
  });

  if (!result.ok) {
    return noStoreJson(result, { status: 400 });
  }
  return noStoreJson(result, { status: 201 });
}
