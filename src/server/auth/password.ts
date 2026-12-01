import crypto from "node:crypto";

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;
const SALT_BYTES = 16;

// Hash scrypt statis untuk menjaga waktu verifikasi konstan saat email tidak ditemukan
const DUMMY_SCRYPT_HASH =
  "scrypt$16384$8$1$000102030405060708090a0b0c0d0e0f$4f8f5c7e9a3d2b1c0e8f7a6d5c4b3a291817161514131211100f0e0d0c0b0a09080706050403020100112233445566778899aabbccddeeff0011223344556677";

function deriveScryptKey(
  password: string,
  salt: Buffer,
  keylen: number,
  n: number,
  r: number,
  p: number
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(
      password,
      salt,
      keylen,
      { N: n, r, p, maxmem: 64 * 1024 * 1024 },
      (err, derivedKey) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(derivedKey);
      }
    );
  });
}

/**
 * Meng-hash kata sandi pengguna dengan `scrypt` + garam acak 16-byte per akun.
 * Format: `scrypt$<N>$<r>$<p>$<saltHex>$<hashHex>`
 */
export async function hashPassword(plain: string): Promise<string> {
  const salt = crypto.randomBytes(SALT_BYTES);
  const derived = await deriveScryptKey(
    plain,
    salt,
    KEY_LEN,
    SCRYPT_N,
    SCRYPT_R,
    SCRYPT_P
  );
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString("hex")}$${derived.toString("hex")}`;
}

/**
 * Memverifikasi kata sandi terhadap hash tersimpan dengan perbandingan waktu konstan.
 */
export async function verifyPassword(
  plain: string,
  storedHash: string
): Promise<boolean> {
  const parts = storedHash.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") {
    return false;
  }

  const n = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  const saltHex = parts[4];
  const expectedHex = parts[5];

  if (
    !Number.isInteger(n) ||
    !Number.isInteger(r) ||
    !Number.isInteger(p) ||
    n < 1024 ||
    r < 1 ||
    p < 1
  ) {
    return false;
  }

  const salt = Buffer.from(saltHex, "hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (salt.length === 0 || expectedBuf.length === 0) {
    return false;
  }

  const actualBuf = await deriveScryptKey(
    plain,
    salt,
    expectedBuf.length,
    n,
    r,
    p
  );
  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

/**
 * Menjalankan komputasi scrypt saat akun tidak ada agar timing response tetap seragam.
 */
export async function verifyAgainstDummy(plain: string): Promise<void> {
  await verifyPassword(plain, DUMMY_SCRYPT_HASH);
}
