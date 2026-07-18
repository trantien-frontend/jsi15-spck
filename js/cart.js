import {
  collection,
  doc,
  db,
  getDoc,
} from "./config.js";

import { ROLE_ACCOUNT, STORAGE_KEY } from "./const.js";
import { handleShowToast, renderCartCount, initHeader } from "./common.js";


const currentAccount = JSON.parse(localStorage.getItem(STORAGE_KEY.account));

// Giỏ hàng yêu cầu đăng nhập, nếu chưa đăng nhập thì chuyển về trang login.
if (!currentAccount || currentAccount.session < Date.now()) {
  localStorage.removeItem(STORAGE_KEY.account);
  window.location.href = "./login-form.html";
}

// Hàm này đọc giỏ hàng, lấy chi tiết sản phẩm và render ra trang cart.
const renderCart = async () => {
  // Nếu localStorage chưa có cart thì dùng mảng rỗng để tránh lỗi.
  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  
  const activeLayout = document.getElementById("active-cart-layout");
  const emptyLayout = document.getElementById("empty-cart-layout");
  const titleCount = document.getElementById("cart-title-count");

  // Nếu giỏ hàng trống thì hiện layout trống và dừng hàm.
  if (cart.length === 0) {
    if (activeLayout) activeLayout.classList.add("d-none");
    if (emptyLayout) emptyLayout.classList.remove("d-none");
    if (titleCount) titleCount.textContent = "(0 sản phẩm)";
    return;
  }

  if (activeLayout) activeLayout.classList.remove("d-none");
  if (emptyLayout) emptyLayout.classList.add("d-none");

  const cartItemsWrapper = document.querySelector(".cart-items-wrapper");
  if (!cartItemsWrapper) return;

  // Hiện loading trong lúc chờ lấy chi tiết sản phẩm từ Firebase.
  cartItemsWrapper.innerHTML = `
    <div class="text-center py-5">
      <div class="spinner-border text-warning" role="status">
        <span class="visually-hidden">Đang tải giỏ hàng...</span>
      </div>
    </div>
  `;

  const fetchPromises = cart.map(async (item) => {
    try {
      // Mỗi item trong cart chỉ lưu id và số lượng, nên phải lấy thêm chi tiết sản phẩm.
      const productRef = doc(db, "products", item.id);
      const snap = await getDoc(productRef);
      if (snap.exists()) {
        return {
          ...item,
          details: snap.data()
        };
      }
    } catch (e) {
      console.error("Lỗi lấy thông tin sản phẩm:", item.id, e);
    }
    return null;
  });

  // Promise.all chờ tất cả sản phẩm trong giỏ được lấy xong.
  const cartWithDetails = (await Promise.all(fetchPromises)).filter(item => item !== null);

  // Nếu các sản phẩm trong giỏ không còn tồn tại trong database thì hiện giỏ trống.
  if (cartWithDetails.length === 0) {
    if (activeLayout) activeLayout.classList.add("d-none");
    if (emptyLayout) emptyLayout.classList.remove("d-none");
    if (titleCount) titleCount.textContent = "(0 sản phẩm)";
    return;
  }

  if (titleCount) {
    titleCount.textContent = `(${cartWithDetails.length} sản phẩm)`;
  }

  let html = "";
  let subtotal = 0; // Biến tính tổng tiền tạm tính

  // Duyệt từng sản phẩm trong giỏ để tạo card và tính tổng tiền.
  cartWithDetails.forEach(item => {
    const details = item.details;
    const itemSubtotal = details.productPrice * item.quantity;
    subtotal += itemSubtotal;

    html += `
      <div class="cart-item-card" data-id="${item.id}">
        <div class="cart-item-img-wrap">
          <img
            src="${details.imageURL}"
            alt="${details.productName}"
            class="cart-item-img"
          />
        </div>
        <div class="cart-item-info">
          <h5 class="cart-item-name">
            <a href="detail.html?id=${item.id}">${details.productName}</a>
          </h5>
          <p class="cart-item-meta">
            Tác giả: ${details.productAuthor} · NXB: ${details.nxbProduct}
          </p>
          <p class="cart-item-price-unit">
            Đơn giá: <span class="price-val">${Number(details.productPrice).toLocaleString("vi-VN")} ₫</span>
          </p>
          <div class="cart-item-actions">
            <div class="cart-quantity-control">
              <button
                class="qty-btn btn-minus"
                data-id="${item.id}"
                aria-label="Giảm số lượng"
              >
                <i class="fa-solid fa-minus"></i>
              </button>
              <input
                type="number"
                class="qty-input"
                value="${item.quantity}"
                min="1"
                max="${details.productQuantity}"
                readonly
              />
              <button
                class="qty-btn btn-plus"
                data-id="${item.id}"
                aria-label="Tăng số lượng"
              >
                <i class="fa-solid fa-plus"></i>
              </button>
            </div>
            <span class="in-stock-badge"
              ><i class="fa-solid fa-check"></i> Còn ${details.productQuantity} bộ</span
            >
          </div>
        </div>
        <div class="cart-item-right">
          <div class="cart-item-subtotal">${Number(itemSubtotal).toLocaleString("vi-VN")} ₫</div>
          <button
            class="cart-item-delete-btn"
            data-id="${item.id}"
            title="Xóa khỏi giỏ hàng"
          >
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </div>
      </div>
    `;
  });

  // Gắn HTML đã tạo vào khu vực danh sách sản phẩm trong giỏ.
  cartItemsWrapper.innerHTML = html;

  const subtotalEl = document.getElementById("summary-subtotal");
  if (subtotalEl) {
    subtotalEl.textContent = `${Number(subtotal).toLocaleString("vi-VN")} ₫`;
  }

  // Giỏ hàng này không tính phí ship, tổng tiền bằng tạm tính.
  const total = subtotal;
  const totalEl = document.getElementById("summary-total");
  if (totalEl) {
    totalEl.textContent = `${Number(total).toLocaleString("vi-VN")} ₫`;
  }
};

