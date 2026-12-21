-- =====================================================================
-- MORSEL BITE - DATABASE LENGKAP V2 (PostgreSQL / pgAdmin4)
-- Mendukung: Customer Web, Mitra Dashboard + Finance, & Admin Portal
--
-- Isi file ini:
--   BAGIAN A : Struktur 12 Tabel + Index
--   BAGIAN B : Data Contoh Lengkap (Customer, Mitra, Admin, Order, Tiket)
--   BAGIAN C : Query Demo Dasar (C0 - C19)
--   BAGIAN D : Demo Perubahan Data (di-comment)
--   BAGIAN E : Complex Query & Views (E1 - E13)
--   BAGIAN F : Query Admin Portal & Laporan Keuangan (F1 - F5)
-- =====================================================================

-- =====================================================================
-- BAGIAN A : STRUKTUR TABEL (12 TABEL)
-- =====================================================================
DROP TABLE IF EXISTS support_tickets, messages, reviews, order_status_history,
    order_items, orders, cart_items, favorites, menu_items, categories,
    mitra, users CASCADE;

-- 1. USERS (Customer, Mitra, & Admin + Status Active/Suspended)
CREATE TABLE users (
    user_id           INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    role              VARCHAR(10)  NOT NULL CHECK (role IN ('customer', 'mitra', 'admin')),
    username          VARCHAR(50)  NOT NULL UNIQUE,
    full_name         VARCHAR(100),
    email             VARCHAR(100) NOT NULL UNIQUE,
    phone_number      VARCHAR(20),
    password_hash     VARCHAR(255) NOT NULL,
    status            VARCHAR(15)  NOT NULL DEFAULT 'active'
                      CHECK (status IN ('active', 'suspended')),
    suspension_reason TEXT,
    created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. MITRA (Profil Restoran + Verifikasi Admin)
CREATE TABLE mitra (
    mitra_id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id             INT NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
    business_name       VARCHAR(100) NOT NULL,
    address             TEXT,
    city                VARCHAR(50),
    latitude            NUMERIC(9,6),
    longitude           NUMERIC(9,6),
    open_time           TIME,
    close_time          TIME,
    free_delivery       BOOLEAN NOT NULL DEFAULT FALSE,
    verification_status VARCHAR(15) NOT NULL DEFAULT 'pending'
                        CHECK (verification_status IN ('pending', 'approved', 'rejected')),
    nib_doc             VARCHAR(255),
    ktp_doc             VARCHAR(255),
    store_photo_url     TEXT,
    verification_note   TEXT,
    submitted_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. CATEGORIES
CREATE TABLE categories (
    category_id   INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    category_name VARCHAR(50) NOT NULL UNIQUE
);

-- 4. MENU_ITEMS (Listing Makanan + Approval Admin)
CREATE TABLE menu_items (
    item_id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    mitra_id         INT NOT NULL REFERENCES mitra(mitra_id) ON DELETE CASCADE,
    category_id      INT NOT NULL REFERENCES categories(category_id),
    item_name        VARCHAR(100) NOT NULL,
    description      TEXT,
    original_price   NUMERIC(10,2) NOT NULL CHECK (original_price >= 0),
    discount_percent INT NOT NULL DEFAULT 0 CHECK (discount_percent BETWEEN 0 AND 100),
    stock_quantity   INT NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
    pickup_start     TIME,
    pickup_end       TIME,
    image_url        TEXT,
    is_available     BOOLEAN NOT NULL DEFAULT TRUE,
    approval_status  VARCHAR(15) NOT NULL DEFAULT 'approved'
                     CHECK (approval_status IN ('pending', 'approved', 'rejected')),
    rejection_reason TEXT,
    created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 5. FAVORITES
CREATE TABLE favorites (
    user_id  INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    item_id  INT NOT NULL REFERENCES menu_items(item_id) ON DELETE CASCADE,
    added_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, item_id)
);

-- 6. CART_ITEMS
CREATE TABLE cart_items (
    cart_item_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id      INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    item_id      INT NOT NULL REFERENCES menu_items(item_id) ON DELETE CASCADE,
    quantity     INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
    added_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, item_id)
);

-- 7. ORDERS (Komisi 10%, Net Payout 90%, PIN Pickup, Driver, & Alasan Tolak)
CREATE TABLE orders (
    order_id         INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tracking_code    VARCHAR(20) NOT NULL UNIQUE,
    customer_id      INT NOT NULL REFERENCES users(user_id),
    mitra_id         INT NOT NULL REFERENCES mitra(mitra_id),
    order_type       VARCHAR(10) NOT NULL CHECK (order_type IN ('pickup', 'delivery')),
    status           VARCHAR(15) NOT NULL DEFAULT 'ordered'
                     CHECK (status IN ('ordered', 'prepared', 'picked_up',
                                       'on_delivery', 'arrived', 'declined', 'cancelled')),
    delivery_address TEXT,
    delivery_fee     NUMERIC(10,2) NOT NULL DEFAULT 0,
    platform_fee     NUMERIC(10,2) NOT NULL DEFAULT 0,
    net_mitra_payout NUMERIC(10,2) NOT NULL DEFAULT 0,
    total_price      NUMERIC(10,2) NOT NULL DEFAULT 0,
    payment_method   VARCHAR(20) NOT NULL DEFAULT 'cash'
                     CHECK (payment_method IN ('cash', 'transfer', 'ewallet', 'qris')),
    pickup_pin       VARCHAR(6),
    customer_note    TEXT,
    rejection_reason TEXT,
    driver_name      VARCHAR(100),
    driver_vehicle   VARCHAR(50),
    created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (order_type = 'pickup' OR delivery_address IS NOT NULL)
);

-- 8. ORDER_ITEMS
CREATE TABLE order_items (
    order_item_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id      INT NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    item_id       INT NOT NULL REFERENCES menu_items(item_id),
    quantity      INT NOT NULL CHECK (quantity > 0),
    unit_price    NUMERIC(10,2) NOT NULL CHECK (unit_price >= 0),
    UNIQUE (order_id, item_id)
);

-- 9. ORDER_STATUS_HISTORY
CREATE TABLE order_status_history (
    history_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id   INT NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    status     VARCHAR(15) NOT NULL,
    changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 10. REVIEWS
CREATE TABLE reviews (
    review_id  INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id   INT NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    user_id    INT NOT NULL REFERENCES users(user_id),
    item_id    INT NOT NULL REFERENCES menu_items(item_id) ON DELETE CASCADE,
    rating     INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment    TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (order_id, item_id)
);

-- 11. MESSAGES (Chat Customer <-> Mitra <-> Admin)
CREATE TABLE messages (
    message_id   INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sender_id    INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    receiver_id  INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    order_id     INT REFERENCES orders(order_id) ON DELETE SET NULL,
    message_text TEXT NOT NULL,
    is_read      BOOLEAN NOT NULL DEFAULT FALSE,
    sent_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (sender_id <> receiver_id)
);

-- 12. SUPPORT_TICKETS (Admin Mediation Center)
CREATE TABLE support_tickets (
    ticket_id    INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_code  VARCHAR(20) NOT NULL UNIQUE,
    user_id      INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    order_id     INT REFERENCES orders(order_id) ON DELETE SET NULL,
    category     VARCHAR(30) NOT NULL
                 CHECK (category IN ('order_issue', 'partner_inquiry', 'refund_request', 'verification')),
    subject      VARCHAR(150) NOT NULL,
    description  TEXT NOT NULL,
    priority     VARCHAR(10) NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'urgent')),
    status       VARCHAR(15) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
    created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Index untuk performa query
CREATE INDEX idx_menu_mitra     ON menu_items(mitra_id);
CREATE INDEX idx_menu_category  ON menu_items(category_id);
CREATE INDEX idx_orders_customer ON orders(customer_id);
CREATE INDEX idx_orders_mitra    ON orders(mitra_id);
CREATE INDEX idx_messages_pair   ON messages(sender_id, receiver_id);
CREATE INDEX idx_tickets_status  ON support_tickets(status);


-- =====================================================================
-- BAGIAN B : DATA CONTOH
-- =====================================================================

-- 1. USERS (1-5 customer, 6-11 mitra aktif, 12 admin, 13 mitra pending)
INSERT INTO users (role, username, full_name, email, phone_number, password_hash, status, suspension_reason) VALUES
    ('customer', 'budi',           'Budi Santoso',    'budi@mail.com',           '081234567801', 'hashed_password_demo', 'active',    NULL),
    ('customer', 'sari',           'Sari Wulandari',  'sari@mail.com',           '081234567802', 'hashed_password_demo', 'active',    NULL),
    ('customer', 'andi',           'Andi Pratama',    'andi@mail.com',           '081234567803', 'hashed_password_demo', 'active',    NULL),
    ('customer', 'dewi',           'Dewi Lestari',    'dewi@mail.com',           '081234567804', 'hashed_password_demo', 'active',    NULL),
    ('customer', 'rizky',          'Rizky Ramadhan',  'rizky@mail.com',          '081234567805', 'hashed_password_demo', 'suspended', 'Repeated no-show on pickup orders'),
    ('mitra',    'crispyhouse',    'Budi Santoso',    'crispyhouse@mail.com',    '082111000001', 'hashed_password_demo', 'active',    NULL),
    ('mitra',    'sweetcorner',    'Siti Rahmawati',  'sweetcorner@mail.com',    '082111000002', 'hashed_password_demo', 'active',    NULL),
    ('mitra',    'grillandco',     'Hendra Wijaya',   'grillandco@mail.com',     '082111000003', 'hashed_password_demo', 'active',    NULL),
    ('mitra',    'snackstation',   'Rina Kusuma',     'snackstation@mail.com',   '082111000004', 'hashed_password_demo', 'active',    NULL),
    ('mitra',    'dapurnusantara', 'Ahmad Fauzi',     'dapurnusantara@mail.com', '082111000005', 'hashed_password_demo', 'active',    NULL),
    ('mitra',    'greenbowl',      'Dewi Lestari',    'greenbowl@mail.com',      '082111000006', 'hashed_password_demo', 'active',    NULL),
    ('admin',    'admin_mb',       'Admin Morsel Bite','ops@morselbite.id',      '081100000000', 'hashed_password_demo', 'active',    NULL),
    ('mitra',    'warungsehat',    'Eko Prasetyo',    'warungsehat@mail.com',    '082111000007', 'hashed_password_demo', 'active',    NULL);

-- 2. MITRA (1-6 approved, 7 pending verifikasi admin)
INSERT INTO mitra (user_id, business_name, address, city, latitude, longitude, open_time, close_time, free_delivery, verification_status, nib_doc, ktp_doc) VALUES
    (6,  'Crispy House',        'Jl. Soekarno Hatta No. 10', 'Malang', -7.946000, 112.615000, '09:00', '21:00', TRUE,  'approved', 'NIB_CrispyHouse.pdf',    'KTP_Budi.pdf'),
    (7,  'Sweet Corner',        'Jl. Ijen No. 8',            'Malang', -7.968000, 112.631000, '08:00', '20:00', FALSE, 'approved', 'NIB_SweetCorner.pdf',    'KTP_Siti.pdf'),
    (8,  'Grill & Co',          'Jl. Veteran No. 25',        'Malang', -7.955000, 112.612000, '10:00', '22:00', FALSE, 'approved', 'NIB_GrillCo.pdf',        'KTP_Hendra.pdf'),
    (9,  'Snack Station',       'Jl. Kawi No. 12',           'Malang', -7.978000, 112.627000, '10:00', '21:00', FALSE, 'approved', 'NIB_SnackStation.pdf',   'KTP_Rina.pdf'),
    (10, 'Dapur Nusantara',     'Jl. Dieng No. 5',           'Malang', -7.971000, 112.610000, '07:00', '20:00', TRUE,  'approved', 'NIB_DapurNusantara.pdf', 'KTP_Ahmad.pdf'),
    (11, 'Green Bowl',          'Jl. Semeru No. 3',          'Malang', -7.961000, 112.628000, '08:00', '19:00', FALSE, 'approved', 'NIB_GreenBowl.pdf',      'KTP_Dewi.pdf'),
    (13, 'Warung Sehat Klojen', 'Jl. Kawi No. 14',           'Malang', -7.975000, 112.625000, '08:00', '20:00', FALSE, 'pending',  'NIB_WarungSehat.pdf',    'KTP_Eko.pdf');

-- 3. CATEGORIES
INSERT INTO categories (category_name) VALUES
    ('Fast Food'), ('Dessert'), ('Main Course'),
    ('Snacks'), ('Indonesian Course'), ('Healthy Course');

-- 4. MENU_ITEMS (36 menu approved + 2 menu pending approval admin)
INSERT INTO menu_items (mitra_id, category_id, item_name, description, original_price, discount_percent, stock_quantity, pickup_start, pickup_end, approval_status) VALUES
    (1, 1, 'Truffle Burger',        'Burger sapi dengan saus truffle dan keju leleh',   45000, 50,  5, '18:00', '20:00', 'approved'),
    (1, 1, 'Margherita Pizza',      'Pizza klasik tomat, mozzarella, dan basil',        55000, 40,  4, '18:00', '20:30', 'approved'),
    (1, 1, 'Chicken Wrap',          'Tortilla isi ayam krispi dan sayuran segar',       28000, 30,  8, '17:00', '19:30', 'approved'),
    (1, 1, 'Chicken Wings',         'Sayap ayam goreng dengan saus pedas manis',        35000, 35,  6, '18:00', '20:00', 'approved'),
    (1, 1, 'Cheesy Lasagna',        'Lasagna daging dengan lapisan keju tebal',         42000, 45,  3, '17:30', '19:30', 'approved'),
    (1, 1, 'Club Sandwich',         'Sandwich tiga lapis isi ayam, telur, dan sayur',   30000, 25,  7, '16:30', '19:00', 'approved'),
    (2, 2, 'Chocolate Lava Cake',   'Kue cokelat dengan isian cokelat cair',            28000, 30,  6, '16:00', '19:00', 'approved'),
    (2, 2, 'Strawberry Cheesecake', 'Cheesecake lembut dengan saus stroberi',           32000, 40,  5, '16:00', '19:00', 'approved'),
    (2, 2, 'Pancake',               'Pancake empuk dengan madu dan mentega',            22000, 20,  8, '16:00', '19:00', 'approved'),
    (2, 2, 'Fruit Tart',            'Tart renyah dengan krim dan buah segar',           25000, 35,  4, '16:00', '18:30', 'approved'),
    (2, 2, 'Donut',                 'Donut gula dengan topping cokelat',                15000, 50, 12, '15:00', '19:00', 'approved'),
    (2, 2, 'Croissant',             'Croissant mentega panggang renyah',                18000, 30, 10, '15:00', '19:00', 'approved'),
    (3, 3, 'Grilled Steak',         'Steak sapi panggang dengan saus lada hitam',       75000, 40,  4, '18:00', '21:00', 'approved'),
    (3, 3, 'Beef Teriyaki Rice',    'Nasi dengan daging sapi saus teriyaki',            38000, 35,  6, '17:30', '20:30', 'approved'),
    (3, 3, 'Chicken Katsu Curry',   'Ayam katsu dengan kuah kari Jepang',               36000, 30,  7, '17:30', '20:30', 'approved'),
    (3, 3, 'Chicken Alfredo Pasta', 'Pasta ayam dengan saus krim alfredo',              35000, 28,  6, '17:30', '20:30', 'approved'),
    (3, 3, 'Fish and Chips',        'Ikan goreng tepung dengan kentang goreng',         40000, 45,  5, '18:00', '20:30', 'approved'),
    (3, 3, 'Seafood Fried Rice',    'Nasi goreng seafood dengan telur dadar',           34000, 25,  8, '17:30', '20:30', 'approved'),
    (4, 4, 'French Fries',          'Kentang goreng renyah dengan saus sambal',         18000, 30, 15, '16:00', '20:00', 'approved'),
    (4, 4, 'Onion Rings',           'Bawang bombay goreng tepung',                      20000, 25, 10, '16:00', '20:00', 'approved'),
    (4, 4, 'Popcorn Chicken',       'Ayam goreng potongan kecil renyah',                22000, 35,  9, '16:00', '20:00', 'approved'),
    (4, 4, 'Mozzarella Sticks',     'Stik keju mozzarella goreng',                      25000, 40,  8, '16:00', '20:00', 'approved'),
    (4, 4, 'Nachos',                'Nachos dengan saus keju dan salsa',                24000, 30,  7, '16:00', '20:00', 'approved'),
    (4, 4, 'Chicken Nuggets',       'Nugget ayam goreng keemasan',                      20000, 25, 12, '16:00', '20:00', 'approved'),
    (5, 5, 'Rendang',               'Rendang sapi bumbu pekat dengan nasi',             40000, 30,  6, '17:00', '19:30', 'approved'),
    (5, 5, 'Ayam Bakar',            'Ayam bakar bumbu kecap dengan lalapan',            32000, 20,  8, '17:00', '19:30', 'approved'),
    (5, 5, 'Mie Goreng',            'Mie goreng sayur dan telur',                       18000, 45, 10, '17:00', '19:30', 'approved'),
    (5, 5, 'Sate Ayam',             'Sate ayam bumbu kacang dengan lontong',            25000, 15, 12, '17:00', '19:30', 'approved'),
    (5, 5, 'Soto Ayam',             'Soto ayam kuah kuning dengan telur',               22000, 30,  9, '17:00', '19:30', 'approved'),
    (5, 5, 'Nasi Goreng Spesial',   'Nasi goreng dengan telur, ayam, dan kerupuk',      24000, 40, 10, '17:00', '19:30', 'approved'),
    (6, 6, 'Chicken Salad Bowl',    'Salad dada ayam panggang dengan sayuran segar',    35000, 20,  6, '16:00', '18:30', 'approved'),
    (6, 6, 'Vegetable Soup',        'Sup sayur hangat tanpa santan',                    20000, 30,  8, '16:00', '18:30', 'approved'),
    (6, 6, 'Caesar Salad',          'Selada romaine dengan dressing caesar dan crouton',30000, 25,  5, '16:00', '18:30', 'approved'),
    (6, 6, 'Avocado Toast',         'Roti panggang dengan alpukat dan telur',           28000, 10,  4, '16:00', '18:30', 'approved'),
    (6, 6, 'Grilled Salmon',        'Salmon panggang dengan sayuran kukus',             60000, 35,  3, '16:00', '18:30', 'approved'),
    (6, 6, 'Salmon Poke Bowl',      'Nasi dengan salmon, edamame, dan alpukat',         52000, 30,  4, '16:00', '18:30', 'approved'),
    (1, 1, 'Double Smash Burger',   'Burger double patty dengan saus smoky',            52000, 45,  5, '18:30', '20:30', 'pending'),
    (2, 2, 'Matcha Tiramisu',       'Tiramisu krim matcha Jepang',                      36000, 35,  4, '17:00', '19:30', 'pending');

-- 5. FAVORITES
INSERT INTO favorites (user_id, item_id) VALUES
    (1, 1), (1, 10), (1, 24), (2, 27), (2, 36), (3, 7), (4, 34), (5, 13);

-- 6. CART_ITEMS
INSERT INTO cart_items (user_id, item_id, quantity) VALUES
    (2, 16, 1), (2, 19, 2), (3, 22, 1), (4, 31, 1), (5, 5, 1);

-- 7. ORDERS
INSERT INTO orders (tracking_code, customer_id, mitra_id, order_type, status, delivery_address, delivery_fee, payment_method, pickup_pin, customer_note, rejection_reason, driver_name, driver_vehicle, created_at) VALUES
    ('MB-0001', 1, 1, 'pickup',   'picked_up',   NULL,                                0,     'qris',     '4829', 'Tolong sausnya dipisah ya kak.', NULL, NULL, NULL, NOW() - INTERVAL '3 days'),
    ('MB-0002', 1, 4, 'delivery', 'on_delivery', 'Jl. Soekarno Hatta No. 45, Malang', 8000,  'ewallet',  NULL,   'Titip di pos satpam',            NULL, 'Agus Setiawan', 'Honda Beat • N 4821 AB', NOW() - INTERVAL '40 minutes'),
    ('MB-0003', 2, 5, 'delivery', 'arrived',     'Jl. Bunga Merak No. 7, Malang',     0,     'cash',     NULL,   NULL,                             NULL, 'Bambang P.',    'Yamaha Mio • N 3312 CD', NOW() - INTERVAL '2 days'),
    ('MB-0004', 3, 2, 'pickup',   'prepared',    NULL,                                0,     'transfer', '7194', NULL,                             NULL, NULL, NULL, NOW() - INTERVAL '25 minutes'),
    ('MB-0005', 4, 6, 'pickup',   'ordered',     NULL,                                0,     'ewallet',  '5520', NULL,                             NULL, NULL, NULL, NOW() - INTERVAL '5 minutes'),
    ('MB-0006', 5, 3, 'delivery', 'declined',    'Jl. Mawar No. 21, Malang',          10000, 'cash',     NULL,   NULL, 'Stock ran out before pickup', NULL, NULL, NOW() - INTERVAL '1 day'),
    ('MB-0007', 2, 1, 'delivery', 'arrived',     'Jl. Bunga Merak No. 7, Malang',     0,     'qris',     NULL,   NULL,                             NULL, 'Agus Setiawan', 'Honda Beat • N 4821 AB', NOW() - INTERVAL '5 days'),
    ('MB-0008', 3, 5, 'pickup',   'picked_up',   NULL,                                0,     'cash',     '9031', NULL,                             NULL, NULL, NULL, NOW() - INTERVAL '27 hours');

-- 8. ORDER_ITEMS
INSERT INTO order_items (order_id, item_id, quantity, unit_price)
SELECT v.order_id, m.item_id, v.qty,
       ROUND(m.original_price * (100 - m.discount_percent) / 100.0, 0)
FROM (VALUES
    (1, 1, 1), (1, 4, 1),
    (2, 21, 2), (2, 22, 1),
    (3, 27, 2), (3, 28, 1),
    (4, 7, 1), (4, 11, 2),
    (5, 34, 1), (5, 36, 1),
    (6, 13, 1),
    (7, 2, 1), (7, 3, 2),
    (8, 25, 1), (8, 26, 1)
) AS v(order_id, item_id, qty)
JOIN menu_items m ON m.item_id = v.item_id;

-- Hitung otomatis total_price, platform_fee (10%), dan net_mitra_payout (90%)
UPDATE orders o
SET
    platform_fee     = CASE WHEN o.status IN ('declined', 'cancelled') THEN 0
                            ELSE ROUND(COALESCE((SELECT SUM(oi.quantity * oi.unit_price) FROM order_items oi WHERE oi.order_id = o.order_id), 0) * 0.10, 0) END,
    net_mitra_payout = CASE WHEN o.status IN ('declined', 'cancelled') THEN 0
                            ELSE ROUND(COALESCE((SELECT SUM(oi.quantity * oi.unit_price) FROM order_items oi WHERE oi.order_id = o.order_id), 0) * 0.90, 0) END,
    total_price      = COALESCE((SELECT SUM(oi.quantity * oi.unit_price) FROM order_items oi WHERE oi.order_id = o.order_id), 0) + o.delivery_fee;

-- 9. ORDER_STATUS_HISTORY
INSERT INTO order_status_history (order_id, status, changed_at)
SELECT v.order_id, v.status, o.created_at + v.mins * INTERVAL '1 minute'
FROM (VALUES
    (1, 'ordered', 0), (1, 'prepared', 15), (1, 'picked_up', 40),
    (2, 'ordered', 0), (2, 'prepared', 10), (2, 'on_delivery', 25),
    (3, 'ordered', 0), (3, 'prepared', 15), (3, 'on_delivery', 30), (3, 'arrived', 55),
    (4, 'ordered', 0), (4, 'prepared', 15),
    (5, 'ordered', 0),
    (6, 'ordered', 0), (6, 'declined', 10),
    (7, 'ordered', 0), (7, 'prepared', 20), (7, 'on_delivery', 35), (7, 'arrived', 60),
    (8, 'ordered', 0), (8, 'prepared', 10), (8, 'picked_up', 35)
) AS v(order_id, status, mins)
JOIN orders o ON o.order_id = v.order_id;

-- 10. REVIEWS
INSERT INTO reviews (order_id, user_id, item_id, rating, comment) VALUES
    (1, 1, 1,  5, 'Burgernya enak banget, harganya murah!'),
    (1, 1, 4,  4, 'Wings-nya renyah, sausnya pas.'),
    (3, 2, 27, 5, 'Mie gorengnya mantap, porsinya banyak.'),
    (3, 2, 28, 4, 'Satenya empuk, bumbu kacangnya enak.'),
    (7, 2, 2,  5, 'Pizzanya masih hangat dan kejunya melimpah.'),
    (7, 2, 3,  4, 'Wrap-nya enak dan ayamnya masih krispi.'),
    (8, 3, 25, 5, 'Rendangnya empuk dan bumbunya meresap.'),
    (8, 3, 26, 4, 'Ayam bakarnya wangi, lalapannya segar.');

-- 11. MESSAGES
INSERT INTO messages (sender_id, receiver_id, order_id, message_text, is_read, sent_at) VALUES
    (1, 6,  1, 'Halo, pesanan saya sudah siap diambil?',             TRUE,  NOW() - INTERVAL '3 days' + INTERVAL '20 minutes'),
    (6, 1,  1, 'Sudah siap kak, silakan ambil di kasir ya.',         TRUE,  NOW() - INTERVAL '3 days' + INTERVAL '22 minutes'),
    (1, 9,  2, 'Kak, pesanan saya sudah dikirim belum?',             TRUE,  NOW() - INTERVAL '20 minutes'),
    (9, 1,  2, 'Sedang diantar kurir ya kak, sekitar 10 menit lagi.', FALSE, NOW() - INTERVAL '18 minutes'),
    (3, 7,  4, 'Boleh ambil jam 6 sore kak?',                        TRUE,  NOW() - INTERVAL '15 minutes'),
    (7, 3,  4, 'Boleh kak, pesanan sudah kami siapkan.',             FALSE, NOW() - INTERVAL '10 minutes'),
    (4, 11, 5, 'Apakah salmonnya masih tersedia?',                   FALSE, NOW() - INTERVAL '3 minutes');

-- 12. SUPPORT_TICKETS
INSERT INTO support_tickets (ticket_code, user_id, order_id, category, subject, description, priority, status, created_at) VALUES
    ('MB-104', 1, 2,    'order_issue',     'Pesanan belum diterima',   'Pesanan Truffle Burger belum diterima padahal status on delivery.', 'urgent', 'open',        NOW() - INTERVAL '5 minutes'),
    ('MB-103', 8, NULL, 'partner_inquiry', 'Update jam pickup',        'Cara update jam pickup hari ini bagaimana ya admin?',               'normal', 'open',        NOW() - INTERVAL '18 minutes'),
    ('MB-102', 2, 3,    'refund_request',  'Item habis saat pickup',   'Item Mie Goreng habis saat saya datang pickup.',                    'urgent', 'in_progress', NOW() - INTERVAL '1 hour'),
    ('MB-101', 11, NULL,'verification',    'Upload ulang foto menu',   'Sudah upload ulang foto menu salad untuk verifikasi.',              'normal', 'open',        NOW() - INTERVAL '2 hours');


-- =====================================================================
-- BAGIAN C : QUERY DEMO DASAR
-- =====================================================================

-- C0. Cek jumlah data tiap tabel
SELECT 'users' AS tabel, COUNT(*) AS jumlah FROM users
UNION ALL SELECT 'mitra', COUNT(*) FROM mitra
UNION ALL SELECT 'categories', COUNT(*) FROM categories
UNION ALL SELECT 'menu_items', COUNT(*) FROM menu_items
UNION ALL SELECT 'favorites', COUNT(*) FROM favorites
UNION ALL SELECT 'cart_items', COUNT(*) FROM cart_items
UNION ALL SELECT 'orders', COUNT(*) FROM orders
UNION ALL SELECT 'order_items', COUNT(*) FROM order_items
UNION ALL SELECT 'order_status_history', COUNT(*) FROM order_status_history
UNION ALL SELECT 'reviews', COUNT(*) FROM reviews
UNION ALL SELECT 'messages', COUNT(*) FROM messages
UNION ALL SELECT 'support_tickets', COUNT(*) FROM support_tickets;

-- C1. Semua menu aktif + harga diskon + rating
SELECT c.category_name AS kategori, m.item_name AS menu, mt.business_name AS restoran,
       m.original_price AS harga_asli, m.discount_percent || '%' AS diskon,
       ROUND(m.original_price * (100 - m.discount_percent) / 100.0, 0) AS harga_diskon,
       COALESCE(ROUND(AVG(r.rating), 1), 0) AS rating, m.stock_quantity AS stok
FROM menu_items m
JOIN categories c   ON c.category_id = m.category_id
JOIN mitra mt       ON mt.mitra_id   = m.mitra_id
LEFT JOIN reviews r ON r.item_id     = m.item_id
WHERE m.is_available = TRUE AND m.stock_quantity > 0 AND m.approval_status = 'approved'
GROUP BY m.item_id, c.category_id, c.category_name, mt.business_name
ORDER BY c.category_id, m.item_id;

-- C2. Menu per kategori
SELECT m.item_name AS menu,
       ROUND(m.original_price * (100 - m.discount_percent) / 100.0, 0) AS harga_diskon,
       m.discount_percent || '%' AS diskon, m.pickup_start || ' - ' || m.pickup_end AS jam_pickup
FROM menu_items m
JOIN categories c ON c.category_id = m.category_id
WHERE c.category_name = 'Dessert' AND m.approval_status = 'approved'
ORDER BY harga_diskon;

-- C3. Restoran gratis ongkir
SELECT business_name AS restoran, address AS alamat, city AS kota
FROM mitra WHERE free_delivery = TRUE AND verification_status = 'approved';

-- C4. Closing Soon
SELECT m.item_name AS menu, mt.business_name AS restoran,
       m.pickup_end AS pickup_berakhir, m.stock_quantity AS sisa_stok
FROM menu_items m
JOIN mitra mt ON mt.mitra_id = m.mitra_id
WHERE m.is_available = TRUE AND m.stock_quantity > 0 AND m.approval_status = 'approved'
ORDER BY m.pickup_end, m.item_name LIMIT 8;

-- C5. Near You (Malang)
SELECT business_name AS restoran,
       ROUND((6371 * ACOS(LEAST(1.0,
           COS(RADIANS(-7.9666)) * COS(RADIANS(latitude))
           * COS(RADIANS(longitude) - RADIANS(112.6326))
           + SIN(RADIANS(-7.9666)) * SIN(RADIANS(latitude))
       )))::NUMERIC, 2) AS jarak_km
FROM mitra WHERE verification_status = 'approved' ORDER BY jarak_km;

-- C6. Recent Order customer budi
SELECT o.tracking_code AS kode, mt.business_name AS restoran,
       o.order_type AS tipe, o.status, o.total_price AS total, o.created_at AS waktu_pesan
FROM orders o
JOIN mitra mt ON mt.mitra_id = o.mitra_id
JOIN users u  ON u.user_id   = o.customer_id
WHERE u.username = 'budi' ORDER BY o.created_at DESC;

-- C7. Favorite Order customer budi
SELECT m.item_name AS menu, mt.business_name AS restoran,
       ROUND(m.original_price * (100 - m.discount_percent) / 100.0, 0) AS harga_diskon
FROM favorites f
JOIN users u      ON u.user_id   = f.user_id
JOIN menu_items m ON m.item_id   = f.item_id
JOIN mitra mt     ON mt.mitra_id = m.mitra_id
WHERE u.username = 'budi';

-- C8. Cart customer sari
SELECT m.item_name AS menu, ci.quantity AS jumlah,
       ROUND(m.original_price * (100 - m.discount_percent) / 100.0, 0) AS harga_satuan,
       ci.quantity * ROUND(m.original_price * (100 - m.discount_percent) / 100.0, 0) AS subtotal
FROM cart_items ci
JOIN users u      ON u.user_id = ci.user_id
JOIN menu_items m ON m.item_id = ci.item_id
WHERE u.username = 'sari';

-- C9. Total belanja keranjang tiap customer
SELECT u.username AS customer, SUM(ci.quantity) AS total_item,
       SUM(ci.quantity * ROUND(m.original_price * (100 - m.discount_percent) / 100.0, 0)) AS total_belanja
FROM cart_items ci
JOIN users u      ON u.user_id = ci.user_id
JOIN menu_items m ON m.item_id = ci.item_id
GROUP BY u.username ORDER BY total_belanja DESC;

-- C10. Rincian pesanan MB-0002
SELECT o.tracking_code AS kode, m.item_name AS menu, oi.quantity AS jumlah,
       oi.unit_price AS harga_satuan, oi.quantity * oi.unit_price AS subtotal,
       o.delivery_fee AS ongkir, o.total_price AS total_bayar,
       o.payment_method AS pembayaran, o.delivery_address AS alamat
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
JOIN menu_items m   ON m.item_id   = oi.item_id
WHERE o.tracking_code = 'MB-0002';

-- C11. Riwayat status pesanan MB-0003
SELECT o.tracking_code AS kode, h.status, h.changed_at AS waktu
FROM orders o JOIN order_status_history h ON h.order_id = o.order_id
WHERE o.tracking_code = 'MB-0003' ORDER BY h.changed_at;

-- C12. Status terkini semua pesanan
SELECT o.tracking_code AS kode, u.username AS customer, mt.business_name AS restoran,
       o.order_type AS tipe, o.status, o.total_price AS total
FROM orders o
JOIN users u  ON u.user_id   = o.customer_id
JOIN mitra mt ON mt.mitra_id = o.mitra_id
ORDER BY o.order_id;

-- C13. Review & komentar
SELECT u.username AS customer, m.item_name AS menu, r.rating, r.comment AS komentar
FROM reviews r
JOIN users u      ON u.user_id = r.user_id
JOIN menu_items m ON m.item_id = r.item_id
ORDER BY r.rating DESC, r.review_id;

-- C14. Menu rating tertinggi
SELECT m.item_name AS menu, mt.business_name AS restoran,
       ROUND(AVG(r.rating), 1) AS rata_rata_rating, COUNT(*) AS jumlah_review
FROM reviews r
JOIN menu_items m ON m.item_id   = r.item_id
JOIN mitra mt     ON mt.mitra_id = m.mitra_id
GROUP BY m.item_id, mt.business_name
ORDER BY rata_rata_rating DESC, jumlah_review DESC;

-- C15. Percakapan budi dengan Snack Station
SELECT s.username AS pengirim, rc.username AS penerima, msg.message_text AS pesan, msg.sent_at AS waktu
FROM messages msg
JOIN users s  ON s.user_id  = msg.sender_id
JOIN users rc ON rc.user_id = msg.receiver_id
WHERE (s.username = 'budi' AND rc.username = 'snackstation')
   OR (s.username = 'snackstation' AND rc.username = 'budi')
ORDER BY msg.sent_at;

-- C16. Incoming Order (status ordered)
SELECT mt.business_name AS restoran, o.tracking_code AS kode, u.username AS customer,
       o.order_type AS tipe, o.total_price AS total, o.created_at AS waktu
FROM orders o
JOIN mitra mt ON mt.mitra_id = o.mitra_id
JOIN users u  ON u.user_id   = o.customer_id
WHERE o.status = 'ordered' ORDER BY o.created_at;

-- C17. Rekap pesanan & pendapatan tiap restoran
SELECT mt.business_name AS restoran, COUNT(o.order_id) AS jumlah_pesanan,
       COALESCE(SUM(o.total_price), 0) AS total_pendapatan
FROM mitra mt
LEFT JOIN orders o ON o.mitra_id = mt.mitra_id AND o.status NOT IN ('declined', 'cancelled')
GROUP BY mt.mitra_id, mt.business_name ORDER BY total_pendapatan DESC;

-- C18. Menu terlaris
SELECT m.item_name AS menu, SUM(oi.quantity) AS terjual
FROM order_items oi
JOIN orders o     ON o.order_id = oi.order_id
JOIN menu_items m ON m.item_id  = oi.item_id
WHERE o.status NOT IN ('declined', 'cancelled')
GROUP BY m.item_id ORDER BY terjual DESC, m.item_name LIMIT 5;

-- C19. Jumlah menu & rata-rata diskon per kategori
SELECT c.category_name AS kategori, COUNT(m.item_id) AS jumlah_menu,
       ROUND(AVG(m.discount_percent), 1) AS rata_rata_diskon
FROM categories c LEFT JOIN menu_items m ON m.category_id = c.category_id
GROUP BY c.category_id, c.category_name ORDER BY c.category_id;


-- =====================================================================
-- BAGIAN D : DEMO PERUBAHAN DATA (DI-COMMENT)
-- =====================================================================
-- D1. Add to Cart
-- INSERT INTO cart_items (user_id, item_id, quantity) VALUES (4, 33, 1)
-- ON CONFLICT (user_id, item_id) DO UPDATE SET quantity = cart_items.quantity + 1;

-- D2. Mitra Terima Pesanan
-- UPDATE orders SET status = 'prepared' WHERE tracking_code = 'MB-0005';
-- INSERT INTO order_status_history (order_id, status)
-- SELECT order_id, 'prepared' FROM orders WHERE tracking_code = 'MB-0005';

-- D3. Kurangi Stok Menu
-- UPDATE menu_items SET stock_quantity = stock_quantity - 1
-- WHERE item_name = 'Truffle Burger' AND stock_quantity > 0;


-- =====================================================================
-- BAGIAN E : COMPLEX QUERY & VIEWS
-- =====================================================================
CREATE OR REPLACE VIEW v_menu_catalog AS
SELECT m.item_id, c.category_name AS kategori, m.item_name AS menu,
       mt.business_name AS restoran, m.original_price AS harga_asli,
       m.discount_percent AS diskon_persen,
       ROUND(m.original_price * (100 - m.discount_percent) / 100.0, 0) AS harga_diskon,
       COALESCE(ROUND(AVG(r.rating), 1), 0) AS rating,
       m.stock_quantity AS stok, m.pickup_start, m.pickup_end, m.approval_status
FROM menu_items m
JOIN categories c   ON c.category_id = m.category_id
JOIN mitra mt       ON mt.mitra_id   = m.mitra_id
LEFT JOIN reviews r ON r.item_id     = m.item_id
GROUP BY m.item_id, c.category_name, mt.business_name;

CREATE OR REPLACE VIEW v_order_summary AS
SELECT o.order_id, o.tracking_code AS kode, u.username AS customer,
       mt.business_name AS restoran, o.order_type AS tipe, o.status,
       SUM(oi.quantity) AS total_item, o.delivery_fee AS ongkir,
       o.platform_fee AS komisi_admin, o.net_mitra_payout AS payout_restoran,
       o.total_price AS total_bayar, o.created_at AS waktu_pesan
FROM orders o
JOIN users u        ON u.user_id   = o.customer_id
JOIN mitra mt       ON mt.mitra_id = o.mitra_id
JOIN order_items oi ON oi.order_id = o.order_id
GROUP BY o.order_id, u.username, mt.business_name;


-- =====================================================================
-- BAGIAN F : QUERY ADMIN PORTAL & LAPORAN KEUANGAN RESTORAN
-- =====================================================================

-- F1. Antrean Verifikasi Restoran (Pending)
SELECT mt.mitra_id, mt.business_name AS restoran, mt.address,
       u.full_name AS owner, u.phone_number, mt.nib_doc, mt.ktp_doc,
       mt.verification_status, mt.submitted_at
FROM mitra mt JOIN users u ON u.user_id = mt.user_id
WHERE mt.verification_status = 'pending' ORDER BY mt.submitted_at;

-- F2. Antrean Verifikasi Makanan (Pending)
SELECT m.item_id, m.item_name AS menu, mt.business_name AS restoran,
       c.category_name AS kategori, m.original_price,
       m.discount_percent || '%' AS diskon,
       ROUND(m.original_price * (100 - m.discount_percent) / 100.0, 0) AS harga_diskon,
       m.stock_quantity, m.approval_status
FROM menu_items m
JOIN mitra mt     ON mt.mitra_id    = m.mitra_id
JOIN categories c ON c.category_id  = m.category_id
WHERE m.approval_status = 'pending';

-- F3. Total Pendapatan Komisi Platform (Admin Revenue)
SELECT COUNT(*) AS total_order_sukses,
       SUM(total_price - delivery_fee) AS total_gmv_makanan,
       SUM(platform_fee) AS total_komisi_admin,
       SUM(net_mitra_payout) AS total_payout_restoran
FROM orders WHERE status NOT IN ('declined', 'cancelled');

-- F4. Laporan Keuangan per Restoran (Gross, Komisi 10%, Net Payout 90%)
SELECT mt.business_name AS restoran,
       COUNT(o.order_id) AS jumlah_transaksi,
       COALESCE(SUM(o.total_price - o.delivery_fee), 0) AS gross_sales,
       COALESCE(SUM(o.platform_fee), 0) AS komisi_platform_10_persen,
       COALESCE(SUM(o.net_mitra_payout), 0) AS net_payout_restoran
FROM mitra mt
LEFT JOIN orders o ON o.mitra_id = mt.mitra_id
                  AND o.status NOT IN ('declined', 'cancelled')
WHERE mt.verification_status = 'approved'
GROUP BY mt.mitra_id, mt.business_name
ORDER BY net_payout_restoran DESC;

-- F5. Daftar Tiket Bantuan & Mediasi (Admin Mediation Center)
SELECT st.ticket_code, u.full_name AS pengirim, u.role,
       st.category, st.subject, st.priority, st.status, st.created_at
FROM support_tickets st JOIN users u ON u.user_id = st.user_id
ORDER BY CASE WHEN st.priority = 'urgent' THEN 0 ELSE 1 END, st.created_at DESC;
