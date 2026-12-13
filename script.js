
/* =================================
   1. KONFIGURASI SUPABASE
================================= */

const SUPABASE_URL = "https://wihwrxvcmruvgpnegqrm.supabase.co";
const SUPABASE_KEY = "sb_publishable_9HMAKngBdmPYB_sT2XifFQ_qGn5aOX4";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  }
);

/* =================================
   2. DATA DAN STATE
================================= */

let currentUser = null;
let cart = JSON.parse(localStorage.getItem("shopku_cart") || "[]");

const products = [
  { id: 1, name: "Kaos Polos Premium", price: 75000, image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600" },
  { id: 2, name: "Sepatu Casual", price: 185000, image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600" },
  { id: 3, name: "Tas Selempang", price: 120000, image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600" },
  { id: 4, name: "Jam Tangan", price: 150000, image: "https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=600" },
  { id: 5, name: "Headphone", price: 99000, image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600" },
  { id: 6, name: "Kacamata", price: 85000, image: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=600" },
  { id: 7, name: "Botol Minum", price: 45000, image: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600" },
  { id: 8, name: "Backpack", price: 175000, image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600" },
  { id: 9, name: "Sneakers", price: 210000, image: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600" },
  { id: 10, name: "Dompet", price: 65000, image: "https://images.unsplash.com/photo-1627123424574-724758594e93?w=600" },
  { id: 11, name: "Kemeja", price: 110000, image: "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=600" },
  { id: 12, name: "Topi", price: 50000, image: "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=600" }
];

const $ = (id) => document.getElementById(id);

function rupiah(number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(number);
}

function setMessage(id, message, success = false) {
  const element = $(id);
  element.textContent = message;
  element.classList.toggle("success", success);
}

function setLoading(button, loading, label) {
  button.disabled = loading;
  button.textContent = loading ? "Memproses..." : label;
}

/* =================================
   3. PINDAH FORM LOGIN / DAFTAR
================================= */

function showLoginForm() {
  $("login-form").classList.remove("hidden");
  $("register-form").classList.add("hidden");
  $("show-login").classList.add("active");
  $("show-register").classList.remove("active");
  setMessage("auth-message", "");
}

function showRegisterForm() {
  $("register-form").classList.remove("hidden");
  $("login-form").classList.add("hidden");
  $("show-register").classList.add("active");
  $("show-login").classList.remove("active");
  setMessage("auth-message", "");
}

$("show-login").addEventListener("click", showLoginForm);
$("show-register").addEventListener("click", showRegisterForm);

/* =================================
   4. DAFTAR AKUN
================================= */

$("register-form").addEventListener("submit", async (event) => {
  event.preventDefault();

  const button = $("register-form").querySelector("button[type='submit']");
  const name = $("register-name").value.trim();
  const email = $("register-email").value.trim();
  const password = $("register-password").value;

  if (!name || !email || password.length < 6) {
    setMessage("auth-message", "Lengkapi data. Password minimal 6 karakter.");
    return;
  }

  setLoading(button, true, "Daftar Sekarang");
  setMessage("auth-message", "Sedang membuat akun...");

  try {
    const { data, error } = await db.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
        emailRedirectTo: window.location.origin + window.location.pathname
      }
    });

    if (error) throw error;

    $("register-form").reset();

    if (data.session && data.user) {
      currentUser = data.user;
      await showShop();
      return;
    }

    setMessage(
      "auth-message",
      "Akun berhasil dibuat. Silakan konfirmasi email jika diminta, lalu login.",
      true
    );
    showLoginForm();
    $("login-email").value = email;

  } catch (error) {
    console.error("Register error:", error);
    setMessage("auth-message", "Pendaftaran gagal: " + error.message);
  } finally {
    setLoading(button, false, "Daftar Sekarang");
  }
});

/* =================================
   5. LOGIN
================================= */

$("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();

  const button = $("login-form").querySelector("button[type='submit']");
  const email = $("login-email").value.trim();
  const password = $("login-password").value;

  setLoading(button, true, "Login");
  setMessage("auth-message", "Sedang memeriksa akun...");

  try {
    const { data, error } = await db.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    currentUser = data.user;
    $("login-form").reset();
    await showShop();

  } catch (error) {
    console.error("Login error:", error);
    setMessage("auth-message", "Login gagal: " + error.message);
  } finally {
    setLoading(button, false, "Login");
  }
});

/* =================================
   6. TAMPILKAN TOKO
================================= */

async function showShop() {
  if (!currentUser) return;

  $("auth-section").classList.add("hidden");
  $("shop-section").classList.remove("hidden");

  const name =
    currentUser.user_metadata?.full_name ||
    currentUser.email;

  $("account-name").textContent = "Halo, " + name;

  renderProducts();
  updateCartCount();
  await loadOrders();
}

/* =================================
   7. LOGOUT
================================= */

$("logout-button").addEventListener("click", async () => {
  const { error } = await db.auth.signOut();

  if (error) {
    alert("Logout gagal: " + error.message);
    return;
  }

  currentUser = null;
  cart = [];
  localStorage.removeItem("shopku_cart");

  $("shop-section").classList.add("hidden");
  $("auth-section").classList.remove("hidden");
  showLoginForm();
  updateCartCount();
});

/* =================================
   8. PRODUK DAN PENCARIAN
================================= */

function renderProducts(keyword = "") {
  const list = $("product-list");
  list.innerHTML = "";

  const filtered = products.filter(product =>
    product.name.toLowerCase().includes(keyword.toLowerCase())
  );

  if (!filtered.length) {
    list.textContent = "Produk tidak ditemukan.";
    return;
  }

  filtered.forEach(product => {
    const card = document.createElement("article");
    card.className = "product-card";

    const image = document.createElement("img");
    image.className = "product-image";
    image.src = product.image;
    image.alt = product.name;
    image.loading = "lazy";

    const info = document.createElement("div");
    info.className = "product-info";

    const title = document.createElement("h3");
    title.textContent = product.name;

    const price = document.createElement("p");
    price.className = "price";
    price.textContent = rupiah(product.price);

    const button = document.createElement("button");
    button.className = "primary-btn";
    button.type = "button";
    button.textContent = "Tambah ke Keranjang";
    button.addEventListener("click", () => addToCart(product.id));

    info.append(title, price, button);
    card.append(image, info);
    list.append(card);
  });
}

$("search-input").addEventListener("input", (event) => {
  renderProducts(event.target.value);
});

/* =================================
   9. KERANJANG
================================= */

function saveCart() {
  localStorage.setItem("shopku_cart", JSON.stringify(cart));
  updateCartCount();
}

function addToCart(productId) {
  const item = cart.find(product => product.id === productId);

  if (item) {
    item.quantity += 1;
  } else {
    cart.push({ id: productId, quantity: 1 });
  }

  saveCart();
  alert("Produk berhasil ditambahkan ke keranjang.");
}

function updateCartCount() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  $("cart-count").textContent = count;
}

function getCartTotal() {
  return cart.reduce((total, item) => {
    const product = products.find(p => p.id === item.id);
    return total + (product ? product.price * item.quantity : 0);
  }, 0);
}

function renderCart() {
  const container = $("cart-items");
  container.innerHTML = "";

  if (!cart.length) {
    container.textContent = "Keranjang masih kosong.";
  }

  cart.forEach(item => {
    const product = products.find(p => p.id === item.id);
    if (!product) return;

    const row = document.createElement("div");
    row.className = "cart-row";

    const description = document.createElement("span");
    description.textContent =
      `${product.name} × ${item.quantity} — ${rupiah(product.price * item.quantity)}`;

    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Hapus";
    remove.addEventListener("click", () => {
      cart = cart.filter(p => p.id !== item.id);
      saveCart();
      renderCart();
    });

    row.append(description, remove);
    container.append(row);
  });

  $("cart-total").textContent = rupiah(getCartTotal());
  $("checkout-button").disabled = cart.length === 0;
}

$("cart-button").addEventListener("click", () => {
  renderCart();
  $("cart-modal").classList.remove("hidden");
});

$("checkout-button").addEventListener("click", () => {
  if (!cart.length) return;

  $("buyer-name").value =
    currentUser?.user_metadata?.full_name || "";

  $("cart-modal").classList.add("hidden");
  $("checkout-total").textContent = rupiah(getCartTotal());
  $("checkout-modal").classList.remove("hidden");
});

/* =================================
   10. TUTUP MODAL
================================= */

document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => {
    $(button.dataset.close).classList.add("hidden");
  });
});

