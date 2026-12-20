# Matriks Kepemilikan Selector CSS

Status: audit statis tahap 2, branch `refactor/ui-layout-architecture`. Tujuan dokumen ini adalah menetapkan pemilik awal setiap kelompok stylesheet dan mencatat batas yang belum boleh diekstrak. Ini bukan klaim bahwa seluruh selector sudah terbukti eksklusif; selector yang muncul lintas file, state dinamis, dan cascade tetap perlu diverifikasi terhadap TSX serta preview.

## Aturan klasifikasi

- **Shared / Design System**: token, font, skala tipografi, ikon, dan fondasi visual lintas halaman.
- **Shell**: kerangka aplikasi, sidebar, topbar, konten, bottom navigation, account popover, dan logout.
- **Mobile / Desktop**: aturan komposisi yang dipicu breakpoint; tidak otomatis berarti hanya satu halaman.
- **Page-specific**: selector yang secara eksplisit terikat ke halaman atau komponen tertentu.
- **Override**: aturan lanjutan yang sengaja menimpa deklarasi sebelumnya; urutan import wajib dipertahankan.
- **Legacy / mixed**: selector campuran, aturan generik, atau kelompok yang belum punya bukti kepemilikan tunggal. Jangan dipindah/hapus dulu.

## Matriks file aktif

| File | Pemilik utama | Klasifikasi | Batas tanggung jawab |
|---|---|---|---|
| `foundation.css` | Global foundation | Shared | Reset dan fondasi elemen global; tanpa komposisi breakpoint. |
| `design-tokens.css` | Design System | Shared | Sumber token `--portal-*`; tidak menata struktur halaman. |
| `typography.css` | Design System | Shared + mixed | Font dan master heading; ada dashboard text scale dan compact override yang harus dipetakan sebelum dipisah. |
| `icons.css` | Design System | Shared + responsive | Skala/stroke SVG dan ikon; terdapat penyesuaian ukuran responsif, jadi jangan dianggap murni global. |
| `shell-layout.css` | App shell | Shell + responsive | Kerangka, sidebar, nav, topbar, content dan breakpoint awal. |
| `shell-overrides.css` | App shell | Override + mobile | Late overrides untuk bottom nav, topbar stacking, dan logout. |
| `mobile-layout.css` | Responsive composition | Mobile + shared/page-scoped | Ritme heading, first-content surfaces, dan beberapa komposisi halaman pada <=600px. |
| `desktop-layout.css` | Responsive composition | Desktop/tablet + page-specific | Finance dashboard, payment family picker, category cash summary, cash detail modal. |
| `mobile-page-layout.css` | Page composition | Mobile + page-specific | Ekstraksi mobile scoped untuk exception, settings form, mobile more, empty/loading, dan cash detail. |
| `mobile-more-layout.css` | Menu Lainnya | Page-specific + mobile | Group/menu item/ikon/logout pada halaman Menu Lainnya. |
| `exceptions-layout.css` | Pengecualian Iuran | Page-specific | Panel, form, status dan responsive rules yang scoped ke exception page. |
| `billing-types.css` | Jenis Iuran | Page-specific + shared field refinements | Form Jenis Iuran dan field refinements; verifikasi overlap dengan form global. |
| `billing-period-form.css` | Form periode iuran | Page-specific | Struktur form dan field periode iuran. |
| `billing-period-layout.css` | Workspace periode iuran | Page-specific + tablet/desktop | Komposisi workspace pada tablet/desktop; tidak memiliki token visual global. |
| `billing-page-layout.css` | Iuran & Tagihan | Page-specific + responsive | Heading, active period, summary dan period list. |
| `family-layout.css` | Data Keluarga | Page-specific + responsive | Toolbar, summary, resident cards, form scoped, detail sheet/history. |
| `payment-layout.css` | Pembayaran | Page-specific + responsive | Payment entry, family picker, history, receipt actions; urutan blok dipertahankan. |
| `reports-layout.css` | Laporan | Page-specific + responsive/print | Report document screen, mobile, dan print composition. |
| `cash-layout.css` | Buku Kas | Page-specific + responsive | Summary cards, ledger/filter/list, transaction detail dan page spacing. |
| `cash-category-breakdown.css` | CashCategoryBreakdown | Component-specific | Accordion dan row untuk breakdown kategori kas. |
| `category-management-layout.css` | Manajemen Kategori | Page-specific + responsive | Komposisi CategoryManagementPage; dipisahkan dari Buku Kas. |
| `feedback-state.css` | Shared feedback surfaces | Shared component | Notice, confirmation dialog dan loading state; bukan page layout. |
| `dashboard.css` | Dashboard | Page-specific | Dashboard visual refinements dan chart/card layer. |
| `dashboard-actions-layout.css` | Dashboard actions | Page/component-specific + mobile | Welcome actions dan refresh-control composition. |
| `account-layout.css` | Account surfaces | Shared component + responsive | Dropdown, profile/access panels, avatar popover; dipakai lintas Topbar/settings. |
| `settings-layout.css` | Pengaturan | Page-specific + responsive | Accordion, nested forms, summary grids, table/mobile spacing dan status. |
| `login-layout.css` | Login | Page-specific + responsive | Komposisi login mobile, compact phone, dan desktop-height. |
| `isolated-component-layout.css` | Isolated UI components | Component-specific | Payment batch, receipt itemized list, monthly billing fee groups/options, cancel-reason dialog. |

