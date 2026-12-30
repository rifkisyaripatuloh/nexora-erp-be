const messages = {
  id: {
    ok: 'OK',
    created: 'Data berhasil dibuat',
    updated: 'Data berhasil diperbarui',
    deleted: 'Data berhasil dihapus',
    validationFailed: 'Validasi gagal',
    unauthorized: 'Autentikasi diperlukan',
    invalidCredentials: 'Email atau kata sandi tidak valid',
    invalidToken: 'Token tidak valid atau telah kedaluwarsa',
    forbidden: 'Anda tidak memiliki izin untuk mengakses sumber daya ini',
    notFound: 'Data tidak ditemukan',
    conflict: 'Data sudah ada atau konflik',
    internalError: 'Terjadi kesalahan pada server',
    insufficientStock: 'Stok tersedia tidak mencukupi',
    invalidTransfer: 'Gudang asal dan tujuan tidak boleh sama',
    unbalancedJournal: 'Total debit harus sama dengan total kredit dan lebih dari 0',
    journalAlreadyPosted: 'Jurnal sudah diposting dan tidak dapat diubah',
    paymentExceedsBalance: 'Nominal pembayaran melebihi sisa tagihan',
    wrongCurrentPassword: 'Kata sandi saat ini tidak sesuai',
  },
  en: {
    ok: 'OK',
    created: 'Created successfully',
    updated: 'Updated successfully',
    deleted: 'Deleted successfully',
    validationFailed: 'Validation failed',
    unauthorized: 'Authentication required',
    invalidCredentials: 'Invalid email or password',
    invalidToken: 'Invalid or expired token',
    forbidden: 'You do not have permission to access this resource',
    notFound: 'Resource not found',
    conflict: 'Resource already exists or conflicts',
    internalError: 'Internal server error',
    insufficientStock: 'Insufficient available stock',
    invalidTransfer: 'Source and destination warehouses must differ',
    unbalancedJournal: 'Total debit must equal total credit and be greater than 0',
    journalAlreadyPosted: 'Journal is already posted and cannot be modified',
    paymentExceedsBalance: 'Payment amount exceeds remaining balance',
    wrongCurrentPassword: 'Current password is incorrect',
  },
};

export function resolveLocale(req) {
  const header = req?.headers?.['accept-language'] || '';
  if (String(header).toLowerCase().startsWith('en')) return 'en';
  if (String(header).toLowerCase().startsWith('id')) return 'id';
  return 'id';
}

export function t(locale, key) {
  const lang = locale === 'en' ? 'en' : 'id';
  return messages[lang][key] || messages.en[key] || key;
}