["cart-modal", "checkout-modal"].forEach(id => {
  $(id).addEventListener("click", (event) => {
    if (event.target.id === id) {
      $(id).classList.add("hidden");
    }
  });
});

/* =================================
   11. CHECKOUT DAN SIMPAN PESANAN
================================= */

$("checkout-form").addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentUser) {
    alert("Silakan login terlebih dahulu.");
    return;
  }

  if (!cart.length) {
    setMessage("checkout-message", "Keranjang masih kosong.");
    return;
  }

  const button = $("checkout-form").querySelector("button[type='submit']");
  setLoading(button, true, "Buat Pesanan");

  try {
    const items = cart.map(item => {
      const product = products.find(p => p.id === item.id);
      return {
        product_id: product.id,
        name: product.name,
        price: product.price,
        quantity: item.quantity
      };
    });

    const total = getCartTotal();

    const order = {
      user_id: currentUser.id,
      buyer_name: $("buyer-name").value.trim(),
      phone: $("buyer-phone").value.trim(),
      address: $("buyer-address").value.trim(),
      payment_method: $("payment-method").value,
      items,
      total
    };

    const { error } = await db
      .from("orders")
      .insert(order);

    if (error) throw error;

    cart = [];
    saveCart();
    $("checkout-form").reset();
    $("checkout-modal").classList.add("hidden");

    alert("Pesanan berhasil dibuat!");
    await loadOrders();

  } catch (error) {
    console.error("Checkout error:", error);
    setMessage("checkout-message", "Pesanan gagal: " + error.message);
  } finally {
    setLoading(button, false, "Buat Pesanan");
  }
});

