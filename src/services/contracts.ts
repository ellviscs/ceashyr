import type {
  AddProductResult,
  AppSettings,
  CartItem,
  CreateDebtResult,
  CreateIncomingGoodsResult,
  CreateTransactionResult,
  CustomerDebtRecord,
  DailyClosingInput,
  DailyClosingResult,
  DebtFormInput,
  DeleteProductResult,
  IncomingGoodsFormInput,
  IncomingGoodsRecord,
  LoginResult,
  MarkDebtPaidResult,
  Product,
  ProductFormInput,
  ProductUpdateInput,
  RegisterResult,
  SessionState,
  Transaction,
  UpdateProductResult,
  UpdateSettingsInput,
  UpdateSettingsResult,
  UpdateTransactionInput,
  UpdateTransactionResult,
  UserAccount,
  UserRole,
} from "@/types";

/**
 * Kontrak repository autentikasi & manajemen sesi pengguna.
 */
export interface AuthRepository {
  getExtraAccounts(): Promise<UserAccount[]>;
  registerAccount(
    email: string,
    password: string,
    role?: UserRole
  ): Promise<RegisterResult>;
  getSession(): Promise<SessionState | null>;
  login(email: string, password: string): Promise<LoginResult>;
  switchRole(targetRole: UserRole): Promise<SessionState>;
  logout(): Promise<void>;
}

/**
 * Kontrak repository katalog produk kantin.
 */
export interface ProductRepository {
  list(): Promise<Product[]>;
  getById(id: string): Promise<Product | undefined>;
  create(input: ProductFormInput): Promise<AddProductResult>;
  update(id: string, input: ProductUpdateInput): Promise<UpdateProductResult>;
  remove(id: string): Promise<DeleteProductResult>;
}

/**
 * Kontrak repository pencatatan penjualan (POS) dan mutasi stok.
 */
export interface TransactionRepository {
  list(): Promise<Transaction[]>;
  create(
    items: CartItem[],
    cashierEmail?: string
  ): Promise<CreateTransactionResult>;
  getDailyClosing(dateKey: string): Promise<Transaction | null>;
  recordDailyClosing(input: DailyClosingInput): Promise<DailyClosingResult>;
  update(
    id: string,
    input: UpdateTransactionInput
  ): Promise<UpdateTransactionResult>;
}

/**
 * Kontrak repository antrean offline & laporan rekap kertas OCR.
 */
export interface IncomingGoodsRepository {
  list(): Promise<IncomingGoodsRecord[]>;
  create(input: IncomingGoodsFormInput): Promise<CreateIncomingGoodsResult>;
}

/**
 * Kontrak repository pencatatan dan pelunasan utang pelanggan (US-12 & US-13).
 */
export interface DebtRepository {
  list(): Promise<CustomerDebtRecord[]>;
  create(input: DebtFormInput): Promise<CreateDebtResult>;
  markPaid(id: string): Promise<MarkDebtPaidResult>;
}

/**
 * Kontrak repository pengaturan global aplikasi (mode kasir, dll).
 */
export interface SettingsRepository {
  get(): Promise<AppSettings>;
  update(input: UpdateSettingsInput): Promise<UpdateSettingsResult>;
}

/**
 * Kontrak DataProvider terpadu agar adapter lokal (localStorage/IndexedDB)
 * dapat ditukar ke backend API / SQL terpusat tanpa menyentuh layer UI.
 */
export interface DataProvider {
  auth: AuthRepository;
  products: ProductRepository;
  transactions: TransactionRepository;
  incomingGoods: IncomingGoodsRepository;
  debts: DebtRepository;
  settings: SettingsRepository;
  resetToSeed(): Promise<void>;
}