## Inventaris selector representative dari stylesheet terpisah

Selector berikut adalah contoh yang terdeteksi secara statis, bukan daftar selector lengkap.

| File | Contoh selector |
|---|---|
| `shell-layout.css` | `.app-shell`, `.sidebar`, `.side-brand`, `.nav-item`, `.sidebar-bottom`, `.logout` |
| `shell-overrides.css` | `.mobile-bottom-nav button.active`, `.mobile-more-logout`, `.account-dropdown > button.account-dropdown-logout` |
| `typography.css` | `html, body, #root`, `.page-standard-heading`, `.page-standard-icon`, `.page-standard-heading h2`, `.page-standard-heading p` |
| `icons.css` | `svg.lucide`, `.sidebar .nav-item svg`, `.page-standard-heading .page-standard-icon svg`, `.transaction-type-icon` |
| `mobile-layout.css` | `.content .page-standard-heading`, `.content .mobile-more-page`, `.content .report-page-heading` |
| `desktop-layout.css` | `.finance-desktop-dashboard .lower-grid`, `.payment-family-picker-sheet`, `.category-compact-panel`, `.cash-detail-backdrop` |
| `mobile-more-layout.css` | `.mobile-more-page`, `.mobile-more-group`, `.mobile-more-grid`, `.mobile-more-item`, `.mobile-more-logout` |

## Ringkasan selector block terdeteksi pada file page/component