/* =================================
   12. RIWAYAT PESANAN
================================= */

async function loadOrders() {
  if (!currentUser) return;

  const container = $("order-list");
  container.textContent = "Memuat pesanan...";

  try {
    const { data, error } = await db
      .from("orders")
      .select("*")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    container.innerHTML = "";

    if (!data || data.length === 0) {
      container.textContent = "Belum ada pesanan.";
      return;
    }

    data.forEach(order => {
      const card = document.createElement("div");
      card.className = "order-card";

      const title = document.createElement("strong");
      title.textContent = "Pesanan #" + order.id;

      const detail = document.createElement("p");
      const names = Array.isArray(order.items)
        ? order.items.map(item =>
            `${item.name} (${item.quantity}x)`
          ).join(", ")
        : "Detail produk tidak tersedia";

      detail.textContent = "Produk: " + names;

      const total = document.createElement("p");
      total.textContent = "Total: " + rupiah(Number(order.total));

      const status = document.createElement("p");
      status.textContent = "Status: " + order.status;

      const date = document.createElement("p");
      date.textContent = "Tanggal: " +
        new Date(order.created_at).toLocaleString("id-ID");

      card.append(title, detail, total, status, date);
      container.append(card);
    });

  } catch (error) {
    console.error("Order error:", error);
    container.textContent = "Gagal memuat pesanan: " + error.message;
  }
}

$("refresh-orders").addEventListener("click", loadOrders);

/* =================================
   13. CEK SESI LOGIN SAAT HALAMAN DIBUKA
================================= */

async function initializeApp() {
  const { data, error } = await db.auth.getSession();

  if (error) {
    console.error("Session error:", error);
    setMessage("auth-message", error.message);
    return;
  }

  if (data.session) {
    currentUser = data.session.user;
    await showShop();
  } else {
    $("shop-section").classList.add("hidden");
    $("auth-section").classList.remove("hidden");
    showLoginForm();
  }
}

db.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_OUT") {
    currentUser = null;
    $("shop-section").classList.add("hidden");
    $("auth-section").classList.remove("hidden");
  }
});

initializeApp();