// Hàm này gắn sự kiện cho các nút tăng, giảm, xóa và thanh toán.
const initCartEvents = () => {
  const cartItemsWrapper = document.querySelector(".cart-items-wrapper");
  if (!cartItemsWrapper) return;

  // Dùng event delegation vì các nút trong giỏ được tạo bằng innerHTML.
  cartItemsWrapper.addEventListener("click", async (e) => {
    const btnMinus = e.target.closest(".btn-minus");
    const btnPlus = e.target.closest(".btn-plus");
    const btnDel = e.target.closest(".cart-item-delete-btn");

    if (btnMinus) {
      // Nút trừ: giảm số lượng trong localStorage rồi render lại giỏ.
      const productId = btnMinus.getAttribute("data-id");
      let cart = JSON.parse(localStorage.getItem("cart")) || [];
      const item = cart.find(i => i.id === productId);
      if (item && item.quantity > 1) {
        item.quantity -= 1;
        localStorage.setItem("cart", JSON.stringify(cart));
        renderCartCount();
        await renderCart();
      }
    }

    if (btnPlus) {
      // Nút cộng: kiểm tra tồn kho Firebase trước khi tăng số lượng.
      const productId = btnPlus.getAttribute("data-id");
      let cart = JSON.parse(localStorage.getItem("cart")) || [];
      const item = cart.find(i => i.id === productId);
      
      if (item) {
        const productRef = doc(db, "products", productId);
        const snap = await getDoc(productRef);
        if (snap.exists()) {
          const stock = snap.data().productQuantity;
          if (item.quantity + 1 > stock) {
            handleShowToast("Lỗi số lượng", "Số lượng mua đã đạt tối đa giới hạn tồn kho!", new Date());
            return;
          }
          item.quantity += 1;
          localStorage.setItem("cart", JSON.stringify(cart));
          renderCartCount();
          await renderCart();
        }
      }
    }

    if (btnDel) {
      // Nút xóa: hỏi xác nhận rồi lọc sản phẩm đó ra khỏi mảng cart.
      const productId = btnDel.getAttribute("data-id");
      if (confirm("Bạn có chắc chắn muốn xóa sản phẩm này khỏi giỏ hàng?")) {
        let cart = JSON.parse(localStorage.getItem("cart")) || [];
        cart = cart.filter(i => i.id !== productId);
        localStorage.setItem("cart", JSON.stringify(cart));
        renderCartCount();
        await renderCart();
        handleShowToast("Giỏ hàng", "Đã xóa sản phẩm thành công", new Date());
      }
    }
  });

  const btnCheckout = document.getElementById("btn-checkout");
  if (btnCheckout) {
    btnCheckout.addEventListener("click", () => {
      // Đọc lại giỏ hàng trước khi thanh toán để tránh thanh toán giỏ trống.
      const cart = JSON.parse(localStorage.getItem("cart")) || [];
      if (cart.length === 0) return;

      // Đây là thanh toán giả lập: thông báo thành công rồi xóa giỏ hàng.
      handleShowToast("Đặt hàng thành công", "Cảm ơn bạn đã mua sắm! Đơn hàng đang được xử lý.", new Date());
      localStorage.removeItem("cart"); // Xóa giỏ hàng trong LocalStorage sau khi thanh toán xong
      renderCartCount();
      
      setTimeout(() => {
        window.location.href = "index.html"; // Chuyển về trang chủ sau 1.5s
      }, 1500);
    });
  }
};

initHeader();
renderCartCount();
renderCart();
initCartEvents();