| File | Selector blocks | Contoh awal yang terdeteksi |
| `exceptions-layout.css` | 13 | .exception-page-panel .panel-heading h3; .exception-page-panel .panel-heading p; .exception-page-panel .data-form; .exception-page-panel .data-form label; .exception-page-panel .data-form input, .exception-page-panel .data-form select |
| `family-layout.css` | 129 | .family-search-row; .family-search-row .search-box; .family-search-row .search-box input; .family-search-row .family-filter-toggle; .family-search-row .family-filter-toggle svg |
| `payment-layout.css` | 296 | .payment-receipt-actions .text-button; } @media(max-width:760px); .payment-entry-title; .payment-entry-icon; .payment-entry-title h3 |
| `reports-layout.css` | 99 | .report-document .report-actions; .report-document .report-actions select,.report-document .report-actions button; .report-document .official-letterhead; .report-document .letterhead-mark; .report-document .official-letterhead h2 |
| `billing-page-layout.css` | 561 | .billing-summary-card; .billing-summary-icon; .billing-summary-icon svg; .billing-summary-copy; .billing-summary-copy span |
| `billing-period-form.css` | 63 | .billing-period-form > label; .billing-period-form > label:nth-of-type(2); .billing-period-form > label:nth-of-type(3); .billing-period-form > label:nth-of-type(4); .billing-period-form > label:nth-of-type(8) |
| `billing-period-layout.css` | 1 | .billing-selected-period-card |
| `cash-category-breakdown.css` | 14 | .cash-category-section-heading h3; .cash-category-section-heading p; .cash-category-accordion; .cash-category-trigger; .cash-category-heading |
| `cash-layout.css` | 204 | .cash-overview; .cash-balance-feature; .cash-balance-copy>span; .cash-balance-copy strong; .cash-balance-copy small |
| `category-management-layout.css` | 74 | .category-summary-card; .category-summary-icon; .category-summary-card>span:last-child; .category-summary-card small; .category-summary-card strong |
| `feedback-state.css` | 48 | .notice-dialog,.action-confirm-dialog; .notice-dialog-icon,.action-confirm-icon; .notice-dialog-success .notice-dialog-icon; .notice-dialog-error .notice-dialog-icon; .notice-dialog-warning .notice-dialog-icon |
| `dashboard.css` | 254 | .finance-desktop-dashboard > .stats-grid; .finance-desktop-dashboard > .stats-grid > .stat-card; .finance-desktop-dashboard > .stats-grid > .stat-card:first-child; .finance-desktop-dashboard .stat-top; .finance-desktop-dashboard .stat-icon |
| `dashboard-actions-layout.css` | 9 | @media(max-width:600px); .welcome-actions; .welcome-actions .network-status; .welcome-actions .network-status svg; .dashboard-refresh-action |
| `account-layout.css` | 59 | .account-menu-wrap .user-chip; .account-menu-wrap .user-chip:focus-visible; .account-menu-wrap .user-chip.is-open>svg; .account-menu-wrap .user-chip>svg; .account-dropdown |
| `settings-layout.css` | 87 | .settings-accordion-head; .settings-accordion-head::-webkit-details-marker; .settings-accordion-head::marker; .settings-accordion-head>div; .settings-accordion-head h3 |
| `login-layout.css` | 113 | .login-layout; .login-info-panel; .login-card; .login-mobile-brand; .login-mobile-brand .brand-mark |
| `isolated-component-layout.css` | 30 | .payment-batch-item; .payment-batch-item>div; .payment-batch-item>div b; .payment-batch-item>div small; .payment-batch-item label |

## Batas legacy `src/index.css`

`src/index.css` tetap merupakan layer legacy/mixed. Jangan menetapkan seluruh file sebagai mobile atau desktop: di dalamnya masih bercampur aturan shell, shared components, page-specific, media queries, serta override yang saling bergantung. Kelompok selector hanya boleh dipindahkan setelah:

1. selector literal dan dynamic class usage diperiksa pada seluruh TSX/JSX;
2. selector pseudo-state, attribute, descendant, `:has()`, dan markup yang dibangun secara kondisional diperiksa;
3. semua deklarasi selector tersebut dicocokkan dengan duplikat/overlap di file CSS lain;
4. posisi aturan dalam source dan posisi import baru mempertahankan cascade;
5. halaman terkait diuji pada breakpoint 360, 390, 430, 600, 700, 760, 768, 1024, 1280, dan 1440px.

## Import order saat audit

Urutan aktual dari `src/main.tsx` wajib dipertahankan:

`foundation → shell-layout → index.css → shell-overrides → mobile-more → exceptions → design-tokens → typography → billing-types → mobile-layout → icons → dashboard → billing-period-form → desktop-layout → billing-period-layout → mobile-page-layout → family → payment → reports → billing-page → cash-category-breakdown → feedback-state → dashboard-actions → account → settings → category-management → cash → login → isolated-component`.

## Keputusan tahap 2

- Kepemilikan file terpisah sudah dipetakan sebagai batas awal.
- `index.css` diklasifikasikan **legacy/mixed**, bukan pemilik tunggal untuk semua layout.
- `typography.css`, `icons.css`, `mobile-layout.css`, `account-layout.css`, dan `feedback-state.css` memiliki tanggung jawab lintas halaman; jangan memindahkannya ke page folder.
- Tidak ada CSS yang dipindahkan, dihapus, atau diubah dalam tahap matriks ini.
- Langkah berikutnya adalah selector-level inventory khusus shell dan shared primitives, dilanjutkan pemeriksaan silang terhadap JSX/TSX sebelum ekstraksi batch baru.
