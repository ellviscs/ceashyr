/**
 * Design tokens Ceashyr (Warm Paper & Botanical Canteen Ramp, turunan Figma `1331:4912`).
 * Seluruh nilai warna, bayangan, dimensi aplikasi, dan peta node Figma disimpan terpusat di sini.
 */
export const COLORS = {
  mint: "#F7F5F0",
  sidebar: "#F2EFE9",
  cream: "#FDFBF7",
  forest: "#3A4C3C",
  forestHover: "#314133",
  forestSub: "#C8D6C9",
  green: "#1E6F49",
  greenSoft: "#EAF3ED",
  orange: "#C84B24",
  orangeHover: "#B03E1B",
  peach: "#F9EAE4",
  peachInk: "#9A3412",
  amberBg: "#FBF3E4",
  amberBorder: "rgba(133, 81, 20, 0.25)",
  amberInk: "#855114",
  ink: "#1F1B16",
  secondary: "#575047",
  muted: "#756D62",
  border: "rgba(31, 27, 22, 0.09)",
  borderStrong: "rgba(31, 27, 22, 0.18)",
  fieldBg: "#EFECE4",
  red: "#B92B27",
  redSoft: "#FBECEB",
  white: "#FFFFFF",
} as const;

export const SHADOWS = {
  card: "0 1px 2px rgba(31, 27, 22, 0.05)",
  productBox: "0 2px 6px rgba(31, 27, 22, 0.08)",
  float: "0 8px 24px rgba(31, 27, 22, 0.07)",
} as const;

export const LAYOUT_DIMENSIONS = {
  TABLET_WIDTH: 1280,
  TABLET_HEIGHT: 800,
  SIDEBAR_WIDTH: 240,
  AVATAR_SIZE: 36,
  NAV_BUTTON_SIZE: 36,
  PRODUCT_CARD_HEIGHT: 144,
  PRODUCT_GRID_COLS_TABLET: 3,
} as const;

/**
 * Referensi silang setiap fitur & layar kode ke nodeId Figma pada halaman `1331:4912`.
 */
export const FIGMA_NODE_MAP = {
  PAGE_COPY: "1331:4912",
  SECTIONS: {
    LOGIN_KETUA_KWU: "1331:5579",
    LOGIN_ERROR_NEGATIF: "1387:4827",
    LOGIN_KASIR: "1331:5785",
    REGISTER_FORGOT: "1331:6003",
    US01_PENGELOLA: "1390:4621",
    US01_KWU: "1331:6084",
    US05_PENJUALAN: "1331:6270",
    US16_REKAP_OCR: "1331:6426",
  },
  FRAMES: {
    LOGIN_KWU_EMPTY: "1331:5580",
    LOGIN_KWU_EMAIL: "1331:5622",
    LOGIN_KWU_FILLED: "1331:5638",
    BERANDA_KWU: "1331:5698",
    LOGIN_EMPTY_ERROR: "1331:5596",
    LOGIN_WRONG_FILLED: "1331:6664",
    LOGIN_WRONG_ERROR: "1331:6680",
    LOGIN_KASIR_EMPTY: "1331:5786",
    LOGIN_KASIR_EMAIL: "1331:5838",
    LOGIN_KASIR_FILLED: "1331:5854",
    KASIR_HOME: "1331:5870",
    KASIR_ROLE_RESTRICTED: "1331:5947",
    REGISTER: "1331:6004",
    VERIFY_REGISTER: "1331:6065",
    FORGOT_PASSWORD: "1331:6033",
    VERIFY_RECOVER: "1331:6046",
    CHANGE_PASSWORD: "1331:6019",
    US01_PENGELOLA_LIST: "1390:4624",
    US01_PENGELOLA_DETAIL: "1390:4693",
    US01_KWU_LIST: "1390:4781",
    US01_KWU_DETAIL: "1390:4854",
    US01_KWU_FORM_EMPTY: "1390:4946",
    US01_KWU_FORM_VALID: "1390:5033",
    US01_KWU_FORM_INVALID: "1390:5120",
    US01_KWU_SAVED_LIST: "1390:5212",
    US05_EMPTY_CART: "1338:4925",
    US05_SELECT_ITEM: "1338:5007",
    US05_AUTO_TOTAL: "1338:5097",
    US05_SAVED_RECEIPT: "1338:5211",
    US16_UPLOAD_EMPTY: "1341:4836",
    US16_PHOTO_READY: "1341:4923",
    US16_OCR_CONVERTED: "1341:5010",
    US16_OFFLINE_QUEUE: "1341:5098",
    US16_SAVED_REPORT: "1341:5178",
  },
} as const;
