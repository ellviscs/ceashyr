import { requireSession } from "@/server/auth/session";
import { noStoreJson, unauthorizedJson } from "@/server/http";
import {
  deleteProductDb,
  getProductByIdDb,
  updateProductDb,
} from "@/server/repositories/products";
import type { ProductUpdateInput } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  const { id } = await context.params;
  const product = await getProductByIdDb(id);
  if (!product) {
    return noStoreJson({ error: "Produk tidak ditemukan." }, { status: 404 });
  }
  return noStoreJson({ product }, { status: 200 });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  const { id } = await context.params;
  let body: Partial<ProductUpdateInput>;
  try {
    body = (await request.json()) as Partial<ProductUpdateInput>;
  } catch {
    return noStoreJson(
      { ok: false, errors: { banner: "Payload pembaruan tidak valid." } },
      { status: 400 }
    );
  }

  const ownershipType =
    body.ownershipType === "own" || body.ownershipType === "consignment"
      ? body.ownershipType
      : undefined;

  const result = await updateProductDb(id, {
    name: typeof body.name === "string" ? body.name : "",
    price: typeof body.price === "string" ? body.price : String(body.price ?? ""),
    minStock:
      ownershipType === "consignment"
        ? "0"
        : typeof body.minStock === "string"
          ? body.minStock
          : String(body.minStock ?? "5"),
    stock:
      body.stock !== undefined
        ? typeof body.stock === "string"
          ? body.stock
          : String(body.stock)
        : undefined,
    category: typeof body.category === "string" ? body.category : undefined,
    imageUrl:
      body.imageUrl === undefined
        ? undefined
        : typeof body.imageUrl === "string"
          ? body.imageUrl
          : null,
    ownershipType,
    consignorName:
      body.consignorName === undefined
        ? undefined
        : typeof body.consignorName === "string"
          ? body.consignorName
          : null,
    consignorPrice:
      body.consignorPrice === undefined
        ? undefined
        : typeof body.consignorPrice === "string"
          ? body.consignorPrice
          : body.consignorPrice === null
            ? null
            : String(body.consignorPrice),
  });

  if (!result.ok) {
    const status =
      result.errors.banner === "Produk tidak ditemukan di database." ? 404 : 400;
    return noStoreJson(result, { status });
  }
  return noStoreJson(result, { status: 200 });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  const { id } = await context.params;
  const result = await deleteProductDb(id);
  if (!result.ok) {
    return noStoreJson(result, { status: 404 });
  }
  return noStoreJson(result, { status: 200 });
}
